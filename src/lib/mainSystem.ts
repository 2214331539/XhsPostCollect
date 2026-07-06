const DEFAULT_MAIN_SYSTEM_URL = "http://localhost:3000";

export function mainSystemUrl(): string {
  return (process.env.NEXT_PUBLIC_MAIN_SYSTEM_URL || DEFAULT_MAIN_SYSTEM_URL).replace(/\/+$/, "");
}

export function mainSystemLoginUrl(mode?: "login" | "creator-register"): string {
  const params = new URLSearchParams({ from: "posting", forceLogin: "1" });
  if (mode === "creator-register") {
    params.set("mode", "creator-register");
  }
  return `${mainSystemUrl()}/login?${params.toString()}`;
}
