import { DEFAULT_CART_SETTINGS } from "@/lib/cart/defaults";
import {
  cartSettingsSchema,
  type CartSettingsData,
} from "@/lib/validations/cart-settings";

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepMerge<T extends Record<string, unknown>>(
  base: T,
  override: unknown,
): T {
  if (!isObject(override)) return base;
  const result: Record<string, unknown> = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (isObject(value) && isObject(base[key] as unknown)) {
      result[key] = deepMerge(
        base[key] as Record<string, unknown>,
        value,
      );
    } else if (value !== undefined) {
      result[key] = value;
    }
  }
  return result as T;
}

const STICKY_ICON_ALIAS: Record<string, CartSettingsData["stickyCart"]["icon"]> = {
  cart: "option-1",
  bag: "option-2",
  basket: "option-3",
};

const STICKY_ICONS = new Set<CartSettingsData["stickyCart"]["icon"]>([
  "option-1",
  "option-2",
  "option-3",
  "gift",
  "tag",
  "heart",
  "star",
  "percent",
  "truck",
  "bell",
  "spark",
]);

function prepareStickyCart(merged: CartSettingsData, raw: unknown) {
  const sticky = merged.stickyCart;
  if (!sticky || typeof sticky !== "object") return;

  const rawSticky =
    isObject(raw) && isObject(raw.stickyCart) ? raw.stickyCart : null;

  const aliased = STICKY_ICON_ALIAS[String(sticky.icon)];
  const icon = aliased || (sticky.icon as CartSettingsData["stickyCart"]["icon"]);
  sticky.icon = STICKY_ICONS.has(icon) ? icon : "option-1";
  delete (sticky as { optionalIcons?: unknown }).optionalIcons;

  if (!rawSticky || typeof rawSticky.iconColor !== "string" || !rawSticky.iconColor) {
    sticky.iconColor = sticky.textColor || sticky.iconColor || "#ffffff";
  }

  const rawDevices = rawSticky?.devices;
  const hasDevices =
    rawDevices === "all" || rawDevices === "desktop" || rawDevices === "mobile";
  if (!hasDevices) {
    sticky.devices =
      sticky.showDesktop && sticky.showMobile
        ? "all"
        : sticky.showDesktop
          ? "desktop"
          : sticky.showMobile
            ? "mobile"
            : "all";
  }
  sticky.showDesktop = sticky.devices !== "mobile";
  sticky.showMobile = sticky.devices !== "desktop";

  sticky.customCss = String(sticky.customCss || "").slice(0, 8000);
}

/** Merge stored JSON with defaults and coerce through Zod when possible. */
export function normalizeCartSettings(raw: unknown): CartSettingsData {
  const merged = deepMerge(
    DEFAULT_CART_SETTINGS as unknown as Record<string, unknown>,
    raw,
  ) as unknown as CartSettingsData;

  // Drop unknown module ids (e.g. removed "notes") and ensure defaults exist
  const knownIds = new Set(DEFAULT_CART_SETTINGS.modules.map((m) => m.id));
  const existing = (merged.modules || []).filter((m) => knownIds.has(m.id));
  const existingIds = new Set(existing.map((m) => m.id));
  const unordered = [
    ...existing,
    ...DEFAULT_CART_SETTINGS.modules.filter((m) => !existingIds.has(m.id)),
  ];
  const order = DEFAULT_CART_SETTINGS.modules.map((m) => m.id);
  const modules = unordered.sort(
    (a, b) => order.indexOf(a.id) - order.indexOf(b.id),
  );
  merged.modules = modules;
  prepareStickyCart(merged, raw);

  // Strip removed checkout note fields from legacy stored settings
  if (merged.checkout && typeof merged.checkout === "object") {
    const checkout = { ...merged.checkout } as Record<string, unknown>;
    delete checkout.showNote;
    delete checkout.notePlaceholder;
    merged.checkout = checkout as CartSettingsData["checkout"];
  }

  const parsed = cartSettingsSchema.safeParse(merged);
  if (parsed.success) return parsed.data;
  return { ...DEFAULT_CART_SETTINGS, ...merged, modules };
}
