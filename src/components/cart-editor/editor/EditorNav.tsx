"use client";

import type { CartSettingsData } from "@/lib/validations/cart-settings";
import styles from "./EditorNav.module.css";

export type EditorSection =
  | "start"
  | "design"
  | "header"
  | "announcements"
  | "rewards"
  | "discounts"
  | "recommendations"
  | "items"
  | "subscriptions"
  | "upsells"
  | "notes"
  | "addons"
  | "discount"
  | "summary"
  | "express"
  | "trust"
  | "behavior";

const GROUPS: {
  label: string;
  items: { id: EditorSection; label: string }[];
}[] = [
  {
    label: "General",
    items: [
      { id: "design", label: "Design" },
      { id: "header", label: "Header" },
    ],
  },
  {
    label: "Body",
    items: [
      { id: "announcements", label: "Announcements" },
      { id: "rewards", label: "Tiered rewards" },
      { id: "discounts", label: "Discounts" },
      { id: "recommendations", label: "Recommendations" },
      { id: "items", label: "Cart items" },
      { id: "subscriptions", label: "Subscription upgrades" },
      { id: "upsells", label: "Upsells" },
      { id: "notes", label: "Additional notes" },
    ],
  },
  {
    label: "Footer",
    items: [
      { id: "addons", label: "Add-ons" },
      { id: "discount", label: "Discount codes" },
      { id: "summary", label: "Cart summary" },
      { id: "express", label: "Express payments" },
      { id: "trust", label: "Trust badges" },
      { id: "behavior", label: "Settings" },
    ],
  },
];

export default function EditorNav({
  section,
  onSelect,
  settings,
}: {
  section: EditorSection;
  onSelect: (section: EditorSection) => void;
  settings: CartSettingsData;
}) {
  return (
    <nav className={styles.nav} aria-label="Cart sections">
      <button
        type="button"
        className={`${styles.item} ${section === "start" ? styles.active : ""}`}
        onClick={() => onSelect("start")}
      >
        Start
      </button>
      {GROUPS.map((group) => (
        <div key={group.label} className={styles.group}>
          <p className={styles.groupLabel}>{group.label}</p>
          {group.items.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`${styles.item} ${section === item.id ? styles.active : ""}`}
              onClick={() => onSelect(item.id)}
            >
              <span>{item.label}</span>
              {item.id === "design" || item.id === "header" || item.id === "behavior" ? null : (
                <span className={styles.state}>
                  {itemOn(item.id, settings) ? "On" : "Off"}
                </span>
              )}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}

function itemOn(id: EditorSection, settings: CartSettingsData) {
  const mod = (name: CartSettingsData["modules"][number]["id"]) =>
    settings.modules.find((item) => item.id === name)?.enabled ?? false;
  if (id === "design" || id === "header" || id === "behavior") return settings.enabled;
  if (id === "announcements")
    return (
      mod("announcements") &&
      (settings.announcement.enabled || settings.countdown.enabled)
    );
  if (id === "rewards") return settings.freeShipping.enabled && mod("rewards");
  if (id === "discounts") return settings.discounts.enabled && mod("discounts");
  if (id === "recommendations")
    return settings.recommendations.enabled && mod("recommendations");
  if (id === "items") return mod("products");
  if (id === "subscriptions")
    return settings.subscriptions.enabled && mod("subscriptions");
  if (id === "upsells") return settings.upsell.enabled && mod("upsells");
  if (id === "notes") return settings.notes.enabled && mod("notes");
  if (id === "addons") return mod("addons");
  if (id === "discount") return settings.checkout.showDiscountCode && mod("discount_code");
  if (id === "summary") return settings.checkout.showSubtotal && mod("subtotal");
  if (id === "express") return settings.express.enabled && mod("express");
  if (id === "trust") return settings.checkout.showTrustBadges && mod("trust_badges");
  return false;
}
