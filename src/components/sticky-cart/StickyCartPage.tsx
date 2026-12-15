"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  Checkbox,
  Collapsible,
  FormLayout,
  Layout,
  Page,
  RangeSlider,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import ColorField from "@/components/shared/ColorField";
import CssText from "@/components/shared/CssText";
import PageLoading from "@/components/shared/PageLoading";
import StickyGlyph from "@/components/sticky-cart/StickyGlyph";
import { apiFetch } from "@/lib/client/api";
import { DEFAULT_CART_SETTINGS } from "@/lib/cart/defaults";
import {
  CART_ICON_OPTIONS,
  OPTIONAL_STICKY_ICONS,
  STICKY_CSS_CLASSES,
} from "@/lib/cart/sticky-icons";
import { normalizeCartSettings } from "@/lib/cart/normalize";
import {
  useAppBridgeSaveBar,
  useUnsavedChanges,
} from "@/lib/client/hooks";
import type {
  CartSettingsData,
  StickyCartSettings,
} from "@/lib/validations/cart-settings";
import styles from "./StickyCart.module.css";

const POSITIONS: { label: string; value: StickyCartSettings["position"] }[] = [
  { label: "Bottom Right", value: "bottom-right" },
  { label: "Bottom Left", value: "bottom-left" },
  { label: "Top Right", value: "top-right" },
  { label: "Top Left", value: "top-left" },
];

const DEVICES: { label: string; value: StickyCartSettings["devices"] }[] = [
  { label: "Show on all devices", value: "all" },
  { label: "Desktop only", value: "desktop" },
  { label: "Mobile only", value: "mobile" },
];

function tokenAtCaret(text: string, caret: number) {
  const match = text.slice(0, caret).match(/(\.[A-Za-z0-9_-]*)$/);
  return match ? match[1] : null;
}

function StickyCssField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [guideOpen, setGuideOpen] = useState(false);

  const matches = useMemo(
    () =>
      STICKY_CSS_CLASSES.filter((item) =>
        item.name.toLowerCase().startsWith(query.toLowerCase()),
      ),
    [query],
  );

  const syncSuggestions = (next: string, caret: number) => {
    const token = tokenAtCaret(next, caret);
    if (!token) {
      setOpen(false);
      return;
    }
    setQuery(token);
    setActive(0);
    setOpen(true);
  };

  const insertClass = (className: string) => {
    const el = inputRef.current;
    const caret = el?.selectionStart ?? value.length;
    const token = tokenAtCaret(value, caret);
    if (!token) return;
    const start = caret - token.length;
    const next = value.slice(0, start) + className + value.slice(caret);
    onChange(next);
    setOpen(false);
    requestAnimationFrame(() => {
      el?.focus();
      const pos = start + className.length;
      el?.setSelectionRange(pos, pos);
    });
  };

  return (
    <BlockStack gap="200">
      <Text as="p" tone="subdued" variant="bodySm">
        Start by typing a dot &quot;.&quot; to see a list of all available CSS
        classes, or view the Custom CSS guide.
      </Text>
      <Button variant="plain" onClick={() => setGuideOpen((current) => !current)}>
        {guideOpen ? "Hide Custom CSS guide" : "View Custom CSS guide"}
      </Button>
      <Collapsible open={guideOpen} id="sticky-css-guide">
        <div className={styles.guide}>
          <p>
            Target the floating button and its parts. Example:
          </p>
          <pre>{`.upcart-sticky {
  box-shadow: 0 12px 28px rgba(242, 36, 36, 0.35);
}
.upcart-sticky__badge {
  font-weight: 700;
}`}</pre>
          <p>
            Classes:{" "}
            {STICKY_CSS_CLASSES.map((item) => item.name).join(", ")}
          </p>
        </div>
      </Collapsible>
      <div className={styles.cssField}>
        {open && matches.length > 0 ? (
          <ul className={styles.suggestions} role="listbox">
            {matches.map((item, index) => (
              <li key={item.name}>
                <button
                  type="button"
                  className={`${styles.suggestion} ${
                    index === active ? styles.suggestionActive : ""
                  }`}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    insertClass(item.name);
                  }}
                >
                  <code>{item.name}</code>
                  <span>{item.hint}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <textarea
          ref={inputRef}
          className={styles.cssInput}
          value={value}
          spellCheck={false}
          aria-label="Custom CSS"
          placeholder='.upcart-sticky { }'
          onChange={(event) => {
            const next = event.target.value;
            onChange(next);
            syncSuggestions(next, event.target.selectionStart ?? next.length);
          }}
          onKeyDown={(event) => {
            if (!open || matches.length === 0) return;
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((index) => (index + 1) % matches.length);
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => (index - 1 + matches.length) % matches.length);
            } else if (event.key === "Enter" || event.key === "Tab") {
              event.preventDefault();
              insertClass(matches[active]?.name || matches[0].name);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          onBlur={() => setOpen(false)}
          onClick={(event) =>
            syncSuggestions(value, event.currentTarget.selectionStart ?? value.length)
          }
        />
      </div>
    </BlockStack>
  );
}

export default function StickyCartPage() {
  const [settings, setSettings] = useState<CartSettingsData>(DEFAULT_CART_SETTINGS);
  const [saved, setSaved] = useState<CartSettingsData>(DEFAULT_CART_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const dirty = useUnsavedChanges(settings.stickyCart, saved.stickyCart);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ settings: CartSettingsData }>(
        "/api/cart-settings",
      );
      const normalized = normalizeCartSettings(data.settings);
      setSettings(normalized);
      setSaved(normalized);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateSticky = (patch: Partial<StickyCartSettings>) => {
    setSettings((prev) => ({
      ...prev,
      stickyCart: { ...prev.stickyCart, ...patch },
    }));
  };

  const save = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      const data = await apiFetch<{ settings: CartSettingsData }>(
        "/api/cart-settings",
        {
          method: "PUT",
          body: JSON.stringify({ settings }),
        },
      );
      const normalized = normalizeCartSettings(data.settings);
      setSettings(normalized);
      setSaved(normalized);
      setMessage("Sticky cart settings saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }, [settings]);

  useAppBridgeSaveBar({
    dirty,
    saving,
    onSave: save,
    onDiscard: () => setSettings(saved),
  });

  const sticky = settings.stickyCart;
  const deviceNote =
    sticky.devices === "desktop"
      ? "Visible on desktop only."
      : sticky.devices === "mobile"
        ? "Visible on mobile only."
        : "Visible on desktop and mobile.";

  if (loading) {
    return <PageLoading title="Sticky cart" cards={2} />;
  }

  const positionClass = `upcart-sticky--${sticky.position}`;
  const deviceClass =
    sticky.devices === "desktop"
      ? "upcart-sticky--desktop-only"
      : sticky.devices === "mobile"
        ? "upcart-sticky--mobile-only"
        : "";
  const showLabel = Boolean(sticky.buttonText) || sticky.showSubtotal;
  const previewLabel = sticky.showSubtotal
    ? `${sticky.buttonText || "Cart"} · $60.00`
    : sticky.buttonText;

  return (
    <Page
      title="Sticky cart"
      subtitle="Show a floating cart button so shoppers can reopen the drawer from any page."
      primaryAction={{
        content: "Save",
        onAction: save,
        loading: saving,
        disabled: !dirty,
      }}
    >
      <Layout>
        {message ? (
          <Layout.Section>
            <Banner tone="success" onDismiss={() => setMessage(null)}>
              <p>{message}</p>
            </Banner>
          </Layout.Section>
        ) : null}
        {error ? (
          <Layout.Section>
            <Banner tone="critical" onDismiss={() => setError(null)}>
              <p>{error}</p>
            </Banner>
          </Layout.Section>
        ) : null}

        <Layout.Section>
          <BlockStack gap="400">
            <div className={styles.workspace}>
              <BlockStack gap="400">
            <Card>
              <Checkbox
                label="Sticky cart button enabled"
                checked={sticky.enabled}
                onChange={(enabled) => updateSticky({ enabled })}
              />
            </Card>

            <Card>
              <BlockStack gap="300">
                <BlockStack gap="100">
                  <Text as="h2" variant="headingMd">
                    Button design settings
                  </Text>
                  <Text as="p" tone="subdued">
                    Perfect your sticky cart design. Scroll this panel to keep
                    the preview in view.
                  </Text>
                </BlockStack>

                <div className={styles.designScroll}>
                <BlockStack gap="400">
                <BlockStack gap="200">
                  <Text as="h3" variant="headingSm">
                    Cart icon
                  </Text>
                  <Text as="p" tone="subdued" variant="bodySm">
                    Apply one icon at a time. The button shows only the icon
                    you select.
                  </Text>
                  <div className={styles.iconGrid}>
                    {CART_ICON_OPTIONS.map((option) => {
                      const selected = sticky.icon === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className={`${styles.iconCard} ${
                            selected ? styles.iconCardActive : ""
                          }`}
                          aria-pressed={selected}
                          onClick={() => updateSticky({ icon: option.id })}
                        >
                          <span
                            className={styles.iconSwatch}
                            style={{
                              background: sticky.backgroundColor,
                              color: sticky.iconColor,
                              borderRadius: sticky.borderRadius,
                            }}
                          >
                            <StickyGlyph id={option.id} />
                          </span>
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </BlockStack>

                <BlockStack gap="200">
                  <Text as="h3" variant="headingSm">
                    Other icons
                  </Text>
                  <Text as="p" tone="subdued" variant="bodySm">
                    These replace the cart icon. Only one icon can be applied.
                  </Text>
                  <div className={styles.optionalGrid}>
                    {OPTIONAL_STICKY_ICONS.map((option) => {
                      const selected = sticky.icon === option.id;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          className={`${styles.optionalCard} ${
                            selected ? styles.optionalCardActive : ""
                          }`}
                          aria-pressed={selected}
                          onClick={() => updateSticky({ icon: option.id })}
                        >
                          <span
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: 18,
                              display: "grid",
                              placeItems: "center",
                              background: selected
                                ? sticky.backgroundColor
                                : "#f6f6f7",
                              color: selected ? sticky.iconColor : "#202223",
                            }}
                          >
                            <StickyGlyph id={option.id} size={18} />
                          </span>
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </BlockStack>

                <div className={styles.colorGrid}>
                  <ColorField
                    label="Background color"
                    value={sticky.backgroundColor}
                    onChange={(backgroundColor) => updateSticky({ backgroundColor })}
                  />
                  <ColorField
                    label="Icon color"
                    value={sticky.iconColor}
                    onChange={(iconColor) =>
                      updateSticky({ iconColor, textColor: iconColor })
                    }
                  />
                  <ColorField
                    label="Quantity background color"
                    value={sticky.quantityBackgroundColor}
                    onChange={(quantityBackgroundColor) =>
                      updateSticky({ quantityBackgroundColor })
                    }
                  />
                  <ColorField
                    label="Quantity text color"
                    value={sticky.quantityTextColor}
                    onChange={(quantityTextColor) =>
                      updateSticky({ quantityTextColor })
                    }
                  />
                </div>

                <FormLayout>
                  <Select
                    label="Sticky cart position"
                    options={POSITIONS}
                    value={sticky.position}
                    onChange={(position) =>
                      updateSticky({
                        position: position as StickyCartSettings["position"],
                      })
                    }
                  />
                  <TextField
                    label="Button label"
                    value={sticky.buttonText}
                    onChange={(buttonText) => updateSticky({ buttonText })}
                    autoComplete="off"
                    helpText="Optional. Leave blank for an icon-only button."
                  />
                  <Checkbox
                    label="Show quantity badge"
                    checked={sticky.showQuantityBadge}
                    onChange={(showQuantityBadge) =>
                      updateSticky({ showQuantityBadge })
                    }
                  />
                  <Checkbox
                    label="Show cart subtotal"
                    checked={sticky.showSubtotal}
                    onChange={(showSubtotal) => updateSticky({ showSubtotal })}
                  />
                  <RangeSlider
                    label={`Border radius (${sticky.borderRadius}px)`}
                    min={0}
                    max={48}
                    value={sticky.borderRadius}
                    onChange={(value) =>
                      updateSticky({ borderRadius: Number(value) })
                    }
                  />
                </FormLayout>
                </BlockStack>
                </div>
              </BlockStack>
            </Card>
              </BlockStack>

              <div className={styles.previewWrap}>
            <Card>
              <BlockStack gap="300">
                <Text as="h3" variant="headingSm">
                  Preview
                </Text>
                <div className={`${styles.stage} stickyStage`}>
                  <span className={styles.stageLabel}>Your store</span>
                  <style>{`
                    .upcart-sticky {
                      border: 0;
                      min-width: 56px;
                      min-height: 56px;
                      padding: 0 12px;
                      display: inline-flex;
                      align-items: center;
                      justify-content: center;
                      gap: 8px;
                      font-weight: 600;
                      line-height: 1;
                      cursor: pointer;
                      box-shadow: 0 10px 24px rgba(0, 0, 0, 0.2);
                      background: var(--upcart-sticky-bg, #f22424);
                      color: var(--upcart-sticky-icon, #ffffff);
                      border-radius: var(--upcart-sticky-radius, 28px);
                    }
                    .upcart-sticky--labeled { padding: 12px 16px; }
                    .upcart-sticky__icon,
                    .upcart-sticky__optional {
                      width: 24px;
                      height: 24px;
                      display: inline-flex;
                    }
                    .upcart-sticky__badge {
                      min-width: 20px;
                      height: 20px;
                      padding: 0 5px;
                      border-radius: 999px;
                      background: var(--upcart-sticky-qty-bg, #e42626);
                      color: var(--upcart-sticky-qty-text, #ffffff);
                      font-size: 12px;
                      font-weight: 700;
                      display: inline-flex;
                      align-items: center;
                      justify-content: center;
                    }
                    .stickyStage .upcart-sticky { position: absolute; z-index: 2; }
                    .stickyStage .upcart-sticky--bottom-right { right: 20px; bottom: 20px; }
                    .stickyStage .upcart-sticky--bottom-left { left: 20px; bottom: 20px; }
                    .stickyStage .upcart-sticky--top-right { right: 20px; top: 72px; }
                    .stickyStage .upcart-sticky--top-left { left: 20px; top: 72px; }
                    .stickyStage .upcart-sticky__badge { position: absolute; top: -6px; right: -6px; }
                    .stickyStage .upcart-sticky--labeled .upcart-sticky__badge { position: static; }
                  `}</style>
                  <CssText css={sticky.customCss} />
                  {sticky.enabled ? (
                    <button
                      type="button"
                      className={`upcart-sticky ${positionClass} ${deviceClass} ${
                        showLabel ? "upcart-sticky--labeled" : ""
                      }`}
                      style={{
                        ["--upcart-sticky-bg" as string]: sticky.backgroundColor,
                        ["--upcart-sticky-icon" as string]: sticky.iconColor,
                        ["--upcart-sticky-qty-bg" as string]:
                          sticky.quantityBackgroundColor,
                        ["--upcart-sticky-qty-text" as string]:
                          sticky.quantityTextColor,
                        ["--upcart-sticky-radius" as string]: `${sticky.borderRadius}px`,
                      }}
                    >
                      <span className="upcart-sticky__icon">
                        <StickyGlyph id={sticky.icon} />
                      </span>
                      {showLabel ? (
                        <span className="upcart-sticky__label">{previewLabel}</span>
                      ) : null}
                      {sticky.showQuantityBadge ? (
                        <span className="upcart-sticky__badge">1</span>
                      ) : null}
                    </button>
                  ) : (
                    <div className={styles.disabledNote}>
                      Sticky cart is disabled.
                    </div>
                  )}
                </div>
                <Text as="p" tone="subdued" variant="bodySm">
                  {deviceNote} Quantity badge shows the item count. Bottom right
                  is the default corner.
                </Text>
              </BlockStack>
            </Card>
              </div>
            </div>

            <Card>
              <BlockStack gap="300">
                <BlockStack gap="100">
                  <Text as="h2" variant="headingMd">
                    Device settings
                  </Text>
                  <Text as="p" tone="subdued">
                    Choose where the floating button is visible.
                  </Text>
                </BlockStack>
                <Select
                  label="Device settings"
                  options={DEVICES}
                  value={sticky.devices}
                  onChange={(devices) => {
                    const next = devices as StickyCartSettings["devices"];
                    updateSticky({
                      devices: next,
                      showDesktop: next !== "mobile",
                      showMobile: next !== "desktop",
                    });
                  }}
                />
              </BlockStack>
            </Card>

            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Custom CSS
                </Text>
                <StickyCssField
                  value={sticky.customCss}
                  onChange={(customCss) => updateSticky({ customCss })}
                />
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
