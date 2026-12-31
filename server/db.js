const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const DATA_DIR = path.join(__dirname, "..", "data");

/**
 * DYRONIX Database Adapter
 * Supports: Supabase PostgreSQL, Standalone PostgreSQL, and Built-in Node SQLite (default).
 */
class DatabaseAdapter {
  constructor() {
    this.mode = "sqlite";
    this.sqlite = null;
    this.pgPool = null;
    this.supabase = null;
  }

  async init() {
    if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const { createClient } = require("@supabase/supabase-js");
      this.supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_ROLE_KEY,
        { auth: { persistSession: false } }
      );
      this.mode = "supabase";
      console.log("[DB] Using Supabase PostgreSQL backend");
      return;
    }

    if (process.env.DATABASE_URL) {
      const { Pool } = require("pg");
      this.pgPool = new Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.PGSSL === "false" ? false : { rejectUnauthorized: false },
      });
      await this.pgPool.query(`
        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY,
          creator_token TEXT UNIQUE NOT NULL,
          name TEXT DEFAULT '',
          email TEXT DEFAULT '',
          status TEXT NOT NULL DEFAULT 'active',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_users (
          id TEXT PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          password_hash TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'admin',
          must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
          last_login_at TEXT,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS websites (
          id TEXT PRIMARY KEY,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          occasion TEXT NOT NULL DEFAULT 'New Year Surprise',
          your_name TEXT NOT NULL,
          loved_one_name TEXT NOT NULL,
          relationship_type TEXT NOT NULL,
          new_year TEXT NOT NULL DEFAULT '2027',
          website_style TEXT NOT NULL DEFAULT 'Romantic',
          welcome_text TEXT DEFAULT '',
          password_hint TEXT DEFAULT '',
          password_hash TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'active',
          config_json TEXT NOT NULL,
          form_data_json TEXT NOT NULL,
          media_json TEXT NOT NULL,
          last_activity_at TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS website_media (
          id TEXT PRIMARY KEY,
          website_id TEXT NOT NULL,
          category TEXT NOT NULL,
          storage_key TEXT NOT NULL,
          file_name TEXT NOT NULL,
          original_name TEXT DEFAULT '',
          mime_type TEXT DEFAULT '',
          size_bytes INTEGER DEFAULT 0,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS website_access (
          session_id TEXT PRIMARY KEY,
          session_type TEXT NOT NULL,
          website_id TEXT,
          admin_id TEXT,
          expires_at TEXT NOT NULL,
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS website_analytics (
          website_id TEXT PRIMARY KEY,
          views_count INTEGER NOT NULL DEFAULT 0,
          unlock_success_count INTEGER NOT NULL DEFAULT 0,
          unlock_failed_count INTEGER NOT NULL DEFAULT 0,
          last_viewed_at TEXT
        );
        CREATE TABLE IF NOT EXISTS security_events (
          id TEXT PRIMARY KEY,
          event_type TEXT NOT NULL,
          website_id TEXT,
          user_id TEXT,
          status TEXT NOT NULL DEFAULT 'success',
          detail TEXT DEFAULT '',
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS admin_audit_logs (
          id TEXT PRIMARY KEY,
          admin_id TEXT,
          action TEXT NOT NULL,
          target_type TEXT DEFAULT '',
          target_id TEXT DEFAULT '',
          status TEXT NOT NULL DEFAULT 'success',
          created_at TEXT NOT NULL
        );
      `);
      this.mode = "postgres";
      console.log("[DB] Using PostgreSQL backend");
      return;
    }

    fs.mkdirSync(DATA_DIR, { recursive: true });
    const { DatabaseSync } = require("node:sqlite");
    this.sqlite = new DatabaseSync(path.join(DATA_DIR, "dyronix.db"));
    this.sqlite.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        creator_token TEXT UNIQUE NOT NULL,
        name TEXT DEFAULT '',
        email TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'active',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS admin_users (
        id TEXT PRIMARY KEY,
        email TEXT UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'admin',
        must_change_password INTEGER NOT NULL DEFAULT 1,
        last_login_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS websites (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        title TEXT NOT NULL,
        occasion TEXT NOT NULL DEFAULT 'New Year Surprise',
        your_name TEXT NOT NULL,
        loved_one_name TEXT NOT NULL,
        relationship_type TEXT NOT NULL,
        new_year TEXT NOT NULL DEFAULT '2027',
        website_style TEXT NOT NULL DEFAULT 'Romantic',
        welcome_text TEXT DEFAULT '',
        password_hint TEXT DEFAULT '',
        password_hash TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        config_json TEXT NOT NULL,
        form_data_json TEXT NOT NULL,
        media_json TEXT NOT NULL,
        last_activity_at TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_websites_user_id ON websites (user_id);
      CREATE TABLE IF NOT EXISTS website_media (
        id TEXT PRIMARY KEY,
        website_id TEXT NOT NULL,
        category TEXT NOT NULL,
        storage_key TEXT NOT NULL,
        file_name TEXT NOT NULL,
        original_name TEXT DEFAULT '',
        mime_type TEXT DEFAULT '',
        size_bytes INTEGER DEFAULT 0,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS website_access (
        session_id TEXT PRIMARY KEY,
        session_type TEXT NOT NULL,
        website_id TEXT,
        admin_id TEXT,
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS website_analytics (
        website_id TEXT PRIMARY KEY,
        views_count INTEGER NOT NULL DEFAULT 0,
        unlock_success_count INTEGER NOT NULL DEFAULT 0,
        unlock_failed_count INTEGER NOT NULL DEFAULT 0,
        last_viewed_at TEXT
      );
      CREATE TABLE IF NOT EXISTS security_events (
        id TEXT PRIMARY KEY,
        event_type TEXT NOT NULL,
        website_id TEXT,
        user_id TEXT,
        status TEXT NOT NULL DEFAULT 'success',
        detail TEXT DEFAULT '',
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS admin_audit_logs (
        id TEXT PRIMARY KEY,
        admin_id TEXT,
        action TEXT NOT NULL,
        target_type TEXT DEFAULT '',
        target_id TEXT DEFAULT '',
        status TEXT NOT NULL DEFAULT 'success',
        created_at TEXT NOT NULL
      );
    `);
    this.mode = "sqlite";
    console.log("[DB] Using persistent SQLite database at data/dyronix.db");
  }

  /* -----------------------------------------------------------------
     USERS (CREATORS)
     ----------------------------------------------------------------- */
  async ensureUser(creatorToken, name = "", email = "") {
    if (!creatorToken) return null;
    const now = new Date().toISOString();
    const cleanEmail = String(email || "").trim().toLowerCase();
    const cleanName = String(name || "").trim();

    const existing = await this.getUserByToken(creatorToken);
    if (!existing) {
      const id = `usr_${crypto.randomBytes(6).toString("hex")}`;
      if (this.mode === "supabase") {
        const { data } = await this.supabase
          .from("users")
          .insert({ id, creator_token: creatorToken, name: cleanName, email: cleanEmail, status: "active", created_at: now, updated_at: now })
          .select()
          .single();
        return data;
      }
      if (this.mode === "postgres") {
        const res = await this.pgPool.query(
          "INSERT INTO users (id, creator_token, name, email, status, created_at, updated_at) VALUES ($1,$2,$3,$4,'active',$5,$6) RETURNING *",
          [id, creatorToken, cleanName, cleanEmail, now, now]
        );
        return res.rows[0];
      }
      this.sqlite
        .prepare("INSERT INTO users (id, creator_token, name, email, status, created_at, updated_at) VALUES (?,?,?,?, 'active', ?,?)")
        .run(id, creatorToken, cleanName, cleanEmail, now, now);
      return this.getUserByToken(creatorToken);
    }

    if (cleanName || cleanEmail) {
      const nextName = cleanName || existing.name;
      const nextEmail = cleanEmail || existing.email;
      if (this.mode === "supabase") {
        const { data } = await this.supabase
          .from("users")
          .update({ name: nextName, email: nextEmail, updated_at: now })
          .eq("id", existing.id)
          .select()
          .single();
        return data;
      }
      if (this.mode === "postgres") {
        const res = await this.pgPool.query(
          "UPDATE users SET name = $1, email = $2, updated_at = $3 WHERE id = $4 RETURNING *",
          [nextName, nextEmail, now, existing.id]
        );
        return res.rows[0];
      }
      this.sqlite
        .prepare("UPDATE users SET name = ?, email = ?, updated_at = ? WHERE id = ?")
        .run(nextName, nextEmail, now, existing.id);
      return this.getUserById(existing.id);
    }
    return existing;
  }

  async getUserByToken(creatorToken) {
    if (!creatorToken) return null;
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("users").select("*").eq("creator_token", creatorToken).maybeSingle();
      return data || null;
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT * FROM users WHERE creator_token = $1 LIMIT 1", [creatorToken]);
      return res.rows[0] || null;
    }
    return this.sqlite.prepare("SELECT * FROM users WHERE creator_token = ? LIMIT 1").get(creatorToken) || null;
  }

  async getUserById(id) {
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("users").select("*").eq("id", id).maybeSingle();
      return data || null;
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT * FROM users WHERE id = $1 LIMIT 1", [id]);
      return res.rows[0] || null;
    }
    return this.sqlite.prepare("SELECT * FROM users WHERE id = ? LIMIT 1").get(id) || null;
  }

  async listUsers() {
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("users").select("*").order("created_at", { ascending: false });
      return data || [];
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT * FROM users ORDER BY created_at DESC");
      return res.rows;
    }
    return this.sqlite.prepare("SELECT * FROM users ORDER BY created_at DESC").all();
  }

  async updateUserStatus(userId, status) {
    const now = new Date().toISOString();
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("users").update({ status, updated_at: now }).eq("id", userId).select().maybeSingle();
      return data || null;
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("UPDATE users SET status = $1, updated_at = $2 WHERE id = $3 RETURNING *", [status, now, userId]);
      return res.rows[0] || null;
    }
    const info = this.sqlite.prepare("UPDATE users SET status = ?, updated_at = ? WHERE id = ?").run(status, now, userId);
    return info.changes ? this.getUserById(userId) : null;
  }

  /* -----------------------------------------------------------------
     ADMIN USERS
     ----------------------------------------------------------------- */
  async countAdmins() {
    if (this.mode === "supabase") {
      const { count } = await this.supabase.from("admin_users").select("*", { count: "exact", head: true });
      return count || 0;
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT COUNT(*)::int AS cnt FROM admin_users");
      return res.rows[0]?.cnt || 0;
    }
    return this.sqlite.prepare("SELECT COUNT(*) AS cnt FROM admin_users").get().cnt;
  }

  async getAdminByEmail(email) {
    const clean = String(email || "").trim().toLowerCase();
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("admin_users").select("*").eq("email", clean).maybeSingle();
      return data || null;
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT * FROM admin_users WHERE email = $1 LIMIT 1", [clean]);
      return res.rows[0] || null;
    }
    const row = this.sqlite.prepare("SELECT * FROM admin_users WHERE email = ? LIMIT 1").get(clean);
    if (row) row.must_change_password = Boolean(row.must_change_password);
    return row || null;
  }

  async getAdminById(id) {
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("admin_users").select("*").eq("id", id).maybeSingle();
      return data || null;
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT * FROM admin_users WHERE id = $1 LIMIT 1", [id]);
      return res.rows[0] || null;
    }
    const row = this.sqlite.prepare("SELECT * FROM admin_users WHERE id = ? LIMIT 1").get(id);
    if (row) row.must_change_password = Boolean(row.must_change_password);
    return row || null;
  }

  async createAdmin({ id, email, password_hash, must_change_password = true }) {
    const now = new Date().toISOString();
    const cleanEmail = String(email).trim().toLowerCase();
    if (this.mode === "supabase") {
      const { data, error } = await this.supabase
        .from("admin_users")
        .insert({ id, email: cleanEmail, password_hash, role: "admin", must_change_password, created_at: now, updated_at: now })
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data;
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query(
        "INSERT INTO admin_users (id, email, password_hash, role, must_change_password, created_at, updated_at) VALUES ($1,$2,$3,'admin',$4,$5,$6) RETURNING *",
        [id, cleanEmail, password_hash, must_change_password, now, now]
      );
      return res.rows[0];
    }
    this.sqlite
      .prepare("INSERT INTO admin_users (id, email, password_hash, role, must_change_password, created_at, updated_at) VALUES (?,?,?,'admin',?,?,?)")
      .run(id, cleanEmail, password_hash, must_change_password ? 1 : 0, now, now);
    return this.getAdminById(id);
  }

  async updateAdmin(id, updates) {
    const now = new Date().toISOString();
    const payload = { ...updates, updated_at: now };
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("admin_users").update(payload).eq("id", id).select().single();
      return data;
    }
    const keys = Object.keys(payload);
    if (this.mode === "postgres") {
      const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
      const vals = keys.map((k) => payload[k]);
      vals.push(id);
      const res = await this.pgPool.query(`UPDATE admin_users SET ${setClause} WHERE id = $${keys.length + 1} RETURNING *`, vals);
      return res.rows[0];
    }
    const setClause = keys.map((k) => `${k} = ?`).join(", ");
    const vals = keys.map((k) => (typeof payload[k] === "boolean" ? (payload[k] ? 1 : 0) : payload[k]));
    vals.push(id);
    this.sqlite.prepare(`UPDATE admin_users SET ${setClause} WHERE id = ?`).run(...vals);
    return this.getAdminById(id);
  }

  /* -----------------------------------------------------------------
     WEBSITES & ANALYTICS
     ----------------------------------------------------------------- */
  async createWebsite(record) {
    if (this.mode === "supabase") {
      const { data, error } = await this.supabase.from("websites").insert(record).select().single();
      if (error) throw new Error(error.message);
      await this.supabase.from("website_analytics").insert({ website_id: record.id, views_count: 0, unlock_success_count: 0, unlock_failed_count: 0 });
      return data;
    }

    const cols = [
      "id", "user_id", "title", "occasion", "your_name", "loved_one_name", "relationship_type",
      "new_year", "website_style", "welcome_text", "password_hint", "password_hash", "status",
      "config_json", "form_data_json", "media_json", "last_activity_at", "created_at", "updated_at"
    ];
    const values = cols.map((c) => record[c] ?? "");

    if (this.mode === "postgres") {
      const placeholders = cols.map((_, i) => `$${i + 1}`).join(", ");
      const res = await this.pgPool.query(`INSERT INTO websites (${cols.join(", ")}) VALUES (${placeholders}) RETURNING *`, values);
      await this.pgPool.query("INSERT INTO website_analytics (website_id) VALUES ($1) ON CONFLICT DO NOTHING", [record.id]);
      return res.rows[0];
    }

    const placeholders = cols.map(() => "?").join(", ");
    this.sqlite.prepare(`INSERT INTO websites (${cols.join(", ")}) VALUES (${placeholders})`).run(...values);
    this.sqlite.prepare("INSERT OR IGNORE INTO website_analytics (website_id) VALUES (?)").run(record.id);
    return this.getWebsiteById(record.id);
  }

  async getWebsiteById(id) {
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("websites").select("*").eq("id", id).maybeSingle();
      return data || null;
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT * FROM websites WHERE id = $1 LIMIT 1", [id]);
      return res.rows[0] || null;
    }
    return this.sqlite.prepare("SELECT * FROM websites WHERE id = ? LIMIT 1").get(id) || null;
  }

  async listWebsitesByUser(userId) {
    if (!userId) return [];
    if (this.mode === "supabase") {
      const { data } = await this.supabase
        .from("websites")
        .select("*, website_analytics(views_count, unlock_success_count, unlock_failed_count, last_viewed_at)")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });
      return (data || []).map((w) => ({
        ...w,
        views_count: w.website_analytics?.views_count || 0,
        unlock_success_count: w.website_analytics?.unlock_success_count || 0,
      }));
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query(
        `SELECT w.*, COALESCE(a.views_count, 0) AS views_count, COALESCE(a.unlock_success_count, 0) AS unlock_success_count
         FROM websites w LEFT JOIN website_analytics a ON a.website_id = w.id
         WHERE w.user_id = $1 ORDER BY w.created_at DESC`,
        [userId]
      );
      return res.rows;
    }
    return this.sqlite
      .prepare(
        `SELECT w.*, COALESCE(a.views_count, 0) AS views_count, COALESCE(a.unlock_success_count, 0) AS unlock_success_count
         FROM websites w LEFT JOIN website_analytics a ON a.website_id = w.id
         WHERE w.user_id = ? ORDER BY w.created_at DESC`
      )
      .all(userId);
  }

  async updateWebsite(id, userId, updates) {
    const allowed = [
      "title", "occasion", "your_name", "loved_one_name", "relationship_type", "new_year",
      "website_style", "welcome_text", "password_hint", "password_hash",
      "config_json", "form_data_json", "media_json", "last_activity_at", "updated_at"
    ];
    const keys = Object.keys(updates).filter((k) => allowed.includes(k));
    if (keys.length === 0) return this.getWebsiteById(id);

    if (this.mode === "supabase") {
      const payload = {};
      keys.forEach((k) => (payload[k] = updates[k]));
      const { data } = await this.supabase.from("websites").update(payload).eq("id", id).eq("user_id", userId).select().maybeSingle();
      return data || null;
    }
    if (this.mode === "postgres") {
      const setClause = keys.map((k, i) => `${k} = $${i + 1}`).join(", ");
      const values = keys.map((k) => updates[k]);
      values.push(id, userId);
      const res = await this.pgPool.query(
        `UPDATE websites SET ${setClause} WHERE id = $${keys.length + 1} AND user_id = $${keys.length + 2} RETURNING *`,
        values
      );
      return res.rows[0] || null;
    }
    const setClause = keys.map((k) => `${k} = ?`).join(", ");
    const values = keys.map((k) => updates[k]);
    values.push(id, userId);
    const info = this.sqlite.prepare(`UPDATE websites SET ${setClause} WHERE id = ? AND user_id = ?`).run(...values);
    return info.changes ? this.getWebsiteById(id) : null;
  }

  async deleteWebsite(id, userId) {
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("websites").delete().eq("id", id).eq("user_id", userId).select().maybeSingle();
      return Boolean(data);
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("DELETE FROM websites WHERE id = $1 AND user_id = $2", [id, userId]);
      return res.rowCount > 0;
    }
    const ok = this.sqlite.prepare("DELETE FROM websites WHERE id = ? AND user_id = ?").run(id, userId).changes > 0;
    if (ok) {
      this.sqlite.prepare("DELETE FROM website_media WHERE website_id = ?").run(id);
      this.sqlite.prepare("DELETE FROM website_analytics WHERE website_id = ?").run(id);
      this.sqlite.prepare("DELETE FROM website_access WHERE website_id = ?").run(id);
    }
    return ok;
  }

  async recordUnlockAttempt(websiteId, success) {
    const now = new Date().toISOString();
    if (this.mode === "supabase") {
      const { data: a } = await this.supabase.from("website_analytics").select("*").eq("website_id", websiteId).maybeSingle();
      const views = (a?.views_count || 0) + (success ? 1 : 0);
      const ok = (a?.unlock_success_count || 0) + (success ? 1 : 0);
      const fail = (a?.unlock_failed_count || 0) + (success ? 0 : 1);
      await this.supabase.from("website_analytics").upsert({
        website_id: websiteId,
        views_count: views,
        unlock_success_count: ok,
        unlock_failed_count: fail,
        last_viewed_at: success ? now : a?.last_viewed_at || null,
      });
      await this.supabase.from("websites").update({ last_activity_at: now }).eq("id", websiteId);
      return;
    }
    if (this.mode === "postgres") {
      if (success) {
        await this.pgPool.query(
          "UPDATE website_analytics SET views_count = views_count + 1, unlock_success_count = unlock_success_count + 1, last_viewed_at = $1 WHERE website_id = $2",
          [now, websiteId]
        );
      } else {
        await this.pgPool.query(
          "UPDATE website_analytics SET unlock_failed_count = unlock_failed_count + 1 WHERE website_id = $1",
          [websiteId]
        );
      }
      await this.pgPool.query("UPDATE websites SET last_activity_at = $1 WHERE id = $2", [now, websiteId]);
      return;
    }
    if (success) {
      this.sqlite
        .prepare("UPDATE website_analytics SET views_count = views_count + 1, unlock_success_count = unlock_success_count + 1, last_viewed_at = ? WHERE website_id = ?")
        .run(now, websiteId);
    } else {
      this.sqlite.prepare("UPDATE website_analytics SET unlock_failed_count = unlock_failed_count + 1 WHERE website_id = ?").run(websiteId);
    }
    this.sqlite.prepare("UPDATE websites SET last_activity_at = ? WHERE id = ?").run(now, websiteId);
  }

  /* -----------------------------------------------------------------
     MEDIA METADATA
     ----------------------------------------------------------------- */
  async saveMediaMetadata(websiteId, items) {
    if (!Array.isArray(items) || items.length === 0) return;
    const now = new Date().toISOString();
    const rows = items.map((item) => ({
      id: crypto.randomUUID(),
      website_id: websiteId,
      category: item.category || "media",
      storage_key: item.key,
      file_name: item.fileName,
      original_name: item.originalName || "",
      mime_type: item.mimeType || "",
      size_bytes: Number(item.size || 0),
      created_at: now,
    }));

    if (this.mode === "supabase") {
      await this.supabase.from("website_media").insert(rows);
      return;
    }
    if (this.mode === "postgres") {
      for (const r of rows) {
        await this.pgPool.query(
          "INSERT INTO website_media (id, website_id, category, storage_key, file_name, original_name, mime_type, size_bytes, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)",
          [r.id, r.website_id, r.category, r.storage_key, r.file_name, r.original_name, r.mime_type, r.size_bytes, r.created_at]
        );
      }
      return;
    }
    const stmt = this.sqlite.prepare(
      "INSERT INTO website_media (id, website_id, category, storage_key, file_name, original_name, mime_type, size_bytes, created_at) VALUES (?,?,?,?,?,?,?,?,?)"
    );
    for (const r of rows) {
      stmt.run(r.id, r.website_id, r.category, r.storage_key, r.file_name, r.original_name, r.mime_type, r.size_bytes, r.created_at);
    }
  }

  /* -----------------------------------------------------------------
     ACCESS SESSIONS (RECIPIENT & ADMIN)
     ----------------------------------------------------------------- */
  async createSession({ sessionId, sessionType, websiteId = null, adminId = null, ttlMs = 86400000 }) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ttlMs).toISOString();
    const createdAt = now.toISOString();
    if (this.mode === "supabase") {
      await this.supabase.from("website_access").insert({
        session_id: sessionId,
        session_type: sessionType,
        website_id: websiteId,
        admin_id: adminId,
        expires_at: expiresAt,
        created_at: createdAt,
      });
      return;
    }
    if (this.mode === "postgres") {
      await this.pgPool.query(
        "INSERT INTO website_access (session_id, session_type, website_id, admin_id, expires_at, created_at) VALUES ($1,$2,$3,$4,$5,$6)",
        [sessionId, sessionType, websiteId, adminId, expiresAt, createdAt]
      );
      return;
    }
    this.sqlite
      .prepare("INSERT INTO website_access (session_id, session_type, website_id, admin_id, expires_at, created_at) VALUES (?,?,?,?,?,?)")
      .run(sessionId, sessionType, websiteId, adminId, expiresAt, createdAt);
  }

  async getSession(sessionId) {
    if (!sessionId) return null;
    let row = null;
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("website_access").select("*").eq("session_id", sessionId).maybeSingle();
      row = data || null;
    } else if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT * FROM website_access WHERE session_id = $1 LIMIT 1", [sessionId]);
      row = res.rows[0] || null;
    } else {
      row = this.sqlite.prepare("SELECT * FROM website_access WHERE session_id = ? LIMIT 1").get(sessionId) || null;
    }
    if (!row) return null;
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await this.deleteSession(sessionId);
      return null;
    }
    return row;
  }

  async deleteSession(sessionId) {
    if (!sessionId) return;
    if (this.mode === "supabase") {
      await this.supabase.from("website_access").delete().eq("session_id", sessionId);
      return;
    }
    if (this.mode === "postgres") {
      await this.pgPool.query("DELETE FROM website_access WHERE session_id = $1", [sessionId]);
      return;
    }
    this.sqlite.prepare("DELETE FROM website_access WHERE session_id = ?").run(sessionId);
  }

  /* -----------------------------------------------------------------
     ADMIN QUERIES (METADATA ONLY — NEVER EXPOSES PASSWORDS OR PRIVATE CONTENT)
     ----------------------------------------------------------------- */
  async adminListWebsites() {
    if (this.mode === "supabase") {
      const { data } = await this.supabase
        .from("websites")
        .select("id, user_id, title, occasion, your_name, loved_one_name, relationship_type, new_year, website_style, status, last_activity_at, created_at, updated_at, users(email, name, status), website_analytics(views_count, unlock_success_count, unlock_failed_count)")
        .order("created_at", { ascending: false });
      return (data || []).map((w) => ({
        id: w.id,
        user_id: w.user_id,
        creator_name: w.users?.name || w.your_name,
        creator_email: w.users?.email || "",
        creator_status: w.users?.status || "active",
        title: w.title,
        occasion: w.occasion,
        your_name: w.your_name,
        loved_one_name: w.loved_one_name,
        relationship_type: w.relationship_type,
        new_year: w.new_year,
        website_style: w.website_style,
        status: w.status,
        password_protected: true,
        views_count: w.website_analytics?.views_count || 0,
        unlock_success_count: w.website_analytics?.unlock_success_count || 0,
        unlock_failed_count: w.website_analytics?.unlock_failed_count || 0,
        last_activity_at: w.last_activity_at,
        created_at: w.created_at,
      }));
    }

    const sql = `
      SELECT w.id, w.user_id, w.title, w.occasion, w.your_name, w.loved_one_name, w.relationship_type,
             w.new_year, w.website_style, w.status, w.last_activity_at, w.created_at,
             COALESCE(u.name, w.your_name) AS creator_name,
             COALESCE(u.email, '') AS creator_email,
             COALESCE(u.status, 'active') AS creator_status,
             COALESCE(a.views_count, 0) AS views_count,
             COALESCE(a.unlock_success_count, 0) AS unlock_success_count,
             COALESCE(a.unlock_failed_count, 0) AS unlock_failed_count
      FROM websites w
      LEFT JOIN users u ON u.id = w.user_id
      LEFT JOIN website_analytics a ON a.website_id = w.id
      ORDER BY w.created_at DESC
    `;

    if (this.mode === "postgres") {
      const res = await this.pgPool.query(sql);
      return res.rows.map((r) => ({ ...r, password_protected: true }));
    }
    return this.sqlite
      .prepare(sql)
      .all()
      .map((r) => ({ ...r, password_protected: true }));
  }

  async adminUpdateWebsiteStatus(id, status) {
    const now = new Date().toISOString();
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("websites").update({ status, updated_at: now }).eq("id", id).select().maybeSingle();
      return data || null;
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("UPDATE websites SET status = $1, updated_at = $2 WHERE id = $3 RETURNING *", [status, now, id]);
      return res.rows[0] || null;
    }
    const info = this.sqlite.prepare("UPDATE websites SET status = ?, updated_at = ? WHERE id = ?").run(status, now, id);
    return info.changes ? this.getWebsiteById(id) : null;
  }

  async adminDeleteWebsite(id) {
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("websites").delete().eq("id", id).select().maybeSingle();
      return Boolean(data);
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("DELETE FROM websites WHERE id = $1", [id]);
      return res.rowCount > 0;
    }
    const ok = this.sqlite.prepare("DELETE FROM websites WHERE id = ?").run(id).changes > 0;
    if (ok) {
      this.sqlite.prepare("DELETE FROM website_media WHERE website_id = ?").run(id);
      this.sqlite.prepare("DELETE FROM website_analytics WHERE website_id = ?").run(id);
      this.sqlite.prepare("DELETE FROM website_access WHERE website_id = ?").run(id);
    }
    return ok;
  }

  /* -----------------------------------------------------------------
     SECURITY EVENTS & ADMIN AUDIT LOGS (90-day retention)
     ----------------------------------------------------------------- */
  async logSecurityEvent({ event_type, website_id = null, user_id = null, status = "success", detail = "" }) {
    const id = crypto.randomUUID();
    const created_at = new Date().toISOString();
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();

    if (this.mode === "supabase") {
      await this.supabase.from("security_events").insert({ id, event_type, website_id, user_id, status, detail, created_at });
      await this.supabase.from("security_events").delete().lt("created_at", cutoff);
      return;
    }
    if (this.mode === "postgres") {
      await this.pgPool.query(
        "INSERT INTO security_events (id, event_type, website_id, user_id, status, detail, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [id, event_type, website_id, user_id, status, detail, created_at]
      );
      await this.pgPool.query("DELETE FROM security_events WHERE created_at < $1", [cutoff]);
      return;
    }
    this.sqlite
      .prepare("INSERT INTO security_events (id, event_type, website_id, user_id, status, detail, created_at) VALUES (?,?,?,?,?,?,?)")
      .run(id, event_type, website_id, user_id, status, detail, created_at);
    this.sqlite.prepare("DELETE FROM security_events WHERE created_at < ?").run(cutoff);
  }

  async listSecurityEvents(limit = 150) {
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("security_events").select("*").order("created_at", { ascending: false }).limit(limit);
      return data || [];
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT * FROM security_events ORDER BY created_at DESC LIMIT $1", [limit]);
      return res.rows;
    }
    return this.sqlite.prepare("SELECT * FROM security_events ORDER BY created_at DESC LIMIT ?").all(limit);
  }

  async logAdminAudit({ admin_id = null, action, target_type = "", target_id = "", status = "success" }) {
    const id = crypto.randomUUID();
    const created_at = new Date().toISOString();
    const cutoff = new Date(Date.now() - 90 * 24 * 60 * 60 * 1000).toISOString();

    if (this.mode === "supabase") {
      await this.supabase.from("admin_audit_logs").insert({ id, admin_id, action, target_type, target_id, status, created_at });
      await this.supabase.from("admin_audit_logs").delete().lt("created_at", cutoff);
      return;
    }
    if (this.mode === "postgres") {
      await this.pgPool.query(
        "INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, status, created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)",
        [id, admin_id, action, target_type, target_id, status, created_at]
      );
      await this.pgPool.query("DELETE FROM admin_audit_logs WHERE created_at < $1", [cutoff]);
      return;
    }
    this.sqlite
      .prepare("INSERT INTO admin_audit_logs (id, admin_id, action, target_type, target_id, status, created_at) VALUES (?,?,?,?,?,?,?)")
      .run(id, admin_id, action, target_type, target_id, status, created_at);
    this.sqlite.prepare("DELETE FROM admin_audit_logs WHERE created_at < ?").run(cutoff);
  }

  async listAdminAuditLogs(limit = 150) {
    if (this.mode === "supabase") {
      const { data } = await this.supabase.from("admin_audit_logs").select("*").order("created_at", { ascending: false }).limit(limit);
      return data || [];
    }
    if (this.mode === "postgres") {
      const res = await this.pgPool.query("SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT $1", [limit]);
      return res.rows;
    }
    return this.sqlite.prepare("SELECT * FROM admin_audit_logs ORDER BY created_at DESC LIMIT ?").all(limit);
  }
}

module.exports = new DatabaseAdapter();
