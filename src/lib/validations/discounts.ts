import { z } from "zod";

export const DISCOUNT_TRIGGER_TYPES = [
  "products",
  "collections",
  "cart_total",
  "cart_quantity",
  "subscription",
  "logged_in",
] as const;

export const DISCOUNT_REWARD_TYPES = [
  "cart_discount",
  "free_gift",
  "free_shipping",
] as const;

const idList = z.array(z.string()).max(20).default([]);

export const discountTriggerSchema = z
  .object({
    type: z.enum(DISCOUNT_TRIGGER_TYPES),
    productIds: idList,
    variantIds: idList,
    collectionIds: idList,
    minQuantity: z.number().int().min(1).max(999).default(1),
    minAmountCents: z.number().int().min(0).default(0),
    minItems: z.number().int().min(1).max(999).default(1),
  })
  .superRefine((trigger, ctx) => {
    if (trigger.type === "products" && trigger.productIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["productIds"],
        message: "Select at least one product",
      });
    }
    if (trigger.type === "collections" && trigger.collectionIds.length === 0) {
      ctx.addIssue({
        code: "custom",
        path: ["collectionIds"],
        message: "Select at least one collection",
      });
    }
  });

export const discountRewardSchema = z
  .object({
    type: z.enum(DISCOUNT_REWARD_TYPES),
    valueType: z.enum(["percentage", "fixed"]).default("percentage"),
    value: z.number().min(0).max(9999.99).default(0),
    giftProductId: z.string().default(""),
    giftVariantId: z.string().default(""),
  })
  .superRefine((reward, ctx) => {
    if (reward.type === "cart_discount") {
      if (reward.value <= 0) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: "Enter a discount amount",
        });
      }
      if (reward.valueType === "percentage" && reward.value > 100) {
        ctx.addIssue({
          code: "custom",
          path: ["value"],
          message: "Percentage discounts cannot exceed 100",
        });
      }
    }
    if (reward.type === "free_gift" && !reward.giftVariantId) {
      ctx.addIssue({
        code: "custom",
        path: ["giftVariantId"],
        message: "Choose a gift product",
      });
    }
  });

export const discountRuleSchema = z.object({
  title: z.string().trim().min(1, "Enter a title").max(50),
  code: z
    .string()
    .trim()
    .min(1, "Enter a discount code")
    .max(25)
    .regex(
      /^[A-Za-z0-9_-]+$/,
      "Use letters, numbers, hyphens, or underscores",
    ),
  description: z.string().trim().min(1, "Enter a description").max(300),
  status: z.enum(["draft", "active"]).default("draft"),
  triggers: z.array(discountTriggerSchema).min(1, "Add at least one trigger").max(2),
  reward: discountRewardSchema,
});

export const discountSettingsSchema = z.object({
  productDiscounts: z.boolean(),
  orderDiscounts: z.boolean(),
  shippingDiscounts: z.boolean(),
});

export type DiscountTrigger = z.infer<typeof discountTriggerSchema>;
export type DiscountReward = z.infer<typeof discountRewardSchema>;
export type DiscountRuleInput = z.infer<typeof discountRuleSchema>;
export type DiscountSettingsInput = z.infer<typeof discountSettingsSchema>;

export function emptyTrigger(
  type: DiscountTrigger["type"] = "collections",
): DiscountTrigger {
  return {
    type,
    productIds: [],
    variantIds: [],
    collectionIds: [],
    minQuantity: 1,
    minAmountCents: 0,
    minItems: 1,
  };
}

export function emptyReward(): DiscountReward {
  return {
    type: "free_gift",
    valueType: "percentage",
    value: 10,
    giftProductId: "",
    giftVariantId: "",
  };
}
