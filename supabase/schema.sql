-- =====================================================================
-- DYRONIX — SUPABASE POSTGRESQL SCHEMA
-- Tables: users, websites, website_media, website_access,
--         admin_users, website_analytics, security_events, admin_audit_logs
-- =====================================================================

-- 1. Users (Creators)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  creator_token TEXT UNIQUE NOT NULL,
  name TEXT DEFAULT '',
  email TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Admin Users
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Personalized Websites
CREATE TABLE IF NOT EXISTS websites (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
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
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'disabled')),
  config_json TEXT NOT NULL,
  form_data_json TEXT NOT NULL,
  media_json TEXT NOT NULL,
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_websites_user_id ON websites (user_id);
CREATE INDEX IF NOT EXISTS idx_websites_occasion ON websites (occasion);
CREATE INDEX IF NOT EXISTS idx_websites_created_at ON websites (created_at DESC);

-- 4. Website Media Metadata (Private Storage References)
CREATE TABLE IF NOT EXISTS website_media (
  id TEXT PRIMARY KEY,
  website_id TEXT NOT NULL REFERENCES websites(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  file_name TEXT NOT NULL,
  original_name TEXT DEFAULT '',
  mime_type TEXT DEFAULT '',
  size_bytes INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_website_media_website_id ON website_media (website_id);

-- 5. Website Access Sessions & Lockout Tracking
CREATE TABLE IF NOT EXISTS website_access (
  session_id TEXT PRIMARY KEY,
  session_type TEXT NOT NULL CHECK (session_type IN ('recipient', 'admin')),
  website_id TEXT REFERENCES websites(id) ON DELETE CASCADE,
  admin_id TEXT REFERENCES admin_users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_website_access_expires ON website_access (expires_at);

-- 6. Website Analytics
CREATE TABLE IF NOT EXISTS website_analytics (
  website_id TEXT PRIMARY KEY REFERENCES websites(id) ON DELETE CASCADE,
  views_count INTEGER NOT NULL DEFAULT 0,
  unlock_success_count INTEGER NOT NULL DEFAULT 0,
  unlock_failed_count INTEGER NOT NULL DEFAULT 0,
  last_viewed_at TIMESTAMPTZ
);

-- 7. Security Events (Privacy-conscious; never stores passwords or private content)
CREATE TABLE IF NOT EXISTS security_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  website_id TEXT,
  user_id TEXT,
  status TEXT NOT NULL DEFAULT 'success',
  detail TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_security_events_created_at ON security_events (created_at DESC);

-- 8. Admin Audit Logs
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id TEXT PRIMARY KEY,
  admin_id TEXT REFERENCES admin_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT DEFAULT '',
  target_id TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'success',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at ON admin_audit_logs (created_at DESC);

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE websites ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_access ENABLE ROW LEVEL SECURITY;
ALTER TABLE website_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_audit_logs ENABLE ROW LEVEL SECURITY;
