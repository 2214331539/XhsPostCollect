export interface DiffSeg {
  type: "same" | "del" | "ins";
  text: string;
}

/** 字符级 LCS diff（中文文案友好），用于版本对比 */
export function diffText(oldStr: string, newStr: string): DiffSeg[] {
  const a = [...oldStr];
  const b = [...newStr];
  const n = a.length;
  const m = b.length;
  if (n * m > 4_000_000) {
    // 超长文本退化为整段替换，避免卡顿
    if (oldStr === newStr) return [{ type: "same", text: oldStr }];
    return [
      { type: "del", text: oldStr },
      { type: "ins", text: newStr },
    ];
  }

  const dp: Uint16Array[] = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const segs: DiffSeg[] = [];
  const push = (type: DiffSeg["type"], text: string) => {
    if (!text) return;
    const last = segs[segs.length - 1];
    if (last && last.type === type) last.text += text;
    else segs.push({ type, text });
  };

  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      push("same", a[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      push("del", a[i]);
      i++;
    } else {
      push("ins", b[j]);
      j++;
    }
  }
  push("del", a.slice(i).join(""));
  push("ins", b.slice(j).join(""));
  return segs;
}
