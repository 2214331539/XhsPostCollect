"""SQLite 连接管理与建表。表结构与《设计文档.md》第六节一致，
与旧版 Next.js 数据层完全兼容（同一个 data/postcollect.db 可直接沿用）。"""

import hashlib
import secrets
import sqlite3
import threading
from datetime import datetime, timezone

from .config import ADMIN_EMAIL, ADMIN_NICKNAME, ADMIN_PASSWORD, DB_FILE, UPLOAD_DIR

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  nickname TEXT NOT NULL,
  xhs_nickname TEXT,
  xhs_homepage_url TEXT,
  fans_count INTEGER,
  content_category TEXT,
  contact_wechat TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS campaigns (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  product_name TEXT NOT NULL,
  brief TEXT NOT NULL DEFAULT '',
  content_requirements TEXT NOT NULL DEFAULT '',
  material_requirements TEXT NOT NULL DEFAULT '',
  forbidden_words TEXT NOT NULL DEFAULT '[]',
  competitor_words TEXT NOT NULL DEFAULT '[]',
  required_keywords TEXT NOT NULL DEFAULT '[]',
  required_hashtags TEXT NOT NULL DEFAULT '[]',
  min_images INTEGER NOT NULL DEFAULT 3,
  max_images INTEGER NOT NULL DEFAULT 6,
  reference_notes TEXT NOT NULL DEFAULT '',
  start_time TEXT NOT NULL,
  deadline TEXT NOT NULL,
  status TEXT NOT NULL,
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS campaign_creators (
  campaign_id TEXT NOT NULL,
  creator_id TEXT NOT NULL,
  joined_at TEXT NOT NULL,
  PRIMARY KEY (campaign_id, creator_id)
);
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  campaign_id TEXT NOT NULL,
  creator_id TEXT NOT NULL,
  status TEXT NOT NULL,
  review_count INTEGER NOT NULL DEFAULT 0,
  current_version_id TEXT NOT NULL,
  approved_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS post_versions (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  version_no INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  hashtags TEXT NOT NULL DEFAULT '[]',
  submit_note TEXT,
  submitted_at TEXT,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS assets (
  id TEXT PRIMARY KEY,
  post_version_id TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  url TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS review_records (
  id TEXT PRIMARY KEY,
  post_id TEXT NOT NULL,
  post_version_id TEXT NOT NULL,
  version_no INTEGER NOT NULL,
  reviewer_id TEXT NOT NULL,
  decision TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS review_issues (
  id TEXT PRIMARY KEY,
  review_record_id TEXT NOT NULL,
  issue_type TEXT NOT NULL,
  severity TEXT NOT NULL,
  target_type TEXT NOT NULL,
  problem TEXT NOT NULL,
  suggestion TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS publish_records (
  post_id TEXT PRIMARY KEY,
  xhs_note_url TEXT NOT NULL,
  screenshot_url TEXT,
  published_at TEXT NOT NULL,
  note TEXT,
  confirmed_by TEXT,
  confirmed_at TEXT
);
CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  operator_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  detail TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS files (
  id TEXT PRIMARY KEY,
  file_name TEXT NOT NULL,
  mime_type TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  owner_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_posts_campaign ON posts (campaign_id, creator_id);
CREATE INDEX IF NOT EXISTS idx_versions_post ON post_versions (post_id, version_no);
CREATE INDEX IF NOT EXISTS idx_assets_version ON assets (post_version_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_reviews_post ON review_records (post_id, created_at);
"""

_local = threading.local()


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat().replace("+00:00", "Z")


def new_id(prefix: str) -> str:
    return f"{prefix}_{secrets.token_hex(6)}"


def hash_password(pw: str) -> str:
    # 与旧数据层保持一致以兼容既有账号；升级到 bcrypt 见 DOC.md 第一阶段
    return hashlib.sha256(f"postcollect:{pw}".encode()).hexdigest()


def db() -> sqlite3.Connection:
    """线程级连接（FastAPI 同步路由跑在线程池中）。"""
    conn = getattr(_local, "conn", None)
    if conn is None:
        conn = sqlite3.connect(str(DB_FILE), timeout=10)
        conn.row_factory = sqlite3.Row
        conn.execute("PRAGMA journal_mode = WAL")
        conn.execute("PRAGMA foreign_keys = ON")
        conn.isolation_level = None  # 自动提交，事务处显式 BEGIN
        _local.conn = conn
    return conn


def init_db() -> None:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    conn = db()
    conn.executescript(SCHEMA)

    row = conn.execute("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").fetchone()
    if row["n"] == 0:
        conn.execute(
            "INSERT INTO users (id, email, password_hash, role, nickname, created_at) "
            "VALUES (?, ?, ?, 'admin', ?, ?)",
            (new_id("u"), ADMIN_EMAIL.lower(), hash_password(ADMIN_PASSWORD), ADMIN_NICKNAME, now_iso()),
        )
        print(f"[postcollect] 已创建初始管理员：{ADMIN_EMAIL}（密码见 ADMIN_PASSWORD 环境变量，默认 admin123）")
