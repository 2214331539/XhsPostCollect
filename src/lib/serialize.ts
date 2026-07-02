/** 后端接口返回的 DTO 类型定义（数据组装在 FastAPI 侧完成，见 backend/app/serialize.py） */

import type { Campaign, PostStatus, PostVersion, PublishRecord, ReviewRecord } from "./types";

export interface SafeUser {
  id: string;
  email: string;
  role: string;
  nickname: string;
  xhsNickname?: string | null;
  xhsHomepageUrl?: string | null;
  fansCount?: number | null;
  contentCategory?: string | null;
  contactWechat?: string | null;
  createdAt: string;
}

export interface PostSummaryDto {
  id: string;
  status: PostStatus;
  reviewCount: number;
  versionCount: number;
  versionNo: number;
  title: string;
  coverUrl: string | null;
  creatorId: string;
  creatorNickname: string;
  creatorXhsNickname: string;
  campaignId: string;
  campaignName: string;
  campaignDeadline: string | null;
  submittedAt: string | null;
  updatedAt: string;
  createdAt: string;
}

export interface PostDetailDto extends PostSummaryDto {
  versions: PostVersion[];
  currentVersionId: string;
  reviews: (ReviewRecord & { reviewerNickname: string })[];
  publishRecord: PublishRecord | null;
  approvedAt: string | null;
  creator: SafeUser | null;
  campaign: Campaign | null;
}
