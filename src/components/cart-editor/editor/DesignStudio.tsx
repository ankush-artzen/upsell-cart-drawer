"use client";

import {
  BlockStack,
  Checkbox,
  FormLayout,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import ColorField from "@/components/shared/ColorField";
import PixelField from "@/components/shared/PixelField";
import SettingsSection from "@/components/shared/SettingsSection";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

export default function DesignStudio({
  settings,
  update,
  updateMany,
}: {
  settings: CartSettingsData;
  update: <K extends keyof CartSettingsData>(
    key: K,
    value: CartSettingsData[K],
  ) => void;
  updateMany: (partial: Partial<CartSettingsData>) => void;
}) {
  const setCompare = (show: boolean) => {
    update("display", { ...settings.display, showComparePrice: show });
  };

  const setSubtotal = (show: boolean) => {
    updateMany({
      checkout: { ...settings.checkout, showSubtotal: show },
      modules: settings.modules.map((mod) =>
        mod.id === "subtotal" ? { ...mod, enabled: show } : mod,
      ),
    });
  };

  return (
    <BlockStack gap="400">
      <SettingsSection
        title="General"
        description="Choose what the default cart shows before you style each section."
      >
        <FormLayout>
          <Checkbox
            label="Inherit fonts from theme"
            checked={settings.typography.inheritTheme}
            onChange={(v) =>
              update("typography", {
                ...settings.typography,
                inheritTheme: v,
                fontFamily: v ? "inherit" : settings.typography.fontFamily,
              })
            }
          />
          {settings.typography.inheritTheme ? null : (
            <TextField
              label="Font family"
              value={
                settings.typography.fontFamily === "inherit"
                  ? ""
                  : settings.typography.fontFamily
              }
              onChange={(v) =>
                update("typography", {
                  ...settings.typography,
                  fontFamily: v || "inherit",
                })
              }
              autoComplete="off"
              helpText="A CSS font stack, for example Inter, system-ui, sans-serif."
            />
          )}
          <Checkbox
            label="Show strikethrough prices"
            checked={settings.display.showComparePrice}
            onChange={setCompare}
            helpText="Cross out the original price when an item is on sale."
          />
          <Checkbox
            label="Enable subtotal line"
            checked={settings.checkout.showSubtotal}
            onChange={setSubtotal}
          />
        </FormLayout>
      </SettingsSection>

      <SettingsSection title="Cart width">
        <FormLayout>
          <Select
            label="Desktop"
            options={[
              { label: "Default", value: "default" },
              { label: "Wide", value: "wide" },
              { label: "Custom", value: "custom" },
            ]}
            value={settings.design.desktopWidth}
            onChange={(v) => {
              const desktopWidth = v as CartSettingsData["design"]["desktopWidth"];
              updateMany({
                design: { ...settings.design, desktopWidth },
                width:
                  desktopWidth === "wide"
                    ? 520
                    : desktopWidth === "default"
                      ? 420
                      : settings.width,
              });
            }}
          />
          {settings.design.desktopWidth === "custom" ? (
            <PixelField
              label="Custom desktop width"
              value={settings.width}
              min={320}
              max={560}
              onChange={(v) => update("width", v)}
              helpText="320 px is the narrowest cart. 560 px is the widest."
            />
          ) : (
            <Text as="p" tone="subdued" variant="bodySm">
              {settings.design.desktopWidth === "wide"
                ? "Wide carts are 520 px."
                : "Default carts are 420 px."}
            </Text>
          )}
          <Select
            label="Mobile"
            options={[
              { label: "Full", value: "full" },
              { label: "Match desktop", value: "match" },
            ]}
            value={settings.design.mobileWidth}
            onChange={(v) =>
              update("design", {
                ...settings.design,
                mobileWidth: v as CartSettingsData["design"]["mobileWidth"],
              })
            }
          />
        </FormLayout>
      </SettingsSection>

      <SettingsSection title="Colors">
        <FormLayout>
          <ColorField
            label="Background color"
            value={settings.colors.background}
            onChange={(v) => update("colors", { ...settings.colors, background: v })}
          />
          <ColorField
            label="Cart accent color"
            value={settings.colors.accent}
            onChange={(v) => update("colors", { ...settings.colors, accent: v })}
          />
          <ColorField
            label="Cart text color"
            value={settings.colors.text}
            onChange={(v) => update("colors", { ...settings.colors, text: v })}
          />
          <ColorField
            label="Savings text color"
            value={settings.colors.savings}
            onChange={(v) => update("colors", { ...settings.colors, savings: v })}
          />
        </FormLayout>
      </SettingsSection>

      <SettingsSection title="Button settings">
        <FormLayout>
          <PixelField
            label="Corner radius"
            value={settings.design.buttonBorderRadius}
            min={0}
            max={48}
            onChange={(v) =>
              update("design", { ...settings.design, buttonBorderRadius: v })
            }
          />
          <ColorField
            label="Button color"
            value={settings.colors.buttonBackground}
            onChange={(v) =>
              update("colors", { ...settings.colors, buttonBackground: v })
            }
          />
          <ColorField
            label="Button text color"
            value={settings.colors.buttonText}
            onChange={(v) => update("colors", { ...settings.colors, buttonText: v })}
          />
          <ColorField
            label="Button text hover color"
            value={settings.colors.buttonHover}
            onChange={(v) => update("colors", { ...settings.colors, buttonHover: v })}
          />
          <Checkbox
            label="Show continue shopping"
            checked={settings.checkout.showContinueShopping}
            onChange={(v) =>
              update("checkout", { ...settings.checkout, showContinueShopping: v })
            }
            helpText="Shows under checkout when the cart has items, and in the empty cart."
          />
        </FormLayout>
      </SettingsSection>
    </BlockStack>
  );
}
