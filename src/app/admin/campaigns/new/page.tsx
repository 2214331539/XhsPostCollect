"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Avatar, Btn, Card, Field, Input, Textarea } from "@/components/ui";
import { api } from "@/lib/client";

interface CreatorOption {
  id: string;
  nickname: string;
  xhsNickname?: string;
  fansCount?: number;
}

export default function NewCampaignPage() {
  const router = useRouter();
  const [creators, setCreators] = useState<CreatorOption[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "",
    productName: "",
    brief: "",
    contentRequirements: "",
    materialRequirements: "",
    forbiddenWords: "",
    competitorWords: "",
    requiredKeywords: "",
    requiredHashtags: "",
    minImages: "3",
    maxImages: "6",
    referenceNotes: "",
    deadline: "",
  });

  useEffect(() => {
    api<{ creators: CreatorOption[] }>("/api/admin/creators").then((d) => setCreators(d.creators));
  }, []);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const toggle = (id: string) => {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await api<{ campaign: { id: string } }>("/api/admin/campaigns", {
        method: "POST",
        json: { ...form, creatorIds: [...selected] },
      });
      router.push(`/admin/campaigns/${res.campaign.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "创建失败");
      setBusy(false);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <div className="max-w-3xl">
      <Link href="/admin/campaigns" className="text-[13px] text-ink-3 hover:text-ink-2">
        ← 任务管理
      </Link>
      <h1 className="mb-7 mt-1.5 text-[24px] font-semibold tracking-tight">创建推广任务</h1>

      {error && <p className="mb-4 rounded-xl bg-[#fdeaea] px-4 py-3 text-[13px] text-[#c0392b]">{error}</p>}

      <form onSubmit={submit} className="space-y-5">
        <Card className="space-y-5 p-7">
          <h2 className="text-[15px] font-semibold">基本信息</h2>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="任务名称" required>
              <Input placeholder="例：「悦白」精华露夏季种草" value={form.name} onChange={set("name")} />
            </Field>
            <Field label="产品名称" required>
              <Input placeholder="例：悦白烟酰胺精华露 30ml" value={form.productName} onChange={set("productName")} />
            </Field>
          </div>
          <Field label="产品介绍" hint="卖点、适用人群、核心话术">
            <Textarea rows={3} value={form.brief} onChange={set("brief")} />
          </Field>
          <Field label="内容要求" hint="真实体验、生活化表达、不硬广等">
            <Textarea rows={3} value={form.contentRequirements} onChange={set("contentRequirements")} />
          </Field>
          <Field label="素材要求">
            <Textarea rows={2} placeholder="例：3-6 张实拍图，首图产品出镜" value={form.materialRequirements} onChange={set("materialRequirements")} />
          </Field>
          <Field label="参考案例" hint="优秀笔记链接或风格描述，选填">
            <Textarea rows={2} value={form.referenceNotes} onChange={set("referenceNotes")} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-3">
            <Field label="图片下限" required>
              <Input type="number" min={1} value={form.minImages} onChange={set("minImages")} />
            </Field>
            <Field label="图片上限" required>
              <Input type="number" min={1} value={form.maxImages} onChange={set("maxImages")} />
            </Field>
            <Field label="发布截止时间" required>
              <Input type="date" value={form.deadline} onChange={set("deadline")} />
            </Field>
          </div>
        </Card>

        <Card className="space-y-5 p-7">
          <h2 className="text-[15px] font-semibold">审核规则</h2>
          <p className="-mt-3 text-[13px] text-ink-2">多个词用逗号或换行分隔，提交时系统会自动预检。</p>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="必带话题" hint="如 悦白精华露, 夏日护肤">
              <Input value={form.requiredHashtags} onChange={set("requiredHashtags")} />
            </Field>
            <Field label="必含关键词">
              <Input value={form.requiredKeywords} onChange={set("requiredKeywords")} />
            </Field>
            <Field label="禁用词" hint="极限词、夸大功效词">
              <Input value={form.forbiddenWords} onChange={set("forbiddenWords")} />
            </Field>
            <Field label="竞品词">
              <Input value={form.competitorWords} onChange={set("competitorWords")} />
            </Field>
          </div>
        </Card>

        <Card className="p-7">
          <h2 className="text-[15px] font-semibold">邀请博主</h2>
          <p className="mt-1 text-[13px] text-ink-2">已选 {selected.size} 位。正式版可生成邀请链接，demo 中直接加入。</p>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {creators.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => toggle(c.id)}
                className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
                  selected.has(c.id)
                    ? "border-ink bg-black/[0.04]"
                    : "border-black/[0.08] hover:border-black/[0.2]"
                }`}
              >
                <Avatar name={c.nickname} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{c.nickname}</span>
                  <span className="block text-xs text-ink-3">
                    {c.xhsNickname}
                    {c.fansCount ? ` · ${c.fansCount.toLocaleString()} 粉丝` : ""}
                  </span>
                </span>
                <span
                  className={`flex h-5 w-5 items-center justify-center rounded-full border text-[11px] ${
                    selected.has(c.id) ? "border-ink bg-ink text-white" : "border-black/[0.15] text-transparent"
                  }`}
                >
                  ✓
                </span>
              </button>
            ))}
          </div>
        </Card>

        <div className="flex justify-end gap-3">
          <Link href="/admin/campaigns">
            <Btn type="button" variant="ghost">取消</Btn>
          </Link>
          <Btn type="submit" disabled={busy}>
            {busy ? "创建中…" : "创建任务"}
          </Btn>
        </div>
      </form>
    </div>
  );
}
