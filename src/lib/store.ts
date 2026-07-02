import Database from "better-sqlite3";
import crypto from "crypto";
import fs from "fs";
import path from "path";
import type {
  Asset,
  AuditLog,
  Campaign,
  Post,
  PostStatus,
  PostVersion,
  PublishRecord,
  ReviewIssue,
  ReviewRecord,
  User,
} from "./types";

/* ---------------- 基础 ---------------- */

export function hashPassword(pw: string) {
  return crypto.createHash("sha256").update(`postcollect:${pw}`).digest("hex");
}

export function newId(prefix: string) {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

const DATA_DIR = path.join(process.cwd(), "data");
const UPLOAD_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "postcollect.db");

const SCHEMA = `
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
`;

function open(): Database.Database {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const db = new Database(DB_FILE);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);

  // 首次启动引导管理员账号（可用环境变量覆盖）
  const adminCount = db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin'").get() as { n: number };
  if (adminCount.n === 0) {
    const email = process.env.ADMIN_EMAIL || "admin@demo.com";
    const password = process.env.ADMIN_PASSWORD || "admin123";
    const nickname = process.env.ADMIN_NICKNAME || "管理员";
    db.prepare(
      "INSERT INTO users (id, email, password_hash, role, nickname, created_at) VALUES (?, ?, ?, 'admin', ?, ?)"
    ).run(newId("u"), email.toLowerCase(), hashPassword(password), nickname, new Date().toISOString());
    console.log(`[postcollect] 已创建初始管理员：${email}（密码见 ADMIN_PASSWORD 环境变量，默认 admin123）`);
  }
  return db;
}

const g = globalThis as unknown as { __postcollectSqlite?: Database.Database };

function db(): Database.Database {
  if (!g.__postcollectSqlite) g.__postcollectSqlite = open();
  return g.__postcollectSqlite;
}

/* ---------------- 行映射 ---------------- */

/* eslint-disable @typescript-eslint/no-explicit-any */

function rowToUser(r: any): User {
  return {
    id: r.id,
    email: r.email,
    passwordHash: r.password_hash,
    role: r.role,
    nickname: r.nickname,
    xhsNickname: r.xhs_nickname ?? undefined,
    xhsHomepageUrl: r.xhs_homepage_url ?? undefined,
    fansCount: r.fans_count ?? undefined,
    contentCategory: r.content_category ?? undefined,
    contactWechat: r.contact_wechat ?? undefined,
    createdAt: r.created_at,
  };
}

function rowToCampaign(r: any): Campaign {
  return {
    id: r.id,
    name: r.name,
    productName: r.product_name,
    brief: r.brief,
    contentRequirements: r.content_requirements,
    materialRequirements: r.material_requirements,
    forbiddenWords: JSON.parse(r.forbidden_words),
    competitorWords: JSON.parse(r.competitor_words),
    requiredKeywords: JSON.parse(r.required_keywords),
    requiredHashtags: JSON.parse(r.required_hashtags),
    minImages: r.min_images,
    maxImages: r.max_images,
    referenceNotes: r.reference_notes,
    startTime: r.start_time,
    deadline: r.deadline,
    status: r.status,
    createdBy: r.created_by,
    createdAt: r.created_at,
  };
}

function rowToAsset(r: any): Asset {
  return {
    id: r.id,
    fileType: r.file_type,
    fileName: r.file_name,
    mimeType: r.mime_type,
    fileSize: r.file_size,
    url: r.url,
    sortOrder: r.sort_order,
  };
}

function rowToVersion(r: any, assets: Asset[]): PostVersion {
  return {
    id: r.id,
    postId: r.post_id,
    versionNo: r.version_no,
    title: r.title,
    content: r.content,
    hashtags: JSON.parse(r.hashtags),
    assets,
    submitNote: r.submit_note ?? undefined,
    submittedAt: r.submitted_at ?? undefined,
    createdAt: r.created_at,
  };
}

/* ---------------- 用户 ---------------- */

export function findUserByEmail(email: string): User | null {
  const r = db().prepare("SELECT * FROM users WHERE email = ?").get(email.toLowerCase().trim());
  return r ? rowToUser(r) : null;
}

export function findUserById(id: string): User | null {
  const r = db().prepare("SELECT * FROM users WHERE id = ?").get(id);
  return r ? rowToUser(r) : null;
}

export function createUser(u: User) {
  db()
    .prepare(
      `INSERT INTO users (id, email, password_hash, role, nickname, xhs_nickname, xhs_homepage_url, fans_count, content_category, contact_wechat, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      u.id,
      u.email,
      u.passwordHash,
      u.role,
      u.nickname,
      u.xhsNickname ?? null,
      u.xhsHomepageUrl ?? null,
      u.fansCount ?? null,
      u.contentCategory ?? null,
      u.contactWechat ?? null,
      u.createdAt
    );
}

export function listCreators(): User[] {
  return db()
    .prepare("SELECT * FROM users WHERE role = 'creator' ORDER BY created_at DESC")
    .all()
    .map(rowToUser);
}

/* ---------------- 任务 ---------------- */

export function createCampaign(c: Campaign) {
  db()
    .prepare(
      `INSERT INTO campaigns (id, name, product_name, brief, content_requirements, material_requirements,
        forbidden_words, competitor_words, required_keywords, required_hashtags,
        min_images, max_images, reference_notes, start_time, deadline, status, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      c.id,
      c.name,
      c.productName,
      c.brief,
      c.contentRequirements,
      c.materialRequirements,
      JSON.stringify(c.forbiddenWords),
      JSON.stringify(c.competitorWords),
      JSON.stringify(c.requiredKeywords),
      JSON.stringify(c.requiredHashtags),
      c.minImages,
      c.maxImages,
      c.referenceNotes,
      c.startTime,
      c.deadline,
      c.status,
      c.createdBy,
      c.createdAt
    );
}

export function getCampaign(id: string): Campaign | null {
  const r = db().prepare("SELECT * FROM campaigns WHERE id = ?").get(id);
  return r ? rowToCampaign(r) : null;
}

export function listCampaigns(): Campaign[] {
  return db().prepare("SELECT * FROM campaigns ORDER BY created_at DESC").all().map(rowToCampaign);
}

export function listCampaignsForCreator(creatorId: string): Campaign[] {
  return db()
    .prepare(
      `SELECT c.* FROM campaigns c
       JOIN campaign_creators cc ON cc.campaign_id = c.id
       WHERE cc.creator_id = ?
       ORDER BY CASE c.status WHEN 'active' THEN 0 ELSE 1 END, c.created_at DESC`
    )
    .all(creatorId)
    .map(rowToCampaign);
}

export function isCreatorInCampaign(campaignId: string, creatorId: string): boolean {
  return !!db()
    .prepare("SELECT 1 FROM campaign_creators WHERE campaign_id = ? AND creator_id = ?")
    .get(campaignId, creatorId);
}

export function addCreatorsToCampaign(campaignId: string, creatorIds: string[]): number {
  const stmt = db().prepare(
    "INSERT OR IGNORE INTO campaign_creators (campaign_id, creator_id, joined_at) VALUES (?, ?, ?)"
  );
  let added = 0;
  const now = new Date().toISOString();
  for (const creatorId of creatorIds) {
    const user = findUserById(creatorId);
    if (user?.role !== "creator") continue;
    added += stmt.run(campaignId, creatorId, now).changes;
  }
  return added;
}

export function listParticipants(campaignId: string): { creatorId: string; joinedAt: string }[] {
  return db()
    .prepare("SELECT creator_id, joined_at FROM campaign_creators WHERE campaign_id = ? ORDER BY joined_at")
    .all(campaignId)
    .map((r: any) => ({ creatorId: r.creator_id, joinedAt: r.joined_at }));
}

export function countCampaignsForCreator(creatorId: string): number {
  const r = db()
    .prepare("SELECT COUNT(*) AS n FROM campaign_creators WHERE creator_id = ?")
    .get(creatorId) as { n: number };
  return r.n;
}

/* ---------------- 投稿（聚合读写） ---------------- */

function loadVersions(postId: string): PostVersion[] {
  const rows = db()
    .prepare("SELECT * FROM post_versions WHERE post_id = ? ORDER BY version_no")
    .all(postId);
  return rows.map((r: any) => {
    const assets = db()
      .prepare("SELECT * FROM assets WHERE post_version_id = ? ORDER BY sort_order")
      .all(r.id)
      .map(rowToAsset);
    return rowToVersion(r, assets);
  });
}

function loadReviews(postId: string): ReviewRecord[] {
  const rows = db()
    .prepare("SELECT * FROM review_records WHERE post_id = ? ORDER BY created_at")
    .all(postId);
  return rows.map((r: any) => {
    const issues = db()
      .prepare("SELECT * FROM review_issues WHERE review_record_id = ?")
      .all(r.id)
      .map((i: any): ReviewIssue => ({
        id: i.id,
        issueType: i.issue_type,
        severity: i.severity,
        targetType: i.target_type,
        problem: i.problem,
        suggestion: i.suggestion,
      }));
    return {
      id: r.id,
      postId: r.post_id,
      postVersionId: r.post_version_id,
      versionNo: r.version_no,
      reviewerId: r.reviewer_id,
      decision: r.decision,
      summary: r.summary,
      issues,
      createdAt: r.created_at,
    };
  });
}

function loadPublishRecord(postId: string): PublishRecord | undefined {
  const r = db().prepare("SELECT * FROM publish_records WHERE post_id = ?").get(postId) as any;
  if (!r) return undefined;
  return {
    xhsNoteUrl: r.xhs_note_url,
    screenshotUrl: r.screenshot_url ?? undefined,
    publishedAt: r.published_at,
    note: r.note ?? undefined,
    confirmedBy: r.confirmed_by ?? undefined,
    confirmedAt: r.confirmed_at ?? undefined,
  };
}

export function getPost(id: string): Post | null {
  const r = db().prepare("SELECT * FROM posts WHERE id = ?").get(id) as any;
  if (!r) return null;
  return {
    id: r.id,
    campaignId: r.campaign_id,
    creatorId: r.creator_id,
    status: r.status,
    reviewCount: r.review_count,
    currentVersionId: r.current_version_id,
    versions: loadVersions(r.id),
    reviews: loadReviews(r.id),
    publishRecord: loadPublishRecord(r.id),
    approvedAt: r.approved_at ?? undefined,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function findPostByCampaignAndCreator(campaignId: string, creatorId: string): Post | null {
  const r = db()
    .prepare("SELECT id FROM posts WHERE campaign_id = ? AND creator_id = ?")
    .get(campaignId, creatorId) as any;
  return r ? getPost(r.id) : null;
}

export function listPosts(filter?: { status?: PostStatus; campaignId?: string; creatorId?: string }): Post[] {
  const where: string[] = [];
  const params: string[] = [];
  if (filter?.status) {
    where.push("status = ?");
    params.push(filter.status);
  }
  if (filter?.campaignId) {
    where.push("campaign_id = ?");
    params.push(filter.campaignId);
  }
  if (filter?.creatorId) {
    where.push("creator_id = ?");
    params.push(filter.creatorId);
  }
  const sql = `SELECT id FROM posts ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY updated_at DESC`;
  return db()
    .prepare(sql)
    .all(...params)
    .map((r: any) => getPost(r.id))
    .filter((p): p is Post => p !== null);
}

function insertAssets(versionId: string, assets: Asset[]) {
  const stmt = db().prepare(
    "INSERT INTO assets (id, post_version_id, file_type, file_name, mime_type, file_size, url, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
  );
  assets.forEach((a, i) =>
    stmt.run(a.id, versionId, a.fileType, a.fileName, a.mimeType, a.fileSize, a.url, i)
  );
}

export function insertVersion(v: PostVersion) {
  db()
    .prepare(
      "INSERT INTO post_versions (id, post_id, version_no, title, content, hashtags, submit_note, submitted_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    )
    .run(
      v.id,
      v.postId,
      v.versionNo,
      v.title,
      v.content,
      JSON.stringify(v.hashtags),
      v.submitNote ?? null,
      v.submittedAt ?? null,
      v.createdAt
    );
  insertAssets(v.id, v.assets);
}

export function createPostWithVersion(post: Post) {
  const tx = db().transaction(() => {
    db()
      .prepare(
        "INSERT INTO posts (id, campaign_id, creator_id, status, review_count, current_version_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .run(post.id, post.campaignId, post.creatorId, post.status, post.reviewCount, post.currentVersionId, post.createdAt, post.updatedAt);
    post.versions.forEach(insertVersion);
  });
  tx();
}

/** 覆盖未提交版本的内容（已提交版本不可变） */
export function updateVersionContent(v: PostVersion) {
  const tx = db().transaction(() => {
    db()
      .prepare("UPDATE post_versions SET title = ?, content = ?, hashtags = ?, submit_note = ? WHERE id = ?")
      .run(v.title, v.content, JSON.stringify(v.hashtags), v.submitNote ?? null, v.id);
    db().prepare("DELETE FROM assets WHERE post_version_id = ?").run(v.id);
    insertAssets(v.id, v.assets);
  });
  tx();
}

export function updatePost(
  postId: string,
  fields: Partial<{
    status: PostStatus;
    currentVersionId: string;
    reviewCount: number;
    approvedAt: string | null;
    updatedAt: string;
  }>
) {
  const sets: string[] = [];
  const params: unknown[] = [];
  if (fields.status !== undefined) {
    sets.push("status = ?");
    params.push(fields.status);
  }
  if (fields.currentVersionId !== undefined) {
    sets.push("current_version_id = ?");
    params.push(fields.currentVersionId);
  }
  if (fields.reviewCount !== undefined) {
    sets.push("review_count = ?");
    params.push(fields.reviewCount);
  }
  if (fields.approvedAt !== undefined) {
    sets.push("approved_at = ?");
    params.push(fields.approvedAt);
  }
  if (fields.updatedAt !== undefined) {
    sets.push("updated_at = ?");
    params.push(fields.updatedAt);
  }
  if (sets.length === 0) return;
  params.push(postId);
  db().prepare(`UPDATE posts SET ${sets.join(", ")} WHERE id = ?`).run(...params);
}

export function markVersionSubmitted(versionId: string, at: string) {
  db().prepare("UPDATE post_versions SET submitted_at = ? WHERE id = ?").run(at, versionId);
}

export function addReview(record: ReviewRecord) {
  const tx = db().transaction(() => {
    db()
      .prepare(
        "INSERT INTO review_records (id, post_id, post_version_id, version_no, reviewer_id, decision, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
      )
      .run(record.id, record.postId, record.postVersionId, record.versionNo, record.reviewerId, record.decision, record.summary, record.createdAt);
    const stmt = db().prepare(
      "INSERT INTO review_issues (id, review_record_id, issue_type, severity, target_type, problem, suggestion) VALUES (?, ?, ?, ?, ?, ?, ?)"
    );
    record.issues.forEach((i) =>
      stmt.run(i.id, record.id, i.issueType, i.severity, i.targetType, i.problem, i.suggestion)
    );
  });
  tx();
}

export function upsertPublishRecord(postId: string, r: PublishRecord) {
  db()
    .prepare(
      `INSERT INTO publish_records (post_id, xhs_note_url, screenshot_url, published_at, note, confirmed_by, confirmed_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (post_id) DO UPDATE SET
         xhs_note_url = excluded.xhs_note_url,
         screenshot_url = excluded.screenshot_url,
         published_at = excluded.published_at,
         note = excluded.note,
         confirmed_by = excluded.confirmed_by,
         confirmed_at = excluded.confirmed_at`
    )
    .run(postId, r.xhsNoteUrl, r.screenshotUrl ?? null, r.publishedAt, r.note ?? null, r.confirmedBy ?? null, r.confirmedAt ?? null);
}

/* ---------------- 操作日志 ---------------- */

export function addLog(operatorId: string, action: string, targetType: string, targetId: string, detail: string) {
  db()
    .prepare(
      "INSERT INTO audit_logs (id, operator_id, action, target_type, target_id, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)"
    )
    .run(newId("log"), operatorId, action, targetType, targetId, detail, new Date().toISOString());
}

export function listRecentLogs(limit: number): AuditLog[] {
  return db()
    .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?")
    .all(limit)
    .map((r: any) => ({
      id: r.id,
      operatorId: r.operator_id,
      action: r.action,
      targetType: r.target_type,
      targetId: r.target_id,
      detail: r.detail,
      createdAt: r.created_at,
    }));
}

/* ---------------- 文件（磁盘存储） ---------------- */

export interface StoredFile {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  data: Buffer;
}

export function saveFile(file: { id: string; fileName: string; mimeType: string; ownerId: string; data: Buffer }) {
  fs.writeFileSync(path.join(UPLOAD_DIR, file.id), file.data);
  db()
    .prepare("INSERT INTO files (id, file_name, mime_type, file_size, owner_id, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .run(file.id, file.fileName, file.mimeType, file.data.length, file.ownerId, new Date().toISOString());
}

export function getFile(id: string): StoredFile | null {
  // id 由服务端生成，仍做一次白名单校验，防止路径穿越
  if (!/^file_[a-f0-9]+$/.test(id)) return null;
  const r = db().prepare("SELECT * FROM files WHERE id = ?").get(id) as any;
  if (!r) return null;
  const filePath = path.join(UPLOAD_DIR, id);
  if (!fs.existsSync(filePath)) return null;
  return {
    id: r.id,
    fileName: r.file_name,
    mimeType: r.mime_type,
    fileSize: r.file_size,
    data: fs.readFileSync(filePath),
  };
}
