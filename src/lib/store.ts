import crypto from "crypto";
import type {
  AuditLog,
  Campaign,
  CampaignCreator,
  Post,
  User,
} from "./types";

export function hashPassword(pw: string) {
  return crypto.createHash("sha256").update(`postcollect:${pw}`).digest("hex");
}

export function newId(prefix: string) {
  return `${prefix}_${crypto.randomBytes(6).toString("hex")}`;
}

export interface UploadedFile {
  id: string;
  fileName: string;
  mimeType: string;
  data: Buffer;
}

export interface DB {
  users: User[];
  campaigns: Campaign[];
  campaignCreators: CampaignCreator[];
  posts: Post[];
  auditLogs: AuditLog[];
  files: Map<string, UploadedFile>;
}

function img(seed: string, label: string, sort: number) {
  return {
    id: newId("asset"),
    fileType: "image" as const,
    fileName: `${seed}.jpg`,
    mimeType: "image/jpeg",
    fileSize: 512_000,
    url: `/api/placeholder/${seed}?label=${encodeURIComponent(label)}`,
    sortOrder: sort,
  };
}

function daysAgo(n: number, hour = 10) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, Math.floor((n * 37) % 60), 0, 0);
  return d.toISOString();
}

function daysAhead(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(23, 59, 0, 0);
  return d.toISOString();
}

function seed(): DB {
  const admin: User = {
    id: "u_admin",
    email: "admin@demo.com",
    passwordHash: hashPassword("admin123"),
    role: "admin",
    nickname: "陈运营",
    createdAt: daysAgo(60),
  };

  const creators: User[] = [
    {
      id: "u_lin",
      email: "lin@demo.com",
      passwordHash: hashPassword("demo123"),
      role: "creator",
      nickname: "林小满",
      xhsNickname: "小满的日常",
      xhsHomepageUrl: "https://www.xiaohongshu.com/user/profile/xiaoman",
      fansCount: 4200,
      contentCategory: "护肤 / 生活方式",
      contactWechat: "linxiaoman_",
      createdAt: daysAgo(45),
    },
    {
      id: "u_chen",
      email: "chen@demo.com",
      passwordHash: hashPassword("demo123"),
      role: "creator",
      nickname: "陈多多",
      xhsNickname: "多多不打烊",
      xhsHomepageUrl: "https://www.xiaohongshu.com/user/profile/duoduo",
      fansCount: 1800,
      contentCategory: "美食 / 探店",
      contactWechat: "duoduo2024",
      createdAt: daysAgo(40),
    },
    {
      id: "u_mo",
      email: "mo@demo.com",
      passwordHash: hashPassword("demo123"),
      role: "creator",
      nickname: "阿茉",
      xhsNickname: "茉莉早安",
      xhsHomepageUrl: "https://www.xiaohongshu.com/user/profile/amo",
      fansCount: 9600,
      contentCategory: "护肤 / 穿搭",
      contactWechat: "amo_morning",
      createdAt: daysAgo(38),
    },
    {
      id: "u_wang",
      email: "wang@demo.com",
      passwordHash: hashPassword("demo123"),
      role: "creator",
      nickname: "王一舟",
      xhsNickname: "一舟同学",
      xhsHomepageUrl: "https://www.xiaohongshu.com/user/profile/yizhou",
      fansCount: 3100,
      contentCategory: "饮品 / 运动",
      contactWechat: "yizhou_66",
      createdAt: daysAgo(30),
    },
  ];

  const campaigns: Campaign[] = [
    {
      id: "c_serum",
      name: "「悦白」精华露夏季种草",
      productName: "悦白烟酰胺精华露 30ml",
      brief:
        "核心卖点：5% 烟酰胺 + 传明酸复配，质地清爽不粘腻，适合夏季晨间使用。适用人群：18-30 岁学生党与初入职场人群，预算 200 元以内。核心话术方向：真实使用两周后的肤感变化、通勤场景、性价比。",
      contentRequirements:
        "以真实体验视角撰写，生活化表达，避免硬广口吻；需描述具体使用场景（晨间通勤、军训、旅行等）；正文 300 字以上；不得出现极限词或功效承诺。",
      materialRequirements:
        "3-6 张实拍图，首图需产品出镜且画面明亮；至少一张手持产品图、一张质地特写。",
      forbiddenWords: ["全网第一", "最有效", "医用级", "根治", "七天美白"],
      competitorWords: ["莹润", "肌研社"],
      requiredKeywords: ["悦白", "烟酰胺"],
      requiredHashtags: ["#悦白精华露", "#夏日护肤"],
      minImages: 3,
      maxImages: 6,
      referenceNotes:
        "参考风格：真实梳妆台场景 + 手持特写；文案参考「学生党平价精华自用两周记录」类笔记，重体验轻成分。",
      startTime: daysAgo(14),
      deadline: daysAhead(8),
      status: "active",
      createdBy: admin.id,
      createdAt: daysAgo(14),
    },
    {
      id: "c_soda",
      name: "「山野」气泡水夏日测评",
      productName: "山野 0 糖气泡水 · 青柠 / 白桃",
      brief:
        "核心卖点：0 糖 0 卡、真实果汁添加 4.5%、细密气泡。适用人群：健身、控糖、办公室下午茶人群。话术方向：替代含糖饮料的日常选择、口味横评。",
      contentRequirements:
        "两种口味需都有出镜；结合具体场景（健身后、办公室、野餐）描述口感；不做与其他品牌的贬损式对比。",
      materialRequirements: "3-5 张实拍图，需有冰镇 / 倒杯画面，画面清爽明亮。",
      forbiddenWords: ["减肥神器", "喝不胖", "燃脂"],
      competitorWords: ["气泡君"],
      requiredKeywords: ["山野", "气泡水"],
      requiredHashtags: ["#山野气泡水", "#夏日饮品"],
      minImages: 3,
      maxImages: 5,
      referenceNotes: "参考「夏天冰箱常备清单」类笔记，重画面氛围感。",
      startTime: daysAgo(20),
      deadline: daysAhead(3),
      status: "active",
      createdBy: admin.id,
      createdAt: daysAgo(20),
    },
    {
      id: "c_candle",
      name: "「植愈」香薰蜡烛安睡系列",
      productName: "植愈大豆蜡香薰 · 雪松鼠尾草",
      brief:
        "核心卖点：天然大豆蜡、木芯燃烧声、睡前放松场景。适用人群：租房青年、加班族。话术方向：睡前仪式感、小空间氛围改造。",
      contentRequirements: "夜晚暖光场景实拍；描述真实使用一周后的睡前习惯变化。",
      materialRequirements: "3-6 张实拍图，至少一张点燃状态特写。",
      forbiddenWords: ["助眠神器", "治疗失眠"],
      competitorWords: [],
      requiredKeywords: ["植愈"],
      requiredHashtags: ["#植愈香薰", "#睡前仪式感"],
      minImages: 3,
      maxImages: 6,
      referenceNotes: "参考「一个人住的治愈角落」类笔记。",
      startTime: daysAgo(50),
      deadline: daysAgo(12, 23),
      status: "ended",
      createdBy: admin.id,
      createdAt: daysAgo(50),
    },
  ];

  const campaignCreators: CampaignCreator[] = [
    { campaignId: "c_serum", creatorId: "u_lin", joinedAt: daysAgo(13) },
    { campaignId: "c_serum", creatorId: "u_chen", joinedAt: daysAgo(12) },
    { campaignId: "c_serum", creatorId: "u_mo", joinedAt: daysAgo(13) },
    { campaignId: "c_soda", creatorId: "u_wang", joinedAt: daysAgo(18) },
    { campaignId: "c_soda", creatorId: "u_lin", joinedAt: daysAgo(17) },
    { campaignId: "c_soda", creatorId: "u_chen", joinedAt: daysAgo(16) },
    { campaignId: "c_candle", creatorId: "u_mo", joinedAt: daysAgo(48) },
  ];

  const posts: Post[] = [];

  // 1) 林小满 × 悦白精华露：已打回，待修改（演示打回意见）
  {
    const v1 = {
      id: "pv_lin_serum_1",
      postId: "p_lin_serum",
      versionNo: 1,
      title: "全网第一的美白精华！两周白到发光",
      content:
        "姐妹们！我挖到宝了！这瓶悦白精华露真的是全网第一的美白精华，烟酰胺浓度直接拉满，用了两周整张脸白到发光，比莹润家那瓶好用一百倍。学生党冲就完事了！\n\n每天早上出门前抹一层，一整天都水水的。真的谁用谁知道！",
      hashtags: ["#悦白精华露", "#夏日护肤", "#美白"],
      assets: [
        img("serum-a1", "悦白精华露 · 首图", 0),
        img("serum-a2", "手持实拍", 1),
        img("serum-a3", "质地特写", 2),
      ],
      submitNote: "第一版，请老师看看～",
      submittedAt: daysAgo(6, 14),
      createdAt: daysAgo(6, 13),
    };
    posts.push({
      id: "p_lin_serum",
      campaignId: "c_serum",
      creatorId: "u_lin",
      status: "REJECTED",
      reviewCount: 1,
      currentVersionId: v1.id,
      versions: [v1],
      reviews: [
        {
          id: "rr_lin_serum_1",
          postId: "p_lin_serum",
          postVersionId: v1.id,
          versionNo: 1,
          reviewerId: admin.id,
          decision: "reject",
          summary:
            "整体氛围感不错，但存在合规硬伤和竞品露出，必须修改后重新提交。改完预计可以直接过。",
          issues: [
            {
              id: "ri_1",
              issueType: "合规问题",
              severity: "严重违规",
              targetType: "title",
              problem: "标题中「全网第一」属于广告法极限词，不可使用。",
              suggestion:
                "改为体验式表述，例如「学生党平价精华 · 自用两周的真实记录」。",
            },
            {
              id: "ri_2",
              issueType: "合规问题",
              severity: "严重违规",
              targetType: "content",
              problem: "正文出现「白到发光」「全网第一」等夸大功效表达。",
              suggestion: "改成主观肤感描述，如「肤色看起来更均匀透亮了一些」。",
            },
            {
              id: "ri_3",
              issueType: "合规问题",
              severity: "必须修改",
              targetType: "content",
              problem: "正文提及竞品「莹润」并做贬损式对比，需删除。",
              suggestion: "删除对比句，聚焦自身使用体验即可。",
            },
            {
              id: "ri_4",
              issueType: "风格问题",
              severity: "一般修改",
              targetType: "content",
              problem: "「冲就完事了」等表达偏营销号口吻，与真实分享定位不符。",
              suggestion: "换成生活化语气，补充一个具体使用场景（如晨间通勤）。",
            },
          ],
          createdAt: daysAgo(5, 11),
        },
      ],
      createdAt: daysAgo(6, 13),
      updatedAt: daysAgo(5, 11),
    });
  }

  // 2) 陈多多 × 悦白精华露：已提交，待审核
  {
    const v1 = {
      id: "pv_chen_serum_1",
      postId: "p_chen_serum",
      versionNo: 1,
      title: "通勤党晨间护肤 | 这瓶悦白精华我回购了",
      content:
        "坐标广州，每天通勤一小时的打工人来交作业啦。\n\n用悦白烟酰胺精华露刚好满一个月，最直观的感受是质地真的清爽，夏天叠加防晒也不会搓泥。早上洗完脸拍完水，挤两滴抹开，吸收很快，赶地铁完全来得及。\n\n肤感上，最近素颜看起来气色均匀了一些，鼻翼两侧的暗沉有变淡。当然精华不是魔法，防晒和作息还是要跟上～\n\n200 以内的价位对学生党和刚工作的姐妹都挺友好，空瓶了应该会回购。",
      hashtags: ["#悦白精华露", "#夏日护肤", "#通勤护肤"],
      assets: [
        img("serum-b1", "梳妆台场景", 0),
        img("serum-b2", "手持产品", 1),
        img("serum-b3", "质地特写", 2),
        img("serum-b4", "晨间使用", 3),
      ],
      submitNote: "按照要求写了通勤场景，图 4 是早上出门前拍的。",
      submittedAt: daysAgo(1, 9),
      createdAt: daysAgo(2, 20),
    };
    posts.push({
      id: "p_chen_serum",
      campaignId: "c_serum",
      creatorId: "u_chen",
      status: "SUBMITTED",
      reviewCount: 0,
      currentVersionId: v1.id,
      versions: [v1],
      reviews: [],
      createdAt: daysAgo(2, 20),
      updatedAt: daysAgo(1, 9),
    });
  }

  // 3) 阿茉 × 悦白精华露：两个版本，第二版已通过（演示版本对比）
  {
    const v1 = {
      id: "pv_mo_serum_1",
      postId: "p_mo_serum",
      versionNo: 1,
      title: "悦白精华七天美白实录",
      content:
        "入手了悦白烟酰胺精华露，七天就有美白效果，医用级成分真的不一样。每晚睡前用，一周下来脸明显白了一个度。\n\n质地是清爽型的，夏天用不闷。推荐给想快速美白的姐妹。",
      hashtags: ["#悦白精华露", "#美白"],
      assets: [
        img("serum-c1", "产品桌面图", 0),
        img("serum-c2", "手持特写", 1),
        img("serum-c3", "质地图", 2),
      ],
      submitNote: "",
      submittedAt: daysAgo(9, 15),
      createdAt: daysAgo(9, 14),
    };
    const v2 = {
      id: "pv_mo_serum_2",
      postId: "p_mo_serum",
      versionNo: 2,
      title: "早八人的清爽精华 | 悦白自用两周小记",
      content:
        "作为一个天天早八的护肤博主，夏天选精华第一要求就是清爽。悦白这瓶烟酰胺精华露用了两周，来写点真实感受。\n\n质地是流动的精华露状，上脸推开很快就吸收了，后续叠防晒不搓泥，这点对早上赶时间的人太重要。\n\n肤感变化：两周下来没有闷痘，苹果肌那块看起来透亮了一点，暗沉有改善但没有夸张到换头，大家理性看待～\n\n缺口是瓶身是塑料的，质感一般。不过这个价位，日常用完全够了。缺了会回购。",
      hashtags: ["#悦白精华露", "#夏日护肤", "#烟酰胺"],
      assets: [
        img("serum-c1", "产品桌面图", 0),
        img("serum-c4", "晨间场景新图", 1),
        img("serum-c2", "手持特写", 2),
        img("serum-c5", "两周打卡记录", 3),
      ],
      submitNote: "已删除功效承诺，补拍了晨间场景图，标题重写。",
      submittedAt: daysAgo(7, 10),
      createdAt: daysAgo(7, 9),
    };
    posts.push({
      id: "p_mo_serum",
      campaignId: "c_serum",
      creatorId: "u_mo",
      status: "APPROVED",
      reviewCount: 2,
      currentVersionId: v2.id,
      versions: [v1, v2],
      reviews: [
        {
          id: "rr_mo_serum_1",
          postId: "p_mo_serum",
          postVersionId: v1.id,
          versionNo: 1,
          reviewerId: admin.id,
          decision: "reject",
          summary: "文案功效表达超线，需要整体降温后重新提交。",
          issues: [
            {
              id: "ri_5",
              issueType: "合规问题",
              severity: "严重违规",
              targetType: "title",
              problem: "「七天美白」为禁用功效承诺。",
              suggestion: "标题聚焦使用场景或人群，不承诺周期效果。",
            },
            {
              id: "ri_6",
              issueType: "合规问题",
              severity: "必须修改",
              targetType: "content",
              problem: "「医用级」「白了一个度」均属违规表达。",
              suggestion: "改为主观感受描述，并加入理性提示。",
            },
            {
              id: "ri_7",
              issueType: "图片问题",
              severity: "一般修改",
              targetType: "image",
              problem: "缺少生活化场景图，三张均为静物。",
              suggestion: "补一张晨间使用场景，增强真实感。",
            },
          ],
          createdAt: daysAgo(8, 16),
        },
        {
          id: "rr_mo_serum_2",
          postId: "p_mo_serum",
          postVersionId: v2.id,
          versionNo: 2,
          reviewerId: admin.id,
          decision: "approve",
          summary:
            "修改到位：功效表达已降温，新增场景图自然，含缺点描述更真实。通过，请在截止日前发布。",
          issues: [],
          createdAt: daysAgo(6, 11),
        },
      ],
      approvedAt: daysAgo(6, 11),
      createdAt: daysAgo(9, 14),
      updatedAt: daysAgo(6, 11),
    });
  }

  // 4) 王一舟 × 山野气泡水：已发布，待管理员确认
  {
    const v1 = {
      id: "pv_wang_soda_1",
      postId: "p_wang_soda",
      versionNo: 1,
      title: "健身后的快乐水找到了 | 山野气泡水双口味测评",
      content:
        "最近练完腿最期待的就是冰箱里那罐山野气泡水。0 糖 0 卡还有 4.5% 真果汁，健身教练看了都不拦。\n\n青柠味：酸感清爽，气很足，适合练完大汗淋漓的时候一口闷。\n白桃味：香气更明显，甜感是果汁的自然甜，下午茶配无糖酸奶很舒服。\n\n倒在杯子里能看到很细密的气泡，比一般气泡水绵一些。控糖期想喝点有味道的，这个是我最近的答案。",
      hashtags: ["#山野气泡水", "#夏日饮品", "#控糖日常"],
      assets: [
        img("soda-a1", "冰镇双口味", 0),
        img("soda-a2", "倒杯气泡特写", 1),
        img("soda-a3", "健身房场景", 2),
        img("soda-a4", "野餐场景", 3),
      ],
      submitNote: "",
      submittedAt: daysAgo(10, 9),
      createdAt: daysAgo(11, 21),
    };
    posts.push({
      id: "p_wang_soda",
      campaignId: "c_soda",
      creatorId: "u_wang",
      status: "PUBLISHED_SUBMITTED",
      reviewCount: 1,
      currentVersionId: v1.id,
      versions: [v1],
      reviews: [
        {
          id: "rr_wang_soda_1",
          postId: "p_wang_soda",
          postVersionId: v1.id,
          versionNo: 1,
          reviewerId: admin.id,
          decision: "approve",
          summary: "场景真实、两个口味都有覆盖，一次通过。",
          issues: [],
          createdAt: daysAgo(9, 10),
        },
      ],
      approvedAt: daysAgo(9, 10),
      publishRecord: {
        xhsNoteUrl: "https://www.xiaohongshu.com/explore/665f0a1b2c3d4e",
        screenshotUrl: `/api/placeholder/publish-shot-1?label=${encodeURIComponent("发布截图")}`,
        publishedAt: daysAgo(2, 19),
        note: "已按要求带双话题发布，发布两小时点赞破百。",
      },
      createdAt: daysAgo(11, 21),
      updatedAt: daysAgo(2, 19),
    });
  }

  // 5) 林小满 × 山野气泡水：已确认归档
  {
    const v1 = {
      id: "pv_lin_soda_1",
      postId: "p_lin_soda",
      versionNo: 1,
      title: "办公室下午三点的救命水 | 山野青柠气泡水",
      content:
        "下午三点，工位困到灵魂出窍的时候，一罐冰的山野青柠气泡水就是我的重启键。\n\n气很足，酸度刚好，关键是 0 糖 0 卡，喝完不会有负罪感。最近把办公室的奶茶预算换成了它，一周下来钱包和体重都轻松了一点。\n\n白桃味也囤了，香气派的姐妹可以试试。",
      hashtags: ["#山野气泡水", "#夏日饮品", "#办公室日常"],
      assets: [
        img("soda-b1", "工位场景", 0),
        img("soda-b2", "冰杯特写", 1),
        img("soda-b3", "囤货全家福", 2),
      ],
      submitNote: "",
      submittedAt: daysAgo(15, 11),
      createdAt: daysAgo(16, 22),
    };
    posts.push({
      id: "p_lin_soda",
      campaignId: "c_soda",
      creatorId: "u_lin",
      status: "PUBLISHED_CONFIRMED",
      reviewCount: 1,
      currentVersionId: v1.id,
      versions: [v1],
      reviews: [
        {
          id: "rr_lin_soda_1",
          postId: "p_lin_soda",
          postVersionId: v1.id,
          versionNo: 1,
          reviewerId: admin.id,
          decision: "approve",
          summary: "办公室场景切入自然，通过。",
          issues: [],
          createdAt: daysAgo(14, 15),
        },
      ],
      approvedAt: daysAgo(14, 15),
      publishRecord: {
        xhsNoteUrl: "https://www.xiaohongshu.com/explore/664a9b8c7d6e5f",
        screenshotUrl: `/api/placeholder/publish-shot-2?label=${encodeURIComponent("发布截图")}`,
        publishedAt: daysAgo(12, 18),
        note: "已发布。",
        confirmedBy: admin.id,
        confirmedAt: daysAgo(11, 10),
      },
      createdAt: daysAgo(16, 22),
      updatedAt: daysAgo(11, 10),
    });
  }

  // 6) 陈多多 × 山野气泡水：草稿中
  {
    const v1 = {
      id: "pv_chen_soda_1",
      postId: "p_chen_soda",
      versionNo: 1,
      title: "野餐清单里的新成员",
      content: "周末去公园野餐带了山野气泡水，先记几个要点：气足、不甜腻……（待补完）",
      hashtags: ["#山野气泡水"],
      assets: [img("soda-c1", "野餐布置", 0)],
      createdAt: daysAgo(3, 17),
    };
    posts.push({
      id: "p_chen_soda",
      campaignId: "c_soda",
      creatorId: "u_chen",
      status: "DRAFT",
      reviewCount: 0,
      currentVersionId: v1.id,
      versions: [v1],
      reviews: [],
      createdAt: daysAgo(3, 17),
      updatedAt: daysAgo(3, 17),
    });
  }

  const auditLogs: AuditLog[] = [
    {
      id: newId("log"),
      operatorId: admin.id,
      action: "创建任务",
      targetType: "campaign",
      targetId: "c_soda",
      detail: "创建任务「山野」气泡水夏日测评",
      createdAt: daysAgo(20),
    },
    {
      id: newId("log"),
      operatorId: admin.id,
      action: "创建任务",
      targetType: "campaign",
      targetId: "c_serum",
      detail: "创建任务「悦白」精华露夏季种草",
      createdAt: daysAgo(14),
    },
    {
      id: newId("log"),
      operatorId: admin.id,
      action: "审核打回",
      targetType: "post",
      targetId: "p_mo_serum",
      detail: "打回 阿茉 的投稿（第 1 版），提出 3 条修改意见",
      createdAt: daysAgo(8, 16),
    },
    {
      id: newId("log"),
      operatorId: admin.id,
      action: "审核通过",
      targetType: "post",
      targetId: "p_mo_serum",
      detail: "通过 阿茉 的投稿（第 2 版）",
      createdAt: daysAgo(6, 11),
    },
    {
      id: newId("log"),
      operatorId: admin.id,
      action: "审核打回",
      targetType: "post",
      targetId: "p_lin_serum",
      detail: "打回 林小满 的投稿（第 1 版），提出 4 条修改意见",
      createdAt: daysAgo(5, 11),
    },
    {
      id: newId("log"),
      operatorId: admin.id,
      action: "确认归档",
      targetType: "post",
      targetId: "p_lin_soda",
      detail: "确认 林小满 的发布证明，投稿归档",
      createdAt: daysAgo(11, 10),
    },
  ];

  return {
    users: [admin, ...creators],
    campaigns,
    campaignCreators,
    posts,
    auditLogs,
    files: new Map(),
  };
}

const g = globalThis as unknown as { __postcollectDb?: DB };

export function getDb(): DB {
  if (!g.__postcollectDb) g.__postcollectDb = seed();
  return g.__postcollectDb;
}

export function addLog(operatorId: string, action: string, targetType: string, targetId: string, detail: string) {
  getDb().auditLogs.push({
    id: newId("log"),
    operatorId,
    action,
    targetType,
    targetId,
    detail,
    createdAt: new Date().toISOString(),
  });
}
