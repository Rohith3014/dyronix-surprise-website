const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const UPLOADS_DIR = path.join(__dirname, "..", "data", "uploads");

/**
 * Private persistent media storage adapter supporting:
 * 1. Supabase Storage (private bucket, served via authenticated /api/media/:siteId/:fileName)
 * 2. Local persistent disk storage (data/uploads/<siteId>/<filename>, served via /api/media/:siteId/:fileName)
 */
class StorageAdapter {
  constructor() {
    this.mode = "local";
    this.supabase = null;
    this.bucket = process.env.SUPABASE_STORAGE_BUCKET || "love-media";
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
      console.log(`[Storage] Using private Supabase Storage bucket "${this.bucket}"`);
      return;
    }

    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    this.mode = "local";
    console.log("[Storage] Using private local disk storage at data/uploads");
  }

  sanitizeExt(originalName, mimetype) {
    const ext = path.extname(originalName || "").toLowerCase().replace(/[^a-z0-9.]/g, "");
    if (ext && ext.length <= 10) return ext;
    if (mimetype?.startsWith("image/")) return ".jpg";
    if (mimetype?.startsWith("video/")) return ".mp4";
    if (mimetype?.startsWith("audio/")) return ".mp3";
    return ".bin";
  }

  async saveFile(siteId, category, file) {
    const ext = this.sanitizeExt(file.originalname, file.mimetype);
    const uniqueName = `${category}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${ext}`;
    const relKey = `${siteId}/${uniqueName}`;

    if (this.mode === "supabase") {
      const { error } = await this.supabase.storage
        .from(this.bucket)
        .upload(relKey, file.buffer, {
          contentType: file.mimetype || "application/octet-stream",
          upsert: true,
        });
      if (error) throw new Error(`Supabase upload failed: ${error.message}`);
    } else {
      const siteDir = path.join(UPLOADS_DIR, siteId);
      fs.mkdirSync(siteDir, { recursive: true });
      fs.writeFileSync(path.join(siteDir, uniqueName), file.buffer);
    }

    return {
      key: relKey,
      fileName: uniqueName,
      url: `/api/media/${siteId}/${uniqueName}`,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    };
  }

  async getFileBuffer(siteId, fileName) {
    const safeSite = path.basename(siteId);
    const safeName = path.basename(fileName);
    const relKey = `${safeSite}/${safeName}`;

    if (this.mode === "supabase") {
      const { data, error } = await this.supabase.storage.from(this.bucket).download(relKey);
      if (error || !data) return null;
      const arr = await data.arrayBuffer();
      return Buffer.from(arr);
    }

    const fullPath = path.join(UPLOADS_DIR, safeSite, safeName);
    if (!fs.existsSync(fullPath)) return null;
    return fs.readFileSync(fullPath);
  }

  async deleteSiteMedia(siteId, mediaKeys = []) {
    if (this.mode === "supabase") {
      if (mediaKeys.length > 0) {
        await this.supabase.storage.from(this.bucket).remove(mediaKeys);
      }
      return;
    }

    const siteDir = path.join(UPLOADS_DIR, path.basename(siteId));
    if (fs.existsSync(siteDir)) {
      fs.rmSync(siteDir, { recursive: true, force: true });
    }
  }
}

module.exports = new StorageAdapter();
