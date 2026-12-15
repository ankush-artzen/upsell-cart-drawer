let activeShop: string | null = null;

export function shopFromSessionToken(token: string) {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const padded = part.replace(/-/g, "+").replace(/_/g, "/");
    const json = JSON.parse(atob(padded)) as { dest?: string };
    const dest = typeof json.dest === "string" ? json.dest : "";
    const shop = dest
      .replace(/^https?:\/\//, "")
      .split("/")[0]
      .toLowerCase();
    return shop || null;
  } catch {
    return null;
  }
}

/** Returns false when the authenticated shop changed since the last call. */
export function noteShop(shop: string | null) {
  if (!shop) return true;
  if (activeShop && activeShop !== shop) {
    activeShop = shop;
    return false;
  }
  activeShop = shop;
  return true;
}
