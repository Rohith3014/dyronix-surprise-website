require("dotenv").config();
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const bcrypt = require("bcryptjs");
const rateLimit = require("express-rate-limit");
const crypto = require("node:crypto");
const path = require("node:path");

const db = require("./server/db");
const storage = require("./server/storage");
const { buildPersonalizedConfig } = require("./server/personalizer");

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex");

app.set("trust proxy", 1);
app.use(cors({ origin: true, credentials: true }));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Lazy initialization for serverless (Vercel) & standard Node server
let initPromise = null;
async function ensureInitialized() {
  if (!initPromise) {
    initPromise = (async () => {
      await db.init();
      await storage.init();
      await bootstrapInitialAdmin();
    })();
  }
  return initPromise;
}

app.use(async (req, res, next) => {
  try {
    await ensureInitialized();
    next();
  } catch (err) {
    console.error("[Init Error]", err);
    res.status(500).json({ error: "Server initialization error" });
  }
});

async function bootstrapInitialAdmin() {
  const count = await db.countAdmins();
  if (count > 0) return;
  const email = process.env.ADMIN_EMAIL;
  const initialPassword = process.env.ADMIN_INITIAL_PASSWORD;
  if (!email || !initialPassword) {
    console.warn("[Admin Bootstrap] ADMIN_EMAIL or ADMIN_INITIAL_PASSWORD not set in environment.");
    return;
  }
  const hash = await bcrypt.hash(String(initialPassword), 10);
  await db.createAdmin({
    id: `adm_${crypto.randomBytes(6).toString("hex")}`,
    email: String(email).trim().toLowerCase(),
    password_hash: hash,
    must_change_password: true,
  });
  console.log(`[Admin Bootstrap] Initialized admin account for ${email} (password change required on first login).`);
}

// Multer in-memory upload (50MB max per file)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 40 },
});

const mediaUploadFields = upload.fields([
  { name: "couplePhotos", maxCount: 10 },
  { name: "memoryPhotos", maxCount: 20 },
  { name: "videos", maxCount: 6 },
  { name: "music", maxCount: 1 },
]);

/* -----------------------------------------------------------------
   RATE LIMITING & TEMPORARY LOCKOUT
   ----------------------------------------------------------------- */
const unlockLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many unlock attempts. Please wait a few minutes and try again." },
});

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many admin login attempts. Please wait 15 minutes." },
});

// Per-site + IP temporary lockout after 5 consecutive failed password attempts (5 min lockout)
const failedUnlockTracker = new Map();
function checkSiteLockout(siteId, ip) {
  const key = `${siteId}:${ip}`;
  const rec = failedUnlockTracker.get(key);
  if (!rec) return null;
  if (rec.lockedUntil && rec.lockedUntil > Date.now()) {
    const mins = Math.ceil((rec.lockedUntil - Date.now()) / 60000);
    return `Too many incorrect password attempts. Please wait ${mins} minute(s) before trying again.`;
  }
  if (rec.lockedUntil && rec.lockedUntil <= Date.now()) {
    failedUnlockTracker.delete(key);
  }
  return null;
}

function recordSiteFailure(siteId, ip) {
  const key = `${siteId}:${ip}`;
  const rec = failedUnlockTracker.get(key) || { count: 0, lockedUntil: 0 };
  rec.count += 1;
  if (rec.count >= 5) {
    rec.lockedUntil = Date.now() + 5 * 60 * 1000;
  }
  failedUnlockTracker.set(key, rec);
}

function clearSiteFailure(siteId, ip) {
  failedUnlockTracker.delete(`${siteId}:${ip}`);
}

/* -----------------------------------------------------------------
   COOKIE & SIGNED SESSION HELPERS
   ----------------------------------------------------------------- */
function parseCookies(req) {
  const header = req.headers.cookie || "";
  const out = {};
  header.split(";").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = part.slice(idx + 1).trim();
      out[k] = decodeURIComponent(v);
    }
  });
  return out;
}

function signToken(raw) {
  const sig = crypto.createHmac("sha256", SESSION_SECRET).update(raw).digest("base64url");
  return `${raw}.${sig}`;
}

function verifySignedToken(token) {
  if (!token || !token.includes(".")) return null;
  const lastDot = token.lastIndexOf(".");
  const raw = token.slice(0, lastDot);
  const sig = token.slice(lastDot + 1);
  const expected = crypto.createHmac("sha256", SESSION_SECRET).update(raw).digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  return raw;
}

function setSessionCookie(res, name, signedValue, maxAgeSec = 86400) {
  const isProd = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL);
  const parts = [
    `${name}=${encodeURIComponent(signedValue)}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAgeSec}`,
  ];
  if (isProd) parts.push("Secure");
  res.append("Set-Cookie", parts.join("; "));
}

function clearSessionCookie(res, name) {
  res.append("Set-Cookie", `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`);
}

async function getValidRecipientSession(req, siteId) {
  const cookies = parseCookies(req);
  const raw = verifySignedToken(cookies[`dyronix_rec_${siteId}`]);
  if (!raw) return null;
  const sess = await db.getSession(raw);
  if (!sess || sess.session_type !== "recipient" || sess.website_id !== siteId) return null;
  return sess;
}

async function getValidAdminSession(req) {
  const cookies = parseCookies(req);
  const raw = verifySignedToken(cookies.dyronix_admin_session);
  if (!raw) return null;
  const sess = await db.getSession(raw);
  if (!sess || sess.session_type !== "admin" || !sess.admin_id) return null;
  const admin = await db.getAdminById(sess.admin_id);
  if (!admin || admin.role !== "admin") return null;
  return { session: sess, admin };
}

function requireAdmin(allowPendingPasswordChange = false) {
  return async (req, res, next) => {
    const auth = await getValidAdminSession(req);
    if (!auth) {
      return res.status(401).json({ error: "Admin authentication required." });
    }
    if (!allowPendingPasswordChange && auth.admin.must_change_password) {
      return res.status(403).json({
        error: "Password change required before accessing admin dashboard.",
        mustChangePassword: true,
      });
    }
    req.admin = auth.admin;
    req.adminSession = auth.session;
    next();
  };
}

/* -----------------------------------------------------------------
   GENERAL HELPERS
   ----------------------------------------------------------------- */
async function generateUniqueId() {
  for (let i = 0; i < 8; i++) {
    const id = crypto.randomBytes(6).toString("base64url").replace(/[-_]/g, "x").slice(0, 8).toLowerCase();
    const existing = await db.getWebsiteById(id);
    if (!existing) return id;
  }
  return crypto.randomUUID().slice(0, 12);
}

function getBaseUrl(req) {
  if (process.env.BASE_URL) return process.env.BASE_URL.replace(/\/+$/, "");
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const host = req.headers["x-forwarded-host"] || req.get("host");
  return `${proto}://${host}`;
}

function extractFormData(body) {
  return {
    occasion: String(body.occasion || "New Year Surprise").trim(),
    customOccasion: String(body.customOccasion || "").trim(),
    yourName: String(body.yourName || "").trim(),
    creatorEmail: String(body.creatorEmail || "").trim(),
    lovedOneName: String(body.lovedOneName || "").trim(),
    relationshipType: String(body.relationshipType || "Girlfriend").trim(),
    yourAge: String(body.yourAge || "").trim(),
    lovedOneAge: String(body.lovedOneAge || "").trim(),
    newYear: String(body.newYear || "2027").trim() || "2027",
    nickname: String(body.nickname || "").trim(),
    personalMessage: String(body.personalMessage || "").trim(),
    specialMemories: String(body.specialMemories || "").trim(),
    futureDreams: String(body.futureDreams || "").trim(),
    marriagePromise: String(body.marriagePromise || "").trim(),
    favoriteSong: String(body.favoriteSong || "").trim(),
    websiteStyle: String(body.websiteStyle || "Romantic").trim(),
    welcomeText: String(body.welcomeText || "").trim(),
    passwordHint: String(body.passwordHint || "").trim(),
  };
}

function collectMediaKeys(media) {
  const keys = [];
  if (!media || typeof media !== "object") return keys;
  ["couplePhotos", "memoryPhotos", "videos"].forEach((k) => {
    if (Array.isArray(media[k])) {
      media[k].forEach((item) => {
        if (item?.key) keys.push(item.key);
      });
    }
  });
  if (media.music?.key) keys.push(media.music.key);
  return keys;
}

/* -----------------------------------------------------------------
   PUBLIC & CREATOR API ROUTES
   ----------------------------------------------------------------- */
app.get("/api/health", (req, res) => {
  res.json({ ok: true, db: db.mode, storage: storage.mode });
});

app.post("/api/preview-config", (req, res) => {
  try {
    const formData = extractFormData(req.body.formData || req.body);
    const media = req.body.media || {};
    const variationSeed = Number(req.body.variationSeed || 0);
    const config = buildPersonalizedConfig(formData, media, variationSeed);
    res.json({ config });
  } catch (err) {
    res.status(400).json({ error: err.message || "Failed to generate preview" });
  }
});

app.post("/api/websites", mediaUploadFields, async (req, res) => {
  try {
    const creatorToken = String(req.body.creatorToken || "").trim();
    if (!creatorToken) return res.status(400).json({ error: "Missing creatorToken" });

    const formData = extractFormData(req.body);
    if (!formData.yourName || !formData.lovedOneName) {
      return res.status(400).json({ error: "Your Name and Your Loved One's Name are required." });
    }

    const password = String(req.body.password || "");
    const confirmPassword = String(req.body.confirmPassword || password);
    if (!password || password.length < 6) {
      return res.status(400).json({ error: "A private website password (minimum 6 characters) is required." });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match." });
    }

    const user = await db.ensureUser(creatorToken, formData.yourName, formData.creatorEmail);
    if (user.status === "suspended") {
      return res.status(403).json({ error: "Your creator account has been suspended." });
    }

    const id = await generateUniqueId();
    const files = req.files || {};
    const mediaMetaRows = [];

    const couplePhotos = [];
    for (const f of files.couplePhotos || []) {
      const saved = await storage.saveFile(id, "couple", f);
      couplePhotos.push(saved);
      mediaMetaRows.push({ ...saved, category: "couplePhoto" });
    }
    const memoryPhotos = [];
    for (const f of files.memoryPhotos || []) {
      const saved = await storage.saveFile(id, "memory", f);
      memoryPhotos.push(saved);
      mediaMetaRows.push({ ...saved, category: "memoryPhoto" });
    }
    const videos = [];
    for (const f of files.videos || []) {
      const saved = await storage.saveFile(id, "video", f);
      videos.push(saved);
      mediaMetaRows.push({ ...saved, category: "video" });
    }
    let music = null;
    if (files.music?.[0]) {
      music = await storage.saveFile(id, "music", files.music[0]);
      mediaMetaRows.push({ ...music, category: "music" });
    }

    const media = { couplePhotos, memoryPhotos, videos, music };
    const variationSeed = Number(req.body.variationSeed || 0);
    const config = buildPersonalizedConfig(formData, media, variationSeed);
    const passwordHash = await bcrypt.hash(password, 10);
    const now = new Date().toISOString();

    await db.createWebsite({
      id,
      user_id: user.id,
      title: config.meta.siteTitle,
      occasion: config.meta.occasion || formData.occasion,
      your_name: formData.yourName,
      loved_one_name: formData.lovedOneName,
      relationship_type: formData.relationshipType,
      new_year: formData.newYear,
      website_style: formData.websiteStyle,
      welcome_text: formData.welcomeText,
      password_hint: formData.passwordHint,
      password_hash: passwordHash,
      status: "active",
      config_json: JSON.stringify(config),
      form_data_json: JSON.stringify(formData),
      media_json: JSON.stringify(media),
      last_activity_at: now,
      created_at: now,
      updated_at: now,
    });

    await db.saveMediaMetadata(id, mediaMetaRows);
    await db.logSecurityEvent({
      event_type: "website_created",
      website_id: id,
      user_id: user.id,
      status: "success",
      detail: `Occasion: ${config.meta.occasion}`,
    });

    const url = `${getBaseUrl(req)}/surprise/${id}`;
    res.status(201).json({
      id,
      url,
      occasion: config.meta.occasion,
      hasPassword: true,
      formData,
      media,
      config,
      createdAt: now,
    });
  } catch (err) {
    console.error("[POST /api/websites]", err);
    res.status(500).json({ error: err.message || "Failed to create website" });
  }
});

app.get("/api/websites", async (req, res) => {
  try {
    const creatorToken = String(req.query.creatorToken || req.headers["x-creator-token"] || "").trim();
    if (!creatorToken) return res.json({ websites: [] });

    const user = await db.getUserByToken(creatorToken);
    if (!user) return res.json({ websites: [] });

    const rows = await db.listWebsitesByUser(user.id);
    const baseUrl = getBaseUrl(req);
    const websites = rows.map((row) => ({
      id: row.id,
      url: `${baseUrl}/surprise/${row.id}`,
      title: row.title,
      occasion: row.occasion,
      yourName: row.your_name,
      lovedOneName: row.loved_one_name,
      relationshipType: row.relationship_type,
      newYear: row.new_year,
      websiteStyle: row.website_style,
      status: row.status,
      hasPassword: true,
      viewsCount: row.views_count || 0,
      unlockSuccessCount: row.unlock_success_count || 0,
      formData: JSON.parse(row.form_data_json || "{}"),
      media: JSON.parse(row.media_json || "{}"),
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));
    res.json({ websites, userStatus: user.status });
  } catch (err) {
    console.error("[GET /api/websites]", err);
    res.status(500).json({ error: "Failed to load websites" });
  }
});

// Public recipient metadata check: NEVER exposes config, letters, or media before password auth!
app.get("/api/websites/:id", async (req, res) => {
  try {
    const row = await db.getWebsiteById(req.params.id);
    if (!row) return res.status(404).json({ error: "Surprise website not found." });

    if (row.status === "disabled") {
      return res.status(403).json({ disabled: true, error: "This surprise website is currently unavailable." });
    }

    const recipientSession = await getValidRecipientSession(req, row.id);
    if (!recipientSession) {
      return res.json({
        id: row.id,
        protected: true,
        welcomeText: row.welcome_text || "",
        passwordHint: row.password_hint || "",
        occasion: row.occasion,
        websiteStyle: row.website_style,
      });
    }

    res.json({
      id: row.id,
      protected: false,
      occasion: row.occasion,
      websiteStyle: row.website_style,
      config: JSON.parse(row.config_json),
      createdAt: row.created_at,
    });
  } catch (err) {
    console.error("[GET /api/websites/:id]", err);
    res.status(500).json({ error: "Failed to load website" });
  }
});

app.post("/api/websites/:id/unlock", unlockLimiter, async (req, res) => {
  try {
    const row = await db.getWebsiteById(req.params.id);
    if (!row) return res.status(404).json({ error: "Surprise website not found." });
    if (row.status === "disabled") {
      return res.status(403).json({ error: "This surprise website is currently unavailable." });
    }

    const ip = req.ip || "unknown";
    const lockMsg = checkSiteLockout(row.id, ip);
    if (lockMsg) {
      return res.status(429).json({ error: lockMsg });
    }

    const password = String(req.body.password || "");
    const match = await bcrypt.compare(password, row.password_hash);
    if (!match) {
      recordSiteFailure(row.id, ip);
      await db.recordUnlockAttempt(row.id, false);
      await db.logSecurityEvent({
        event_type: "unlock_failed",
        website_id: row.id,
        user_id: row.user_id,
        status: "failure",
      });
      return res.status(401).json({
        error: "That doesn't seem to be the secret password 💔 Please check with the one who made this surprise for you.",
      });
    }

    clearSiteFailure(row.id, ip);
    await db.recordUnlockAttempt(row.id, true);
    await db.logSecurityEvent({
      event_type: "unlock_success",
      website_id: row.id,
      user_id: row.user_id,
      status: "success",
    });

    const sessionId = `rec_${crypto.randomBytes(24).toString("hex")}`;
    await db.createSession({
      sessionId,
      sessionType: "recipient",
      websiteId: row.id,
      ttlMs: 12 * 60 * 60 * 1000,
    });
    setSessionCookie(res, `dyronix_rec_${row.id}`, signToken(sessionId), 12 * 60 * 60);

    return res.json({
      unlocked: true,
      occasion: row.occasion,
      websiteStyle: row.website_style,
      config: JSON.parse(row.config_json),
    });
  } catch (err) {
    console.error("[POST /api/websites/:id/unlock]", err);
    res.status(500).json({ error: "Failed to verify password" });
  }
});

// Private authenticated media route — blocks all unauthenticated access
app.get("/api/media/:siteId/:fileName", async (req, res) => {
  try {
    const { siteId, fileName } = req.params;
    const row = await db.getWebsiteById(siteId);
    if (!row || row.status === "disabled") {
      return res.status(404).json({ error: "Media not found" });
    }

    const recipientSess = await getValidRecipientSession(req, siteId);
    let isCreator = false;
    const creatorToken = String(req.query.creatorToken || req.headers["x-creator-token"] || "").trim();
    if (creatorToken) {
      const user = await db.getUserByToken(creatorToken);
      if (user && user.id === row.user_id) isCreator = true;
    }

    if (!recipientSess && !isCreator) {
      return res.status(401).json({ error: "Authentication required to access private media." });
    }

    const buf = await storage.getFileBuffer(siteId, fileName);
    if (!buf) return res.status(404).json({ error: "File not found" });

    const ext = path.extname(fileName).toLowerCase();
    const mimeMap = {
      ".jpg": "image/jpeg",
      ".jpeg": "image/jpeg",
      ".png": "image/png",
      ".webp": "image/webp",
      ".gif": "image/gif",
      ".mp4": "video/mp4",
      ".mov": "video/quicktime",
      ".webm": "video/webm",
      ".mp3": "audio/mpeg",
      ".wav": "audio/wav",
      ".m4a": "audio/mp4",
    };
    res.setHeader("Content-Type", mimeMap[ext] || "application/octet-stream");
    res.setHeader("Cache-Control", "private, max-age=3600");
    res.send(buf);
  } catch (err) {
    res.status(500).json({ error: "Failed to load media" });
  }
});

app.put("/api/websites/:id", mediaUploadFields, async (req, res) => {
  try {
    const creatorToken = String(req.body.creatorToken || req.headers["x-creator-token"] || "").trim();
    if (!creatorToken) return res.status(401).json({ error: "Unauthorized" });

    const user = await db.getUserByToken(creatorToken);
    if (!user) return res.status(401).json({ error: "Unauthorized" });
    if (user.status === "suspended") return res.status(403).json({ error: "Account suspended." });

    const existing = await db.getWebsiteById(req.params.id);
    if (!existing || existing.user_id !== user.id) {
      return res.status(404).json({ error: "Website not found or access denied." });
    }

    const formData = extractFormData(req.body);
    if (!formData.yourName || !formData.lovedOneName) {
      return res.status(400).json({ error: "Your Name and Your Loved One's Name are required." });
    }

    const existingMedia = JSON.parse(existing.media_json || "{}");
    const files = req.files || {};
    const newMediaMeta = [];

    let couplePhotos = existingMedia.couplePhotos || [];
    if (files.couplePhotos?.length) {
      couplePhotos = [];
      for (const f of files.couplePhotos) {
        const saved = await storage.saveFile(existing.id, "couple", f);
        couplePhotos.push(saved);
        newMediaMeta.push({ ...saved, category: "couplePhoto" });
      }
    }

    let memoryPhotos = existingMedia.memoryPhotos || [];
    if (files.memoryPhotos?.length) {
      memoryPhotos = [];
      for (const f of files.memoryPhotos) {
        const saved = await storage.saveFile(existing.id, "memory", f);
        memoryPhotos.push(saved);
        newMediaMeta.push({ ...saved, category: "memoryPhoto" });
      }
    }

    let videos = existingMedia.videos || [];
    if (files.videos?.length) {
      videos = [];
      for (const f of files.videos) {
        const saved = await storage.saveFile(existing.id, "video", f);
        videos.push(saved);
        newMediaMeta.push({ ...saved, category: "video" });
      }
    }

    let music = existingMedia.music || null;
    if (files.music?.[0]) {
      music = await storage.saveFile(existing.id, "music", files.music[0]);
      newMediaMeta.push({ ...music, category: "music" });
    }

    let passwordHash = existing.password_hash;
    if (req.body.password && String(req.body.password).trim()) {
      const pw = String(req.body.password);
      const cpw = String(req.body.confirmPassword || pw);
      if (pw.length < 6) return res.status(400).json({ error: "New password must be at least 6 characters." });
      if (pw !== cpw) return res.status(400).json({ error: "Passwords do not match." });
      passwordHash = await bcrypt.hash(pw, 10);
    }

    const media = { couplePhotos, memoryPhotos, videos, music };
    const variationSeed = Number(req.body.variationSeed || 0);
    const config = buildPersonalizedConfig(formData, media, variationSeed);
    const now = new Date().toISOString();

    await db.updateWebsite(existing.id, user.id, {
      title: config.meta.siteTitle,
      occasion: config.meta.occasion || formData.occasion,
      your_name: formData.yourName,
      loved_one_name: formData.lovedOneName,
      relationship_type: formData.relationshipType,
      new_year: formData.newYear,
      website_style: formData.websiteStyle,
      welcome_text: formData.welcomeText,
      password_hint: formData.passwordHint,
      password_hash: passwordHash,
      config_json: JSON.stringify(config),
      form_data_json: JSON.stringify(formData),
      media_json: JSON.stringify(media),
      last_activity_at: now,
      updated_at: now,
    });

    if (newMediaMeta.length > 0) await db.saveMediaMetadata(existing.id, newMediaMeta);
    await db.logSecurityEvent({
      event_type: "website_edited",
      website_id: existing.id,
      user_id: user.id,
      status: "success",
    });

    res.json({
      id: existing.id,
      url: `${getBaseUrl(req)}/surprise/${existing.id}`,
      occasion: config.meta.occasion,
      hasPassword: true,
      formData,
      media,
      config,
      updatedAt: now,
    });
  } catch (err) {
    console.error("[PUT /api/websites/:id]", err);
    res.status(500).json({ error: err.message || "Failed to update website" });
  }
});

app.delete("/api/websites/:id", async (req, res) => {
  try {
    const creatorToken = String(req.query.creatorToken || req.headers["x-creator-token"] || "").trim();
    if (!creatorToken) return res.status(401).json({ error: "Unauthorized" });

    const user = await db.getUserByToken(creatorToken);
    if (!user) return res.status(401).json({ error: "Unauthorized" });

    const existing = await db.getWebsiteById(req.params.id);
    if (!existing || existing.user_id !== user.id) {
      return res.status(404).json({ error: "Website not found or access denied." });
    }

    const media = JSON.parse(existing.media_json || "{}");
    await storage.deleteSiteMedia(existing.id, collectMediaKeys(media));
    await db.deleteWebsite(existing.id, user.id);
    await db.logSecurityEvent({
      event_type: "website_deleted",
      website_id: existing.id,
      user_id: user.id,
      status: "success",
    });

    res.json({ deleted: true, id: existing.id });
  } catch (err) {
    console.error("[DELETE /api/websites/:id]", err);
    res.status(500).json({ error: "Failed to delete website" });
  }
});

/* -----------------------------------------------------------------
   ADMIN AUTHENTICATION & PORTAL APIS (/api/admin/*)
   ----------------------------------------------------------------- */
app.post("/api/admin/login", adminLoginLimiter, async (req, res) => {
  try {
    const email = String(req.body.email || "").trim().toLowerCase();
    const password = String(req.body.password || "");
    const admin = await db.getAdminByEmail(email);

    if (!admin || !(await bcrypt.compare(password, admin.password_hash))) {
      await db.logSecurityEvent({
        event_type: "admin_login_failed",
        status: "failure",
        detail: `Attempted email: ${email || "empty"}`,
      });
      return res.status(401).json({ error: "Invalid administrator email or password." });
    }

    const sessionId = `adm_sess_${crypto.randomBytes(24).toString("hex")}`;
    await db.createSession({
      sessionId,
      sessionType: "admin",
      adminId: admin.id,
      ttlMs: 8 * 60 * 60 * 1000,
    });
    await db.updateAdmin(admin.id, { last_login_at: new Date().toISOString() });
    await db.logSecurityEvent({
      event_type: "admin_login_success",
      status: "success",
      detail: admin.email,
    });
    await db.logAdminAudit({
      admin_id: admin.id,
      action: "admin_login",
      target_type: "admin",
      target_id: admin.id,
      status: "success",
    });

    setSessionCookie(res, "dyronix_admin_session", signToken(sessionId), 8 * 60 * 60);
    res.json({
      authenticated: true,
      email: admin.email,
      mustChangePassword: Boolean(admin.must_change_password),
    });
  } catch (err) {
    console.error("[POST /api/admin/login]", err);
    res.status(500).json({ error: "Login failed" });
  }
});

app.get("/api/admin/me", requireAdmin(true), (req, res) => {
  res.json({
    authenticated: true,
    id: req.admin.id,
    email: req.admin.email,
    role: req.admin.role,
    mustChangePassword: Boolean(req.admin.must_change_password),
    lastLoginAt: req.admin.last_login_at,
  });
});

app.post("/api/admin/change-password", requireAdmin(true), async (req, res) => {
  try {
    const newPassword = String(req.body.newPassword || "");
    const confirmPassword = String(req.body.confirmPassword || "");
    if (newPassword.length < 8) {
      return res.status(400).json({ error: "New admin password must be at least 8 characters." });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match." });
    }
    const hash = await bcrypt.hash(newPassword, 10);
    await db.updateAdmin(req.admin.id, { password_hash: hash, must_change_password: false });
    await db.logAdminAudit({
      admin_id: req.admin.id,
      action: "admin_password_changed",
      target_type: "admin",
      target_id: req.admin.id,
      status: "success",
    });
    res.json({ updated: true, mustChangePassword: false });
  } catch (err) {
    res.status(500).json({ error: "Failed to update password" });
  }
});

app.post("/api/admin/logout", requireAdmin(true), async (req, res) => {
  await db.deleteSession(req.adminSession.session_id);
  await db.logAdminAudit({
    admin_id: req.admin.id,
    action: "admin_logout",
    target_type: "admin",
    target_id: req.admin.id,
    status: "success",
  });
  clearSessionCookie(res, "dyronix_admin_session");
  res.json({ loggedOut: true });
});

app.get("/api/admin/overview", requireAdmin(false), async (req, res) => {
  try {
    const websites = await db.adminListWebsites();
    const users = await db.listUsers();
    const securityEvents = await db.listSecurityEvents(50);
    const auditLogs = await db.listAdminAuditLogs(50);
    const todayPrefix = new Date().toISOString().slice(0, 10);
    const baseUrl = getBaseUrl(req);

    const occasionCounts = {};
    websites.forEach((w) => {
      occasionCounts[w.occasion] = (occasionCounts[w.occasion] || 0) + 1;
    });

    res.json({
      stats: {
        totalUsers: users.length,
        totalWebsites: websites.length,
        activeWebsites: websites.filter((w) => w.status === "active").length,
        passwordProtectedWebsites: websites.length,
        totalWebsiteViews: websites.reduce((s, w) => s + Number(w.views_count || 0), 0),
        websitesCreatedToday: websites.filter((w) => String(w.created_at).startsWith(todayPrefix)).length,
      },
      occasionStats: occasionCounts,
      websites: websites.map((w) => ({ ...w, url: `${baseUrl}/surprise/${w.id}` })),
      users,
      securityEvents,
      auditLogs,
    });
  } catch (err) {
    console.error("[GET /api/admin/overview]", err);
    res.status(500).json({ error: "Failed to load admin overview" });
  }
});

app.patch("/api/admin/websites/:id/status", requireAdmin(false), async (req, res) => {
  try {
    const status = req.body.status === "disabled" ? "disabled" : "active";
    const updated = await db.adminUpdateWebsiteStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: "Website not found" });
    await db.logAdminAudit({
      admin_id: req.admin.id,
      action: status === "disabled" ? "website_disabled" : "website_reactivated",
      target_type: "website",
      target_id: req.params.id,
      status: "success",
    });
    res.json({ id: req.params.id, status });
  } catch (err) {
    res.status(500).json({ error: "Failed to update website status" });
  }
});

app.delete("/api/admin/websites/:id", requireAdmin(false), async (req, res) => {
  try {
    const existing = await db.getWebsiteById(req.params.id);
    if (!existing) return res.status(404).json({ error: "Website not found" });
    const media = JSON.parse(existing.media_json || "{}");
    await storage.deleteSiteMedia(existing.id, collectMediaKeys(media));
    await db.adminDeleteWebsite(existing.id);
    await db.logAdminAudit({
      admin_id: req.admin.id,
      action: "website_deleted",
      target_type: "website",
      target_id: req.params.id,
      status: "success",
    });
    res.json({ deleted: true, id: req.params.id });
  } catch (err) {
    res.status(500).json({ error: "Failed to delete website" });
  }
});

app.patch("/api/admin/users/:id/status", requireAdmin(false), async (req, res) => {
  try {
    const status = req.body.status === "suspended" ? "suspended" : "active";
    const updated = await db.updateUserStatus(req.params.id, status);
    if (!updated) return res.status(404).json({ error: "User not found" });
    await db.logAdminAudit({
      admin_id: req.admin.id,
      action: status === "suspended" ? "user_suspended" : "user_reactivated",
      target_type: "user",
      target_id: req.params.id,
      status: "success",
    });
    res.json({ id: req.params.id, status });
  } catch (err) {
    res.status(500).json({ error: "Failed to update user status" });
  }
});

/* -----------------------------------------------------------------
   STATIC ASSETS & PAGE ROUTES (/surprise/:id, /love/:id, /admin)
   ----------------------------------------------------------------- */
app.use(express.static(path.join(__dirname), { index: "index.html" }));

app.get(["/surprise/:id", "/love/:id"], (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/admin", (req, res) => {
  res.sendFile(path.join(__dirname, "admin.html"));
});

if (require.main === module) {
  ensureInitialized()
    .then(() => {
      app.listen(PORT, () => {
        console.log(`DYRONIX Surprise Platform running at http://localhost:${PORT}`);
      });
    })
    .catch((err) => {
      console.error("Failed to start server:", err);
      process.exit(1);
    });
}

module.exports = app;
