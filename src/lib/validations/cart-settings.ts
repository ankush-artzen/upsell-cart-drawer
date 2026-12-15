import { z } from "zod";

export const CART_MODULE_IDS = [
  "announcements",
  "rewards",
  "discounts",
  "recommendations",
  "products",
  "subscriptions",
  "upsells",
  "free_gifts",
  "addons",
  "notes",
  "discount_code",
  "subtotal",
  "checkout",
  "express",
  "payment_icons",
  "trust_badges",
] as const;

export type CartModuleId = (typeof CART_MODULE_IDS)[number];

export const cartModuleSchema = z.object({
  id: z.enum(CART_MODULE_IDS),
  enabled: z.boolean(),
});

export const cartColorsSchema = z.object({
  background: z.string().min(4).max(30),
  text: z.string().min(4).max(30),
  accent: z.string().min(4).max(30),
  buttonBackground: z.string().min(4).max(30),
  buttonText: z.string().min(4).max(30),
  muted: z.string().min(4).max(30),
  border: z.string().min(4).max(30),
  savings: z.string().min(4).max(30).default("#16a34a"),
  buttonHover: z.string().min(4).max(30).default("#ffffff"),
});

export const cartDisplaySchema = z.object({
  showItemCount: z.boolean().default(true),
  itemCountOne: z.string().max(60).default("{{ count }} item"),
  itemCountOther: z.string().max(60).default("{{ count }} items"),
  showCloseButton: z.boolean().default(true),
  closeStyle: z.enum(["circle", "plain"]).default("circle"),
  useCustomCloseColors: z.boolean().default(false),
  closeBackground: z.string().max(30).default("#f4f4f5"),
  closeIconColor: z.string().max(30).default("#111111"),
  showProductImage: z.boolean().default(true),
  showProductTitle: z.boolean().default(true),
  showVariantTitle: z.boolean().default(true),
  showOptions: z.boolean().default(true),
  optionFormat: z.enum(["name_value", "value_only"]).default("name_value"),
  showProperties: z.boolean().default(true),
  showSellingPlan: z.boolean().default(true),
  showComparePrice: z.boolean().default(true),
  showQuantity: z.boolean().default(true),
  showRemove: z.boolean().default(true),
  showLinePrice: z.boolean().default(true),
  subtotalLabel: z.string().max(40).default("Subtotal"),
  subtotalSource: z.enum(["total", "original", "compare"]).default("total"),
  subtotalLabelSize: z.number().int().min(10).max(32).default(15),
  subtotalAmountSize: z.number().int().min(12).max(40).default(17),
  subtotalLabelWeight: z.number().int().min(400).max(800).default(500),
  subtotalAmountWeight: z.number().int().min(400).max(800).default(700),
  useCustomSubtotalColors: z.boolean().default(false),
  subtotalLabelColor: z.string().max(30).default("#111111"),
  subtotalAmountColor: z.string().max(30).default("#111111"),
  compareSize: z.number().int().min(10).max(28).default(12),
  strikeThickness: z.number().int().min(1).max(6).default(1),
  useCustomStrikeColors: z.boolean().default(false),
  compareColor: z.string().max(30).default("#6b7280"),
  strikeColor: z.string().max(30).default("#6b7280"),
});

export const stickyCartSchema = z.object({
  enabled: z.boolean(),
  position: z.enum(["bottom-right", "bottom-left", "top-right", "top-left"]),
  icon: z.enum([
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
  ]),
  buttonText: z.string().max(40),
  backgroundColor: z.string().min(4).max(30),
  textColor: z.string().min(4).max(30),
  iconColor: z.string().min(4).max(30).default("#ffffff"),
  quantityBackgroundColor: z.string().min(4).max(30).default("#e42626"),
  quantityTextColor: z.string().min(4).max(30).default("#ffffff"),
  showQuantityBadge: z.boolean(),
  showSubtotal: z.boolean(),
  showDesktop: z.boolean(),
  showMobile: z.boolean(),
  devices: z.enum(["all", "desktop", "mobile"]).default("all"),
  borderRadius: z.number().int().min(0).max(48),
  customCss: z.string().max(8000).default(""),
});

export const cartSettingsSchema = z.object({
  enabled: z.boolean(),
  title: z.string().min(1).max(80),
  titleAlign: z.enum(["left", "center", "right"]).default("left"),
  position: z.enum(["left", "right"]),
  width: z.number().int().min(320).max(560),
  showDesktop: z.boolean().default(true),
  showMobile: z.boolean().default(true),
  colors: cartColorsSchema,
  typography: z.object({
    fontFamily: z.string().max(160),
    inheritTheme: z.boolean().default(true),
    headingSize: z.number().int().min(12).max(48),
    bodySize: z.number().int().min(10).max(28),
    productTitleSize: z.number().int().min(10).max(28).default(14),
    priceSize: z.number().int().min(10).max(28).default(14),
    buttonSize: z.number().int().min(12).max(28).default(15),
    announcementSize: z.number().int().min(10).max(24).default(12),
    lineHeight: z.number().int().min(100).max(200).default(140),
  }),
  design: z.object({
    borderRadius: z.number().int().min(0).max(48),
    borderColor: z.string().min(4).max(30),
    productImageSize: z.number().int().min(40).max(160),
    padding: z.number().int().min(4).max(48),
    spacing: z.number().int().min(0).max(40),
    buttonBorderRadius: z.number().int().min(0).max(48),
    buttonHeight: z.number().int().min(32).max(72).default(48),
    desktopWidth: z.enum(["default", "wide", "custom"]).default("default"),
    mobileWidth: z.enum(["full", "match"]).default("full"),
  }),
  announcement: z.object({
    enabled: z.boolean(),
    text: z.string().max(200),
    background: z.string().min(4).max(30),
    textColor: z.string().min(4).max(30),
    icon: z.string().max(40).default(""),
    mode: z.enum(["static", "carousel", "marquee"]).default("static"),
    messages: z.array(z.string().max(200)).max(8).default([]),
    carouselSeconds: z.number().int().min(2).max(15).default(4),
    marqueeSeconds: z.number().int().min(8).max(40).default(18),
  }),
  freeShipping: z.object({
    enabled: z.boolean(),
    thresholdCents: z.number().int().min(0).max(10_000_000),
    progressMessage: z.string().max(200),
    successMessage: z.string().max(200),
    barColor: z.string().min(4).max(30),
  }),
  countdown: z.object({
    enabled: z.boolean(),
    endAt: z.string().datetime().nullable(),
    label: z.string().max(80),
    labelSize: z.number().int().min(10).max(28).default(11),
    valueSize: z.number().int().min(12).max(48).default(18),
    unitSize: z.number().int().min(8).max(20).default(10),
    background: z.string().min(4).max(30).default("#ffffff"),
    labelColor: z.string().min(4).max(30).default("#6b7280"),
    valueColor: z.string().min(4).max(30).default("#111111"),
    unitColor: z.string().min(4).max(30).default("#6b7280"),
    separatorColor: z.string().min(4).max(30).default("#9ca3af"),
  }),
  emptyState: z.object({
    message: z.string().max(160),
    ctaText: z.string().max(80),
    ctaUrl: z.string().max(300),
  }),
  checkout: z.object({
    buttonText: z.string().max(80),
    showSubtotal: z.boolean(),
    showDiscountCode: z.boolean().default(true),
    showPaymentIcons: z.boolean().default(true),
    showTrustBadges: z.boolean().default(false),
    trustBadgeText: z.string().max(120).default("Secure checkout"),
    showContinueShopping: z.boolean().default(false),
  }),
  upsell: z.object({
    enabled: z.boolean(),
    title: z.string().max(80),
    placement: z.enum(["below_items", "above_checkout", "footer"]),
    showImage: z.boolean().default(true),
    showPrice: z.boolean().default(true),
    showComparePrice: z.boolean().default(true),
    buttonText: z.string().max(40).default("Add"),
    soldOutText: z.string().max(40).default("Sold out"),
  }),
  discounts: z
    .object({
      enabled: z.boolean().default(false),
      label: z.string().max(80).default("Discounts"),
    })
    .default({ enabled: false, label: "Discounts" }),
  recommendations: z
    .object({
      enabled: z.boolean().default(false),
      title: z.string().max(80).default("Recommended for you"),
      limit: z.number().int().min(1).max(8).default(3),
    })
    .default({
      enabled: false,
      title: "Recommended for you",
      limit: 3,
    }),
  subscriptions: z
    .object({
      enabled: z.boolean().default(false),
      title: z.string().max(80).default("Subscribe and save"),
      buttonText: z.string().max(40).default("Upgrade"),
    })
    .default({
      enabled: false,
      title: "Subscribe and save",
      buttonText: "Upgrade",
    }),
  notes: z
    .object({
      enabled: z.boolean().default(false),
      label: z.string().max(80).default("Order note"),
      placeholder: z.string().max(120).default("Add a note to your order"),
    })
    .default({
      enabled: false,
      label: "Order note",
      placeholder: "Add a note to your order",
    }),
  addonBar: z
    .object({
      title: z.string().max(80).default("Add-ons"),
    })
    .default({ title: "Add-ons" }),
  express: z
    .object({
      enabled: z.boolean().default(false),
    })
    .default({ enabled: false }),
  modules: z.array(cartModuleSchema).min(1),
  display: cartDisplaySchema,
  stickyCart: stickyCartSchema,
  visibility: z.object({
    desktop: z.boolean(),
    mobile: z.boolean(),
  }),
  customCss: z.string().max(20_000).default(""),
  customHtml: z.string().max(10_000).default(""),
  publishedAt: z.string().datetime().nullable().optional(),
  behavior: z.object({
    openOnAddToCart: z.boolean(),
    showCartIconBadge: z.boolean(),
    replaceThemeCartDrawer: z.boolean(),
  }),
});

export type CartSettingsData = z.infer<typeof cartSettingsSchema>;
export type StickyCartSettings = z.infer<typeof stickyCartSchema>;

export const upsellCampaignSchema = z.object({
  name: z.string().min(1).max(120),
  type: z.enum(["manual", "product", "collection", "cart_value", "auto"]),
  status: z.enum(["draft", "active", "paused"]).default("draft"),
  priority: z.number().int().min(0).max(100).default(0),
  config: z.object({
    triggerProductIds: z.array(z.string()).optional(),
    triggerCollectionIds: z.array(z.string()).optional(),
    productIds: z.array(z.string()).optional(),
    variantIds: z.array(z.string()).optional(),
    collectionId: z.string().optional(),
    minCartValueCents: z.number().int().min(0).optional(),
    discountPercent: z.number().min(0).max(100).optional(),
    headline: z.string().max(120).optional(),
    displayTitle: z.string().max(120).optional(),
    buttonText: z.string().max(60).optional(),
    maxProducts: z.number().int().min(1).max(8).default(3),
  }),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
});

export type UpsellCampaignInput = z.infer<typeof upsellCampaignSchema>;

export const rewardCampaignSchema = z.object({
  name: z.string().min(1).max(120),
  type: z.enum(["free_shipping", "percentage", "fixed", "gift"]),
  status: z.enum(["draft", "active", "paused"]).default("draft"),
  thresholdCents: z.number().int().min(0).optional(),
  discountValue: z.number().min(0).optional(),
  config: z
    .object({
      message: z.string().max(200).optional(),
      progressMessage: z.string().max(200).optional(),
      unlockedMessage: z.string().max(200).optional(),
      icon: z.string().max(40).optional(),
      giftVariantId: z.string().optional(),
      giftProductId: z.string().optional(),
      sortOrder: z.number().int().min(0).max(100).optional(),
    })
    .optional(),
});

export type RewardCampaignInput = z.infer<typeof rewardCampaignSchema>;

export const freeGiftCampaignSchema = z.object({
  name: z.string().min(1).max(120),
  status: z.enum(["draft", "active", "paused"]).default("draft"),
  priority: z.number().int().min(0).max(100).default(0),
  giftProductId: z.string().min(1),
  giftVariantId: z.string().min(1),
  minCartAmountCents: z.number().int().min(0).default(0),
  requiredProductIds: z.array(z.string()).default([]),
  requiredCollectionIds: z.array(z.string()).default([]),
  maxGiftQuantity: z.number().int().min(1).max(10).default(1),
  autoAdd: z.boolean().default(true),
  autoRemove: z.boolean().default(true),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
});

export type FreeGiftCampaignInput = z.infer<typeof freeGiftCampaignSchema>;

export const productAddonSchema = z.object({
  name: z.string().min(1).max(120),
  type: z.enum([
    "gift_wrapping",
    "shipping_protection",
    "accessory",
    "warranty",
    "packaging",
  ]),
  status: z.enum(["draft", "active", "paused"]).default("draft"),
  productId: z.string().min(1),
  variantId: z.string().min(1),
  title: z.string().min(1).max(120),
  description: z.string().max(500).default(""),
  imageUrl: z.string().max(500).optional().nullable(),
  position: z.enum(["below_items", "above_checkout", "footer"]).default("below_items"),
  sortOrder: z.number().int().min(0).max(100).default(0),
});

export type ProductAddonInput = z.infer<typeof productAddonSchema>;

export const announcementSchema = z.object({
  title: z.string().min(1).max(120),
  message: z.string().min(1).max(300),
  backgroundColor: z.string().min(4).max(30),
  textColor: z.string().min(4).max(30),
  fontSize: z.number().int().min(10).max(24).default(13),
  icon: z.string().max(40).default(""),
  countdownEnabled: z.boolean().default(false),
  countdownEndAt: z.string().datetime().nullable().optional(),
  startsAt: z.string().datetime().nullable().optional(),
  endsAt: z.string().datetime().nullable().optional(),
  position: z.enum(["top", "below_header", "footer"]).default("top"),
  status: z.enum(["draft", "active", "paused"]).default("draft"),
  sortOrder: z.number().int().min(0).max(100).default(0),
});

export type AnnouncementInput = z.infer<typeof announcementSchema>;

export const analyticsEventSchema = z.object({
  type: z.enum([
    "cart_open",
    "add_to_cart",
    "upsell_impression",
    "upsell_click",
    "upsell_add",
    "checkout",
    "reward_unlock",
    "addon_add",
    "gift_add",
    "announcement_view",
  ]),
  payload: z.record(z.string(), z.unknown()).optional(),
  revenue: z.number().optional(),
});
