"use client";

import { useEffect, useState } from "react";
import { DEFAULT_CART_SETTINGS } from "@/lib/cart/defaults";
import StickyGlyph from "@/components/sticky-cart/StickyGlyph";
import CssText from "@/components/shared/CssText";
import type { CartSettingsData } from "@/lib/validations/cart-settings";
import styles from "./CartPreview.module.css";

const SAMPLE_ITEMS = [
  {
    title: "Organic Cotton Tee",
    variant: "Medium / Black",
    option: "",
    price: 3200,
    compare: 4800,
    qty: 1,
    thumb: "#c4b5a0",
  },
  {
    title: "Everyday Tote",
    variant: "Natural",
    option: "",
    price: 1600,
    compare: 0,
    qty: 1,
    thumb: "#94a3b8",
  },
];

const SAMPLE_UPSELLS = [
  {
    title: "Wool Beanie",
    price: 2400,
    compare: 0,
    thumb: "#c4a484",
    available: true,
  },
  {
    title: "Merino Socks",
    price: 1800,
    compare: 2400,
    thumb: "#6d6a7a",
    available: false,
  },
];

const SAMPLE_GIFT = {
  title: "Sample gift",
  thumb: "#86efac",
};

function bannerSlides(announcement: CartSettingsData["announcement"]) {
  const icon = announcement.icon?.trim();
  const prefix = icon ? `${icon} ` : "";
  const texts = [announcement.text, ...(announcement.messages || [])]
    .map((line) => line.trim())
    .filter(Boolean);
  const unique = texts.filter((line, index) => texts.indexOf(line) === index);
  return (unique.length ? unique : [announcement.text]).map((line) => `${prefix}${line}`);
}

function money(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

function moduleEnabled(
  settings: CartSettingsData,
  id: CartSettingsData["modules"][number]["id"],
) {
  return settings.modules.find((m) => m.id === id)?.enabled ?? true;
}

function formatCountdownParts(
  endAt: string | null | undefined,
  now: number,
) {
  const end = endAt ? new Date(endAt).getTime() : NaN;
  const remaining = Number.isFinite(end)
    ? Math.max(0, end - now)
    : 2 * 60 * 60 * 1000 + 14 * 60 * 1000 + 59 * 1000;
  const totalSeconds = Math.floor(remaining / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return {
    days: String(days).padStart(2, "0"),
    hours: String(hours).padStart(2, "0"),
    minutes: String(minutes).padStart(2, "0"),
    seconds: String(seconds).padStart(2, "0"),
    expired: Number.isFinite(end) && remaining <= 0,
  };
}

export type PreviewMode = {
  device: "desktop" | "mobile";
  cartState: "empty" | "populated" | "reward_unlocked";
};

export type PreviewDiscountOffer = {
  id: string;
  title: string;
  description: string;
  reward: string;
};

export default function CartPreview({
  settings: rawSettings,
  mode,
  compact = false,
  discountOffers = [],
}: {
  settings: CartSettingsData;
  mode: PreviewMode;
  compact?: boolean;
  discountOffers?: PreviewDiscountOffer[];
}) {
  // Defensive: older DB payloads may miss new nested keys
  const settings = {
    ...rawSettings,
    colors: rawSettings.colors || ({} as CartSettingsData["colors"]),
    design: rawSettings.design || ({} as CartSettingsData["design"]),
    typography: rawSettings.typography || ({} as CartSettingsData["typography"]),
    modules: rawSettings.modules || [],
    announcement: {
      ...DEFAULT_CART_SETTINGS.announcement,
      ...(rawSettings.announcement || {}),
    },
    countdown: {
      ...DEFAULT_CART_SETTINGS.countdown,
      ...(rawSettings.countdown || {}),
    },
    freeShipping: rawSettings.freeShipping || ({} as CartSettingsData["freeShipping"]),
    emptyState: rawSettings.emptyState || ({} as CartSettingsData["emptyState"]),
    checkout: rawSettings.checkout || ({} as CartSettingsData["checkout"]),
    upsell: {
      ...DEFAULT_CART_SETTINGS.upsell,
      ...(rawSettings.upsell || {}),
    },
    discounts: {
      ...DEFAULT_CART_SETTINGS.discounts,
      ...(rawSettings.discounts || {}),
    },
    recommendations: {
      ...DEFAULT_CART_SETTINGS.recommendations,
      ...(rawSettings.recommendations || {}),
    },
    subscriptions: {
      ...DEFAULT_CART_SETTINGS.subscriptions,
      ...(rawSettings.subscriptions || {}),
    },
    notes: {
      ...DEFAULT_CART_SETTINGS.notes,
      ...(rawSettings.notes || {}),
    },
    addonBar: {
      ...DEFAULT_CART_SETTINGS.addonBar,
      ...(rawSettings.addonBar || {}),
    },
    express: {
      ...DEFAULT_CART_SETTINGS.express,
      ...(rawSettings.express || {}),
    },
    stickyCart: rawSettings.stickyCart || ({} as CartSettingsData["stickyCart"]),
    display: {
      ...DEFAULT_CART_SETTINGS.display,
      ...(rawSettings.display || {}),
    },
  };
  const announcementIcon = settings.announcement.icon?.trim() || "";
  const bannerMode = settings.announcement.mode || "static";
  const slides = bannerSlides(settings.announcement);
  const [bannerSlide, setBannerSlide] = useState(0);
  useEffect(() => {
    setBannerSlide(0);
  }, [bannerMode, settings.announcement.text, (settings.announcement.messages || []).join("\n")]);
  useEffect(() => {
    if (bannerMode !== "carousel" || slides.length < 2) return;
    const ms = Math.max(2, settings.announcement.carouselSeconds || 4) * 1000;
    const timer = window.setInterval(() => {
      setBannerSlide((current) => (current + 1) % slides.length);
    }, ms);
    return () => window.clearInterval(timer);
  }, [
    bannerMode,
    slides.length,
    settings.announcement.carouselSeconds,
    slides.join("\n"),
  ]);
  const countdownActive = Boolean(settings.countdown?.enabled);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!countdownActive) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [countdownActive]);
  const countdownParts = formatCountdownParts(settings.countdown?.endAt, now);
  const items = mode.cartState === "empty" ? [] : SAMPLE_ITEMS;
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const threshold = settings.freeShipping.thresholdCents;
  const unlocked =
    mode.cartState === "reward_unlocked" ||
    (threshold > 0 && subtotal >= threshold);
  const effectiveSubtotal =
    mode.cartState === "reward_unlocked" ? Math.max(subtotal, threshold) : subtotal;
  const progress = threshold
    ? Math.min(100, Math.round((effectiveSubtotal / threshold) * 100))
    : 100;
  const remaining = Math.max(0, threshold - effectiveSubtotal);
  const desktopMode = settings.design.desktopWidth ?? "default";
  const desktopWidth =
    desktopMode === "wide" ? 520 : desktopMode === "custom" ? settings.width : 420;
  const width =
    mode.device === "mobile"
      ? (settings.design.mobileWidth ?? "full") === "full"
        ? 560
        : Math.min(desktopWidth, 360)
      : desktopWidth;

  const orderedModules = settings.modules;
  const display = settings.display;
  const itemCount = items.reduce((sum, item) => sum + item.qty, 0);
  const countLabel = (
    itemCount === 1 ? display.itemCountOne : display.itemCountOther
  ).replace("{{ count }}", String(itemCount));
  const lineOriginal = items.reduce(
    (sum, item) => sum + (item.compare || item.price) * item.qty,
    0,
  );
  const showSubtotal =
    moduleEnabled(settings, "subtotal") && settings.checkout.showSubtotal;
  const shownSubtotal =
    display.subtotalSource === "original" ? lineOriginal : effectiveSubtotal;
  const shownCompare =
    display.subtotalSource === "compare" && lineOriginal > effectiveSubtotal
      ? lineOriginal
      : 0;
  const showUpsells =
    moduleEnabled(settings, "upsells") &&
    settings.upsell.enabled &&
    items.length > 0;

  const upsellBlock = showUpsells ? (
    <div className={styles.upsellBlock}>
      <p className={styles.upsellHeading}>{settings.upsell.title}</p>
      <div className={styles.upsellList}>
        {SAMPLE_UPSELLS.map((product) => (
          <article
            key={product.title}
            className={`${styles.upsellCard}${
              settings.upsell.showImage ? "" : ` ${styles.upsellCardText}`
            }`}
          >
            {settings.upsell.showImage ? (
              <div
                className={styles.upsellMedia}
                style={{ background: product.thumb }}
              />
            ) : null}
            <div className={styles.upsellBody}>
              <strong>{product.title}</strong>
              {settings.upsell.showPrice ? (
                <p className={styles.upsellPrice}>
                  {money(product.price)}
                  {settings.upsell.showComparePrice && product.compare ? (
                    <s className={styles.compare}>{money(product.compare)}</s>
                  ) : null}
                </p>
              ) : null}
              <button
                type="button"
                className={styles.upsellAdd}
                disabled={!product.available}
              >
                {product.available
                  ? settings.upsell.buttonText || "Add"
                  : settings.upsell.soldOutText || "Sold out"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  ) : null;

  return (
    <div
      className={[
        styles.stage,
        mode.device === "mobile" ? styles.mobile : "",
        compact ? styles.compact : "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={{
        ["--upcart-bg" as string]: settings.colors.background,
        ["--upcart-text" as string]: settings.colors.text,
        ["--upcart-accent" as string]: settings.colors.accent,
        ["--upcart-btn-bg" as string]: settings.colors.buttonBackground,
        ["--upcart-btn-text" as string]: settings.colors.buttonText,
        ["--upcart-button-hover" as string]:
          settings.colors.buttonHover || settings.colors.buttonText,
        ["--upcart-savings" as string]: settings.colors.savings || "#16a34a",
        ["--upcart-muted" as string]: settings.colors.muted,
        ["--upcart-border" as string]: settings.design.borderColor || settings.colors.border,
        ["--upcart-width" as string]: `${width}px`,
        ["--upcart-heading" as string]: `${settings.typography.headingSize ?? 20}px`,
        ["--upcart-body" as string]: `${settings.typography.bodySize ?? 14}px`,
        ["--upcart-product-title" as string]: `${settings.typography.productTitleSize ?? 14}px`,
        ["--upcart-price" as string]: `${settings.typography.priceSize ?? 14}px`,
        ["--upcart-btn-size" as string]: `${settings.typography.buttonSize ?? 15}px`,
        ["--upcart-announce-size" as string]: `${settings.typography.announcementSize ?? 12}px`,
        ["--upcart-line-height" as string]: `${(settings.typography.lineHeight ?? 140) / 100}`,
        ["--upcart-font" as string]: settings.typography.inheritTheme
          ? "inherit"
          : settings.typography.fontFamily || "inherit",
        ["--upcart-bar" as string]: settings.freeShipping.barColor,
        ["--upcart-radius" as string]: `${settings.design.borderRadius ?? 0}px`,
        ["--upcart-pad" as string]: `${settings.design.padding ?? 16}px`,
        ["--upcart-spacing" as string]: `${settings.design.spacing ?? 12}px`,
        ["--upcart-img" as string]: `${settings.design.productImageSize ?? 64}px`,
        ["--upcart-btn-radius" as string]: `${settings.design.buttonBorderRadius ?? 8}px`,
        ["--upcart-btn-height" as string]: `${settings.design.buttonHeight ?? 48}px`,
        ["--upcart-close-bg" as string]: settings.display.useCustomCloseColors
          ? settings.display.closeBackground
          : "color-mix(in srgb, var(--upcart-text) 12%, var(--upcart-bg))",
        ["--upcart-close-color" as string]: settings.display.useCustomCloseColors
          ? settings.display.closeIconColor
          : "var(--upcart-text)",
        ["--upcart-subtotal-label-size" as string]: `${settings.display.subtotalLabelSize ?? 15}px`,
        ["--upcart-subtotal-size" as string]: `${settings.display.subtotalAmountSize ?? 17}px`,
        ["--upcart-subtotal-label-weight" as string]: String(
          settings.display.subtotalLabelWeight ?? 500,
        ),
        ["--upcart-subtotal-weight" as string]: String(
          settings.display.subtotalAmountWeight ?? 700,
        ),
        ["--upcart-subtotal-label-color" as string]: settings.display
          .useCustomSubtotalColors
          ? settings.display.subtotalLabelColor
          : "var(--upcart-text)",
        ["--upcart-subtotal-color" as string]: settings.display
          .useCustomSubtotalColors
          ? settings.display.subtotalAmountColor
          : "var(--upcart-text)",
        ["--upcart-compare-size" as string]: `${settings.display.compareSize ?? 12}px`,
        ["--upcart-strike-thickness" as string]: `${settings.display.strikeThickness ?? 1}px`,
        ["--upcart-compare-color" as string]: settings.display.useCustomStrikeColors
          ? settings.display.compareColor
          : "var(--upcart-muted)",
        ["--upcart-strike-color" as string]: settings.display.useCustomStrikeColors
          ? settings.display.strikeColor
          : "currentColor",
      }}
    >
      <div className={styles.storefront}>
        <div className={styles.storeHeader}>
          Storefront preview ({mode.device})
        </div>
        <div className={styles.storeBody} />
      </div>

      {settings.stickyCart.enabled ? (
        <button
          type="button"
          className={`${styles.sticky} ${styles[`sticky_${settings.stickyCart.position.replace("-", "_")}`] || styles.sticky_bottom_right} ${
            settings.stickyCart.buttonText ? styles.stickyLabeled : ""
          } upcart-sticky upcart-sticky--${settings.stickyCart.position || "bottom-right"}`}
          style={{
            ["--upcart-sticky-bg" as string]: settings.stickyCart.backgroundColor,
            ["--upcart-sticky-icon" as string]:
              settings.stickyCart.iconColor || settings.stickyCart.textColor,
            ["--upcart-sticky-qty-bg" as string]:
              settings.stickyCart.quantityBackgroundColor,
            ["--upcart-sticky-qty-text" as string]:
              settings.stickyCart.quantityTextColor,
            ["--upcart-sticky-radius" as string]: `${settings.stickyCart.borderRadius}px`,
          }}
        >
          <span className={styles.stickyIcons}>
            <StickyGlyph id={settings.stickyCart.icon} />
          </span>
          {settings.stickyCart.buttonText ? (
            <span>{settings.stickyCart.buttonText}</span>
          ) : null}
          {settings.stickyCart.showQuantityBadge && items.length > 0 ? (
            <span className={styles.badge}>{items.length}</span>
          ) : null}
        </button>
      ) : null}
      {settings.stickyCart.customCss ? (
        <CssText css={settings.stickyCart.customCss} />
      ) : null}

      <aside
        className={`${styles.drawer} ${
          settings.position === "left" ? styles.left : styles.right
        }`}
        aria-label="Cart drawer preview"
      >
        <div className={styles.headerFixed}>
          <div
            className={`${styles.headerCopy} ${
              settings.titleAlign === "center"
                ? styles.alignCenter
                : settings.titleAlign === "right"
                  ? styles.alignRight
                  : styles.alignLeft
            }`}
          >
            <h3>{settings.title}</h3>
            {display.showItemCount && itemCount > 0 ? (
              <p className={styles.count}>{countLabel}</p>
            ) : null}
          </div>
          {display.showCloseButton ? (
            <span
              className={
                display.closeStyle === "plain"
                  ? styles.closePlain
                  : styles.closeBtn
              }
              aria-hidden
            >
              <svg width="18" height="18" viewBox="0 0 18 18">
                <path
                  d="M4 4l10 10M14 4L4 14"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          ) : null}
        </div>
        <div className={styles.body}>
        {orderedModules.map((mod) => {
          if (!mod.enabled) return null;

          if (mod.id === "announcements") {
            const showBanner = settings.announcement.enabled;
            const showCountdown = Boolean(settings.countdown?.enabled);
            if (!showBanner && !showCountdown) return null;
            return (
              <div key={mod.id}>
                {showBanner ? (
                <div
                  className={`${styles.announcement}${
                    bannerMode === "marquee" ? ` ${styles.announcementMarquee}` : ""
                  }`}
                  style={{
                    background: settings.announcement.background,
                    color: settings.announcement.textColor,
                  }}
                >
                  {bannerMode === "marquee" ? (
                    <div
                      className={styles.marqueeTrack}
                      style={{
                        animationDuration: `${settings.announcement.marqueeSeconds || 18}s`,
                      }}
                    >
                      <span>{slides.join("   •   ")}</span>
                      <span>{slides.join("   •   ")}</span>
                    </div>
                  ) : (
                    <span
                      key={bannerMode === "carousel" ? bannerSlide : "static"}
                      className={bannerMode === "carousel" ? styles.carouselSlide : undefined}
                    >
                      {slides[bannerSlide % slides.length] ||
                        `${announcementIcon ? `${announcementIcon} ` : ""}${settings.announcement.text}`}
                    </span>
                  )}
                </div>
                ) : null}
                {showCountdown ? (
                  <div
                    className={`${styles.countdown}${
                      countdownParts.expired ? ` ${styles.countdownExpired}` : ""
                    }`}
                    style={{ background: settings.countdown.background }}
                  >
                    {settings.countdown.label ? (
                      <p
                        className={styles.countdownLabel}
                        style={{
                          color: settings.countdown.labelColor,
                          fontSize: `${settings.countdown.labelSize}px`,
                        }}
                      >
                        {settings.countdown.label}
                      </p>
                    ) : null}
                    {countdownParts.expired ? (
                      <p
                        className={styles.countdownExpiredText}
                        style={{
                          color: settings.countdown.valueColor,
                          fontSize: `${settings.countdown.valueSize}px`,
                        }}
                      >
                        Offer expired
                      </p>
                    ) : (
                      <div className={styles.countdownBlocks}>
                        <div className={styles.countdownBlock}>
                          <span
                            className={styles.countdownValue}
                            style={{
                              color: settings.countdown.valueColor,
                              fontSize: `${settings.countdown.valueSize}px`,
                            }}
                          >
                            {countdownParts.days}
                          </span>
                          <span
                            className={styles.countdownUnit}
                            style={{
                              color: settings.countdown.unitColor,
                              fontSize: `${settings.countdown.unitSize}px`,
                            }}
                          >
                            Days
                          </span>
                        </div>
                        <span
                          className={styles.countdownSep}
                          style={{
                            color: settings.countdown.separatorColor,
                            fontSize: `${settings.countdown.valueSize}px`,
                          }}
                          aria-hidden
                        >
                          :
                        </span>
                        <div className={styles.countdownBlock}>
                          <span
                            className={styles.countdownValue}
                            style={{
                              color: settings.countdown.valueColor,
                              fontSize: `${settings.countdown.valueSize}px`,
                            }}
                          >
                            {countdownParts.hours}
                          </span>
                          <span
                            className={styles.countdownUnit}
                            style={{
                              color: settings.countdown.unitColor,
                              fontSize: `${settings.countdown.unitSize}px`,
                            }}
                          >
                            Hrs
                          </span>
                        </div>
                        <span
                          className={styles.countdownSep}
                          style={{
                            color: settings.countdown.separatorColor,
                            fontSize: `${settings.countdown.valueSize}px`,
                          }}
                          aria-hidden
                        >
                          :
                        </span>
                        <div className={styles.countdownBlock}>
                          <span
                            className={styles.countdownValue}
                            style={{
                              color: settings.countdown.valueColor,
                              fontSize: `${settings.countdown.valueSize}px`,
                            }}
                          >
                            {countdownParts.minutes}
                          </span>
                          <span
                            className={styles.countdownUnit}
                            style={{
                              color: settings.countdown.unitColor,
                              fontSize: `${settings.countdown.unitSize}px`,
                            }}
                          >
                            Min
                          </span>
                        </div>
                        <span
                          className={styles.countdownSep}
                          style={{
                            color: settings.countdown.separatorColor,
                            fontSize: `${settings.countdown.valueSize}px`,
                          }}
                          aria-hidden
                        >
                          :
                        </span>
                        <div className={styles.countdownBlock}>
                          <span
                            className={styles.countdownValue}
                            style={{
                              color: settings.countdown.valueColor,
                              fontSize: `${settings.countdown.valueSize}px`,
                            }}
                          >
                            {countdownParts.seconds}
                          </span>
                          <span
                            className={styles.countdownUnit}
                            style={{
                              color: settings.countdown.unitColor,
                              fontSize: `${settings.countdown.unitSize}px`,
                            }}
                          >
                            Sec
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            );
          }

          if (mod.id === "rewards" && settings.freeShipping.enabled) {
            return (
              <div key={mod.id} className={styles.shipping}>
                <p>
                  {unlocked
                    ? settings.freeShipping.successMessage
                    : settings.freeShipping.progressMessage.replace(
                        /\{\{\s*remaining\s*\}\}/g,
                        money(remaining),
                      )}
                </p>
                <div className={styles.track}>
                  <div
                    className={styles.fill}
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            );
          }

          if (mod.id === "products") {
            return (
              <div key={mod.id} className={styles.items}>
                {items.length === 0 ? (
                  <div className={styles.empty}>
                    <p>{settings.emptyState.message}</p>
                    <button type="button" className={styles.linkish}>
                      {settings.emptyState.ctaText}
                    </button>
                  </div>
                ) : (
                  items.map((item) => (
                    <div
                      key={item.title}
                      className={`${styles.item}${
                        display.showProductImage ? "" : ` ${styles.itemNoImage}`
                      }`}
                    >
                      {display.showProductImage ? (
                        <div
                          className={styles.thumb}
                          style={{ background: item.thumb }}
                        />
                      ) : null}
                      <div className={styles.meta}>
                        <div className={styles.itemTop}>
                          {display.showProductTitle ? (
                            <strong>{item.title}</strong>
                          ) : (
                            <span />
                          )}
                          {display.showRemove ? (
                            <span className={styles.remove} aria-hidden>
                              ×
                            </span>
                          ) : null}
                        </div>
                        {display.showVariantTitle ? (
                          <span>{item.variant}</span>
                        ) : null}
                        {display.showOptions && item.option ? (
                          <span className={styles.option}>
                            {display.optionFormat === "value_only"
                              ? item.option.split(": ").pop()
                              : item.option}
                          </span>
                        ) : null}
                        <div className={styles.qtyRow}>
                          {display.showQuantity ? (
                            <span className={styles.qty}>− {item.qty} +</span>
                          ) : (
                            <span />
                          )}
                          {display.showLinePrice ? (
                            <span className={styles.price}>
                              {display.showComparePrice && item.compare > item.price ? (
                                <>
                                  <s className={styles.compare}>
                                    {money(item.compare)}
                                  </s>
                                  <span className={styles.save}>
                                    Save {money(item.compare - item.price)}
                                  </span>
                                </>
                              ) : null}
                              {money(item.price)}
                            </span>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            );
          }

          if (mod.id === "upsells") {
            const place = settings.upsell.placement;
            const checkoutOn = moduleEnabled(settings, "checkout");
            const inline = place === "below_items" || !checkoutOn;
            if (!showUpsells || !inline) return null;
            return <div key={mod.id}>{upsellBlock}</div>;
          }

          if (mod.id === "free_gifts" && items.length) {
            return (
              <div key={mod.id} className={styles.upsell}>
                <p>Free gift</p>
                <div className={styles.upsellCard}>
                  <div
                    className={styles.thumb}
                    style={{ background: SAMPLE_GIFT.thumb }}
                  />
                  <div>
                    <strong>{SAMPLE_GIFT.title}</strong>
                    <div className={styles.qtyRow}>
                      <span>Free</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          if (mod.id === "discounts" && settings.discounts.enabled && items.length) {
            const offers = discountOffers.length
              ? discountOffers
              : [
                  {
                    id: "sample",
                    title: "Offer",
                    description: "A discount added for this cart",
                    reward: "−" + money(400),
                  },
                ];
            return (
              <div key={mod.id} className={styles.offers}>
                <p className={styles.offersLabel}>
                  {settings.discounts.label || "Discounts"}
                </p>
                {offers.map((offer) => (
                  <div key={offer.id} className={styles.offer}>
                    <div>
                      <strong>{offer.title}</strong>
                      {offer.description ? <p>{offer.description}</p> : null}
                    </div>
                    <span className={styles.offerReward}>{offer.reward}</span>
                  </div>
                ))}
              </div>
            );
          }

          if (
            mod.id === "recommendations" &&
            settings.recommendations.enabled &&
            items.length
          ) {
            return (
              <div key={mod.id} className={styles.upsell}>
                <p>{settings.recommendations.title || "Recommended for you"}</p>
                <div className={styles.upsellCard}>
                  <div className={styles.thumb} style={{ background: "#b7c4b1" }} />
                  <div>
                    <strong>Recommended product</strong>
                    <div className={styles.qtyRow}>
                      <span>{money(2200)}</span>
                      <button type="button" className={styles.upsellAdd}>
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          }

          if (
            mod.id === "subscriptions" &&
            settings.subscriptions.enabled &&
            items.length
          ) {
            return (
              <div key={mod.id} className={styles.subscribe}>
                <p>{settings.subscriptions.title}</p>
                <button type="button" className={styles.upsellAdd}>
                  {settings.subscriptions.buttonText || "Upgrade"}
                </button>
              </div>
            );
          }

          if (mod.id === "addons" && items.length) {
            return (
              <div key={mod.id} className={styles.upsell}>
                <p>{settings.addonBar.title || "Add-ons"}</p>
                <label className={styles.addonRow}>
                  <input type="checkbox" readOnly /> Gift wrapping — $4.00
                </label>
              </div>
            );
          }

          if (mod.id === "notes" && settings.notes.enabled && items.length) {
            return (
              <div key={mod.id} className={styles.footer}>
                <label className={styles.noteLabel}>
                  {settings.notes.label}
                  <textarea
                    readOnly
                    rows={2}
                    placeholder={settings.notes.placeholder}
                  />
                </label>
              </div>
            );
          }

          if (mod.id === "discount_code" && moduleEnabled(settings, "discount_code")) {
            return (
              <div key={mod.id} className={styles.footer}>
                <input
                  className={styles.discount}
                  readOnly
                  placeholder="Discount code"
                />
              </div>
            );
          }

          if (mod.id === "subtotal" && showSubtotal) {
            return (
              <div key={mod.id} className={styles.footer}>
                <div className={styles.subtotal}>
                  <span>{display.subtotalLabel || "Subtotal"}</span>
                  <strong>
                    {shownCompare ? (
                      <s className={styles.compare}>{money(shownCompare)}</s>
                    ) : null}
                    {money(shownSubtotal)}
                  </strong>
                </div>
              </div>
            );
          }

          if (mod.id === "checkout") {
            return (
              <div key={mod.id}>
                {showUpsells && settings.upsell.placement === "above_checkout"
                  ? upsellBlock
                  : null}
                <div className={styles.footer}>
                  {showUpsells && settings.upsell.placement === "footer"
                    ? upsellBlock
                    : null}
                  <button type="button" className={styles.checkout}>
                    {settings.checkout.buttonText}
                    {showSubtotal ? ` · ${money(shownSubtotal)}` : ""}
                  </button>
                  {settings.checkout.showContinueShopping ? (
                    <button type="button" className={styles.continueLink}>
                      {settings.emptyState.ctaText || "Continue shopping"}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          }

          if (mod.id === "express" && settings.express.enabled && items.length) {
            return (
              <div key={mod.id} className={styles.expressRow}>
                <span>Shop Pay</span>
                <span>PayPal</span>
                <span>Apple Pay</span>
                <span>Google Pay</span>
              </div>
            );
          }

          if (mod.id === "payment_icons" && settings.checkout.showPaymentIcons) {
            return (
              <div key={mod.id} className={styles.paymentIcons}>
                Visa · Mastercard · PayPal · Shop Pay
              </div>
            );
          }

          if (mod.id === "trust_badges" && settings.checkout.showTrustBadges) {
            return (
              <div key={mod.id} className={styles.trust}>
                {settings.checkout.trustBadgeText}
              </div>
            );
          }

          return null;
        })}
        </div>
      </aside>
    </div>
  );
}
