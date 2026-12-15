import { Session } from "@shopify/shopify-api";
import { adminGraphql } from "@/lib/shopify/admin";

const CREATE_AUTOMATIC_DISCOUNT = `#graphql
  mutation discountAutomaticAppCreate($automaticAppDiscount: DiscountAutomaticAppInput!) {
    discountAutomaticAppCreate(automaticAppDiscount: $automaticAppDiscount) {
      automaticAppDiscount {
        discountId
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const UPDATE_AUTOMATIC_DISCOUNT = `#graphql
  mutation discountAutomaticAppUpdate($id: ID!, $automaticAppDiscount: DiscountAutomaticAppInput!) {
    discountAutomaticAppUpdate(id: $id, automaticAppDiscount: $automaticAppDiscount) {
      automaticAppDiscount {
        discountId
      }
      userErrors {
        field
        message
      }
    }
  }
`;

const DELETE_AUTOMATIC_DISCOUNT = `#graphql
  mutation discountAutomaticDelete($id: ID!) {
    discountAutomaticDelete(id: $id) {
      deletedAutomaticDiscountId
      userErrors {
        field
        message
      }
    }
  }
`;

type RewardDiscountInput = {
  title: string;
  type: "percentage" | "fixed" | "free_shipping" | "gift";
  thresholdCents: number;
  value: number;
  message: string;
  functionId?: string;
  existingDiscountId?: string | null;
};

/**
 * Creates or updates an automatic app discount for reward tiers.
 * Requires the discount function extension to be deployed; if FUNCTION_ID
 * is missing, returns null without failing the campaign save.
 */
export async function syncRewardDiscount(
  session: Session,
  input: RewardDiscountInput,
): Promise<string | null> {
  if (input.type === "free_shipping" || input.type === "gift") {
    // Free shipping / gift handled via cart attributes + shipping discounts separately
    return input.existingDiscountId || null;
  }

  const functionId = process.env.SHOPIFY_DISCOUNT_FUNCTION_ID || input.functionId;
  if (!functionId) {
    console.warn("SHOPIFY_DISCOUNT_FUNCTION_ID not set; skipping discount sync");
    return null;
  }

  const metafieldValue = JSON.stringify({
    type: input.type,
    threshold: input.thresholdCents / 100,
    value: input.value,
    message: input.message,
  });

  const automaticAppDiscount = {
    title: input.title,
    functionId,
    startsAt: new Date().toISOString(),
    combinesWith: {
      orderDiscounts: true,
      productDiscounts: true,
      shippingDiscounts: true,
    },
    metafields: [
      {
        namespace: "upcart",
        key: "reward_config",
        type: "json",
        value: metafieldValue,
      },
    ],
  };

  if (input.existingDiscountId) {
    const data = await adminGraphql<{
      discountAutomaticAppUpdate: {
        automaticAppDiscount: { discountId: string } | null;
        userErrors: Array<{ message: string }>;
      };
    }>(session, UPDATE_AUTOMATIC_DISCOUNT, {
      id: input.existingDiscountId,
      automaticAppDiscount,
    });
    if (data.discountAutomaticAppUpdate.userErrors?.length) {
      throw new Error(data.discountAutomaticAppUpdate.userErrors[0].message);
    }
    return (
      data.discountAutomaticAppUpdate.automaticAppDiscount?.discountId ||
      input.existingDiscountId
    );
  }

  const data = await adminGraphql<{
    discountAutomaticAppCreate: {
      automaticAppDiscount: { discountId: string } | null;
      userErrors: Array<{ message: string }>;
    };
  }>(session, CREATE_AUTOMATIC_DISCOUNT, { automaticAppDiscount });

  if (data.discountAutomaticAppCreate.userErrors?.length) {
    throw new Error(data.discountAutomaticAppCreate.userErrors[0].message);
  }

  return data.discountAutomaticAppCreate.automaticAppDiscount?.discountId || null;
}

export async function deleteRewardDiscount(
  session: Session,
  discountId: string,
) {
  await adminGraphql(session, DELETE_AUTOMATIC_DISCOUNT, { id: discountId });
}

type DiscountTriggerInput = {
  type: string;
  productIds?: string[];
  collectionIds?: string[];
  minQuantity?: number;
  minAmountCents?: number;
  minItems?: number;
};

type DiscountRewardInput = {
  type: string;
  valueType?: string;
  value?: number;
  giftProductId?: string;
  giftVariantId?: string;
};

type RuleDiscountInput = {
  title: string;
  code: string;
  triggers: DiscountTriggerInput[];
  reward: DiscountRewardInput;
  description: string;
  combinesWith: {
    productDiscounts: boolean;
    orderDiscounts: boolean;
    shippingDiscounts: boolean;
  };
  existingDiscountId?: string | null;
};

function shopifyGid(type: string, id: string) {
  if (id.startsWith("gid://")) return id;
  return `gid://shopify/${type}/${id.split("/").pop()}`;
}

function money(cents: number) {
  return (Math.max(0, cents) / 100).toFixed(2);
}

function asTriggers(value: unknown): DiscountTriggerInput[] {
  return Array.isArray(value) ? (value as DiscountTriggerInput[]) : [];
}

function minimumRequirement(triggers: DiscountTriggerInput[]) {
  const total = triggers.find((trigger) => trigger.type === "cart_total");
  if (total && (total.minAmountCents || 0) > 0) {
    return {
      subtotal: {
        greaterThanOrEqualToSubtotal: money(total.minAmountCents || 0),
      },
    };
  }
  const quantity = triggers.find((trigger) => trigger.type === "cart_quantity");
  const count = quantity?.minItems || 0;
  if (count > 1) {
    return { quantity: { greaterThanOrEqualToQuantity: String(count) } };
  }
  return undefined;
}

function targetItems(triggers: DiscountTriggerInput[]) {
  const products = triggers.find((trigger) => trigger.type === "products");
  if (products?.productIds?.length) {
    return {
      products: {
        productsToAdd: products.productIds.map((id) => shopifyGid("Product", id)),
      },
    };
  }
  const collections = triggers.find((trigger) => trigger.type === "collections");
  if (collections?.collectionIds?.length) {
    return {
      collections: {
        add: collections.collectionIds.map((id) => shopifyGid("Collection", id)),
      },
    };
  }
  return { all: true };
}

function subscriptionFlags(triggers: DiscountTriggerInput[]) {
  const subscriptionOnly =
    triggers.some((trigger) => trigger.type === "subscription") &&
    triggers.every((trigger) => trigger.type === "subscription" || trigger.type === "logged_in");
  if (!subscriptionOnly) return {};
  return { appliesOnOneTimePurchase: false, appliesOnSubscription: true };
}

const CREATE_BASIC = `#graphql
  mutation discountAutomaticBasicCreate($automaticBasicDiscount: DiscountAutomaticBasicInput!) {
    discountAutomaticBasicCreate(automaticBasicDiscount: $automaticBasicDiscount) {
      automaticDiscountNode { id }
      userErrors { field message }
    }
  }
`;

const CREATE_FREE_SHIPPING = `#graphql
  mutation discountAutomaticFreeShippingCreate($freeShippingAutomaticDiscount: DiscountAutomaticFreeShippingInput!) {
    discountAutomaticFreeShippingCreate(freeShippingAutomaticDiscount: $freeShippingAutomaticDiscount) {
      automaticDiscountNode { id }
      userErrors { field message }
    }
  }
`;

const CREATE_BXGY = `#graphql
  mutation discountAutomaticBxgyCreate($automaticBxgyDiscount: DiscountAutomaticBxgyInput!) {
    discountAutomaticBxgyCreate(automaticBxgyDiscount: $automaticBxgyDiscount) {
      automaticDiscountNode { id }
      userErrors { field message }
    }
  }
`;

/**
 * Creates the automatic Shopify discount that shows in Admin → Discounts.
 * Replaces any previous automatic discount for this rule.
 */
export async function syncRuleDiscount(
  session: Session,
  input: RuleDiscountInput,
): Promise<string> {
  if (input.existingDiscountId) {
    try {
      await deleteRewardDiscount(session, input.existingDiscountId);
    } catch (err) {
      console.warn("Could not replace the previous Shopify discount", err);
    }
  }

  const triggers = asTriggers(input.triggers);
  const reward = input.reward;
  const startsAt = new Date().toISOString();
  const title = (input.title || input.code).slice(0, 255);
  const combinesWith = {
    productDiscounts: Boolean(input.combinesWith.productDiscounts),
    orderDiscounts: Boolean(input.combinesWith.orderDiscounts),
    shippingDiscounts: Boolean(input.combinesWith.shippingDiscounts),
  };
  const minimum = minimumRequirement(triggers);

  if (reward.type === "free_shipping") {
    const data = await adminGraphql<{
      discountAutomaticFreeShippingCreate: {
        automaticDiscountNode: { id: string } | null;
        userErrors: Array<{ message: string }>;
      };
    }>(session, CREATE_FREE_SHIPPING, {
      freeShippingAutomaticDiscount: {
        title,
        startsAt,
        destination: { all: true },
        combinesWith,
        ...(minimum ? { minimumRequirement: minimum } : {}),
        ...subscriptionFlags(triggers),
      },
    });
    const payload = data.discountAutomaticFreeShippingCreate;
    if (payload.userErrors?.length) throw new Error(payload.userErrors[0].message);
    if (!payload.automaticDiscountNode?.id) {
      throw new Error("Shopify did not create the free shipping discount");
    }
    return payload.automaticDiscountNode.id;
  }

  if (reward.type === "free_gift") {
    const variantId = reward.giftVariantId || reward.giftProductId;
    if (!variantId) throw new Error("Choose a gift product before publishing");
    const buyProducts = triggers.find((trigger) => trigger.type === "products");
    const buyCollections = triggers.find((trigger) => trigger.type === "collections");
    if (buyProducts?.productIds?.length || buyCollections?.collectionIds?.length) {
      const customerBuys = buyProducts?.productIds?.length
        ? {
            items: {
              products: {
                productsToAdd: buyProducts.productIds.map((id) =>
                  shopifyGid("Product", id),
                ),
              },
            },
            value: { quantity: String(Math.max(1, buyProducts.minQuantity || 1)) },
          }
        : {
            items: {
              collections: {
                add: (buyCollections?.collectionIds || []).map((id) =>
                  shopifyGid("Collection", id),
                ),
              },
            },
            value: {
              quantity: String(Math.max(1, buyCollections?.minQuantity || 1)),
            },
          };
      const data = await adminGraphql<{
        discountAutomaticBxgyCreate: {
          automaticDiscountNode: { id: string } | null;
          userErrors: Array<{ message: string }>;
        };
      }>(session, CREATE_BXGY, {
        automaticBxgyDiscount: {
          title,
          startsAt,
          usesPerOrderLimit: "1",
          combinesWith,
          customerBuys,
          customerGets: {
            items: {
              products: {
                productVariantsToAdd: [shopifyGid("ProductVariant", variantId)],
              },
            },
            value: {
              discountOnQuantity: {
                quantity: "1",
                effect: { percentage: 1 },
              },
            },
          },
        },
      });
      const payload = data.discountAutomaticBxgyCreate;
      if (payload.userErrors?.length) throw new Error(payload.userErrors[0].message);
      if (!payload.automaticDiscountNode?.id) {
        throw new Error("Shopify did not create the free gift discount");
      }
      return payload.automaticDiscountNode.id;
    }
  }

  const percentage =
    reward.type === "free_gift"
      ? 1
      : reward.valueType === "percentage"
        ? Math.min(1, Math.max(0, (Number(reward.value) || 0) / 100))
        : null;
  const customerGets =
    reward.type === "free_gift"
      ? {
          value: { percentage: 1 },
          items: {
            products: {
              productVariantsToAdd: [
                shopifyGid(
                  "ProductVariant",
                  reward.giftVariantId || reward.giftProductId || "",
                ),
              ],
            },
          },
        }
      : {
          value:
            percentage == null
              ? {
                  discountAmount: {
                    amount: (Number(reward.value) || 0).toFixed(2),
                    appliesOnEachItem: false,
                  },
                }
              : { percentage },
          items: targetItems(triggers),
        };

  const data = await adminGraphql<{
    discountAutomaticBasicCreate: {
      automaticDiscountNode: { id: string } | null;
      userErrors: Array<{ message: string }>;
    };
  }>(session, CREATE_BASIC, {
    automaticBasicDiscount: {
      title,
      startsAt,
      combinesWith,
      customerGets,
      ...(minimum ? { minimumRequirement: minimum } : {}),
      ...subscriptionFlags(triggers),
    },
  });
  const payload = data.discountAutomaticBasicCreate;
  if (payload.userErrors?.length) throw new Error(payload.userErrors[0].message);
  if (!payload.automaticDiscountNode?.id) {
    throw new Error("Shopify did not create the discount");
  }
  return payload.automaticDiscountNode.id;
}
