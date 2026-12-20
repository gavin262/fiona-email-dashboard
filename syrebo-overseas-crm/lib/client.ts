export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
      ...(init?.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || "请求失败");
  }
  return data as T;
}

export function dictOptions(
  items: Array<{ category: string; value: string; active: boolean }>,
  category: string,
) {
  return items.filter((item) => item.category === category && item.active);
}
