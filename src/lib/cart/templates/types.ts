import type { CartSettingsData } from "@/lib/validations/cart-settings";

export type TemplateFilterCategory =
  | "all"
  | "minimal"
  | "fashion"
  | "premium"
  | "beauty"
  | "technology"
  | "conversion";

export type TemplateTag =
  | "minimal"
  | "fashion"
  | "premium"
  | "beauty"
  | "technology"
  | "conversion"
  | "organic"
  | "rewards";

/** Appearance-only slice applied by templates — never touches campaign data. */
export type TemplateAppearance = {
  width: CartSettingsData["width"];
  colors: Omit<CartSettingsData["colors"], "savings" | "buttonHover"> &
    Partial<Pick<CartSettingsData["colors"], "savings" | "buttonHover">>;
  typography: Omit<CartSettingsData["typography"], "inheritTheme"> &
    Partial<Pick<CartSettingsData["typography"], "inheritTheme">>;
  design: Omit<CartSettingsData["design"], "desktopWidth" | "mobileWidth"> &
    Partial<Pick<CartSettingsData["design"], "desktopWidth" | "mobileWidth">>;
  announcement: Pick<
    CartSettingsData["announcement"],
    "background" | "textColor"
  > & {
    enabled?: boolean;
    text?: string;
  };
  freeShipping: Pick<CartSettingsData["freeShipping"], "barColor"> & {
    enabled?: boolean;
  };
  checkout: Partial<
    Pick<
      CartSettingsData["checkout"],
      | "buttonText"
      | "showSubtotal"
      | "showDiscountCode"
      | "showPaymentIcons"
      | "showTrustBadges"
      | "trustBadgeText"
    >
  >;
  upsell: Partial<Pick<CartSettingsData["upsell"], "enabled" | "title">>;
  stickyCart: Partial<
    Pick<
      CartSettingsData["stickyCart"],
      "backgroundColor" | "textColor" | "borderRadius"
    >
  >;
};

export type TemplateModuleOverride = {
  id: CartSettingsData["modules"][number]["id"];
  enabled: boolean;
};

export type CartTemplate = {
  id: string;
  name: string;
  description: string;
  tags: TemplateTag[];
  recommendedFor: string;
  /** Color swatches shown on the gallery card */
  palette: string[];
  appearance: TemplateAppearance;
  /**
   * Optional module visibility / order hints.
   * Only applied when the merchant confirms module changes.
   */
  moduleOverrides?: TemplateModuleOverride[];
  /** Human-readable summary of optional module changes */
  moduleChangeNotes?: string[];
};

export type ApplyTemplateOptions = {
  /** When true, also apply moduleOverrides (after merchant confirmation). */
  applyModuleChanges?: boolean;
};
