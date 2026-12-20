export type Viewer = {
  name: string;
  email: string;
  simulated: boolean;
};

function decodeJwtPayload(token: string) {
  const parts = token.split(".");
  if (parts.length < 2) return null;
  try {
    const json = Buffer.from(parts[1].replace(/-/g, "+").replace(/_/g, "/"), "base64").toString(
      "utf8",
    );
    return JSON.parse(json) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export function readViewer(headers: Headers): Viewer {
  const token =
    headers.get("x-cursor-identity-v2") || headers.get("x-cursor-identity") || "";
  if (token) {
    const payload = decodeJwtPayload(token);
    const name = String(payload?.name || payload?.email || "团队成员");
    const email = String(payload?.email || "");
    return { name, email, simulated: false };
  }
  return { name: "本地预览", email: "", simulated: true };
}
