/** JSON request to the portal API. Throws an Error with a user-facing message. */
export async function request(path, { body, ...options } = {}) {
  const res = await fetch(`/portal-api/${path}`, {
    cache: "no-store",
    ...options,
    ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}),
  }).catch(() => null);
  const data = res ? await res.json().catch(() => null) : null;
  if (!res?.ok || !data?.ok) {
    const error = new Error(data?.message || "Could not reach the portal. Check your connection and try again.");
    error.status = res?.status || 0;
    throw error;
  }
  return data;
}
