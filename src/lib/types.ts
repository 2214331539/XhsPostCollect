export type Role = "creator" | "admin";

export type PostStatus =
  | "DRAFT" // 草稿
  | "SUBMITTED" // 已提交，待审核
  | "REJECTED" // 已打回，待修改
  | "APPROVED" // 审核通过，待发布
  | "PUBLISHED_SUBMITTED" // 博主已提交发布证明
  | "PUBLISHED_CONFIRMED"; // 管理员已确认，已归档

export interface User {
  id: string;
  email: string;
  passwordHash: string;
  role: Role;
  nickname: string;
  xhsNickname?: string;
  xhsHomepageUrl?: string;
  fansCount?: number;
  contentCategory?: string;
  contactWechat?: string;
  createdAt: string;
}

export interface Campaign {
  id: string;
  name: string;
  productName: string;
  brief: string; // 产品介绍：卖点、适用人群、核心话术
  contentRequirements: string; // 内容要求
  materialRequirements: string; // 素材要求
  forbiddenWords: string[];
  competitorWords: string[];
  requiredKeywords: string[];
  requiredHashtags: string[];
  minImages: number;
  maxImages: number;
  referenceNotes: string; // 参考案例
  startTime: string;
  deadline: string;
  status: "active" | "ended";
  createdBy: string;
  createdAt: string;
}

export interface CampaignCreator {
  campaignId: string;
  creatorId: string;
  joinedAt: string;
}

export interface Asset {
  id: string;
  fileType: "image" | "video";
  fileName: string;
  mimeType: string;
  fileSize: number;
  url: string;
  sortOrder: number;
}

export interface PostVersion {
  id: string;
  postId: string;
  versionNo: number;
  title: string;
  content: string;
  hashtags: string[];
  assets: Asset[];
  submitNote?: string;
  submittedAt?: string;
  createdAt: string;
}

export type IssueType =
  | "标题问题"
  | "正文问题"
  | "图片问题"
  | "视频问题"
  | "产品卖点问题"
  | "合规问题"
  | "风格问题"
  | "其他问题";

export type IssueSeverity = "一般修改" | "必须修改" | "严重违规";

export interface ReviewIssue {
  id: string;
  issueType: IssueType;
  severity: IssueSeverity;
  targetType: "title" | "content" | "image" | "video" | "general";
  problem: string;
  suggestion: string;
}

export interface ReviewRecord {
  id: string;
  postId: string;
  postVersionId: string;
  versionNo: number;
  reviewerId: string;
  decision: "approve" | "reject";
  summary: string;
  issues: ReviewIssue[];
  createdAt: string;
}

export interface PublishRecord {
  xhsNoteUrl: string;
  screenshotAssetId?: string;
  screenshotUrl?: string;
  publishedAt: string;
  note?: string;
  confirmedBy?: string;
  confirmedAt?: string;
}

export interface Post {
  id: string;
  campaignId: string;
  creatorId: string;
  status: PostStatus;
  reviewCount: number;
  currentVersionId: string;
  versions: PostVersion[];
  reviews: ReviewRecord[];
  publishRecord?: PublishRecord;
  approvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  operatorId: string;
  action: string;
  targetType: string;
  targetId: string;
  detail: string;
  createdAt: string;
}

export interface SessionPayload {
  userId: string;
  role: Role;
  nickname: string;
  exp: number;
}
