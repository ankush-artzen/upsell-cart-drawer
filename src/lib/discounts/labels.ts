import type {
  DiscountReward,
  DiscountTrigger,
} from "@/lib/validations/discounts";

const TRIGGER_LABELS: Record<DiscountTrigger["type"], string> = {
  products: "Product",
  collections: "Collection",
  cart_total: "Cart total",
  cart_quantity: "Cart quantity",
  subscription: "Subscription",
  logged_in: "Logged in",
};

export function triggerLabel(type: DiscountTrigger["type"]) {
  return TRIGGER_LABELS[type] || type;
}

export function triggersLabel(triggers: DiscountTrigger[]) {
  return triggers.map((trigger) => triggerLabel(trigger.type)).join(", ");
}

export function rewardLabel(reward: DiscountReward) {
  if (reward.type === "free_gift") return "Free gift";
  if (reward.type === "free_shipping") return "Free shipping";
  if (reward.valueType === "fixed") {
    return `$${(Number(reward.value) || 0).toFixed(2)} off`;
  }
  return `${Number(reward.value) || 0}% off`;
}

export function readApiError(err: unknown, fallback: string) {
  if (!(err instanceof Error)) return fallback;
  try {
    const parsed = JSON.parse(err.message) as { error?: string };
    if (parsed.error) return parsed.error;
  } catch {
    /* response was not JSON */
  }
  return err.message || fallback;
}

export function ruleDetails(
  description: string,
  triggers: DiscountTrigger[],
  reward: DiscountReward,
) {
  if (description.trim()) return description.trim();
  return `${rewardLabel(reward)} when ${triggersLabel(triggers) || "conditions are met"}`;
}
