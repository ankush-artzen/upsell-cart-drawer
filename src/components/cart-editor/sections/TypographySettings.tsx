"use client";

import { FormLayout, Select, TextField } from "@shopify/polaris";
import PixelField from "@/components/shared/PixelField";
import SettingsSection from "@/components/shared/SettingsSection";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

const FONT_OPTIONS = [
  { label: "Theme default (inherit)", value: "inherit" },
  {
    label: "System UI",
    value: "system-ui, -apple-system, Segoe UI, sans-serif",
  },
  { label: "Arial / Helvetica", value: "Arial, Helvetica, sans-serif" },
  { label: "Verdana", value: "Verdana, Geneva, sans-serif" },
  { label: "Trebuchet MS", value: "'Trebuchet MS', sans-serif" },
  { label: "Georgia (serif)", value: "Georgia, 'Times New Roman', serif" },
  {
    label: "Times New Roman",
    value: "'Times New Roman', Times, serif",
  },
  {
    label: "Courier New (mono)",
    value: "'Courier New', Courier, monospace",
  },
];

export default function TypographySettings({
  settings,
  update,
}: {
  settings: CartSettingsData;
  update: <K extends keyof CartSettingsData>(
    key: K,
    value: CartSettingsData[K],
  ) => void;
}) {
  const fontValue = FONT_OPTIONS.some(
    (o) => o.value === settings.typography.fontFamily,
  )
    ? settings.typography.fontFamily
    : "inherit";

  return (
    <SettingsSection
      title="Typography"
      description="Choose fonts and type sizes for titles, products, and buttons."
    >
      <FormLayout>
        <Select
          label="Font family"
          options={FONT_OPTIONS}
          value={fontValue}
          onChange={(v) =>
            update("typography", {
              ...settings.typography,
              fontFamily: v,
            })
          }
        />
        <TextField
          label="Custom font family CSS"
          value={settings.typography.fontFamily}
          onChange={(v) =>
            update("typography", {
              ...settings.typography,
              fontFamily: v,
            })
          }
          autoComplete="off"
          helpText="Optional: paste any CSS font-family value. Save and publish to apply on the storefront."
        />
        <PixelField
          label="Cart title size"
          value={settings.typography.headingSize}
          min={12}
          max={48}
          onChange={(v) =>
            update("typography", {
              ...settings.typography,
              headingSize: v,
            })
          }
        />
        <PixelField
          label="Body text size"
          value={settings.typography.bodySize}
          min={10}
          max={28}
          onChange={(v) =>
            update("typography", {
              ...settings.typography,
              bodySize: v,
            })
          }
        />
        <PixelField
          label="Product title size"
          value={settings.typography.productTitleSize}
          min={10}
          max={28}
          onChange={(v) =>
            update("typography", {
              ...settings.typography,
              productTitleSize: v,
            })
          }
        />
        <PixelField
          label="Price text size"
          value={settings.typography.priceSize}
          min={10}
          max={28}
          onChange={(v) =>
            update("typography", {
              ...settings.typography,
              priceSize: v,
            })
          }
        />
        <PixelField
          label="Button text size"
          value={settings.typography.buttonSize}
          min={12}
          max={28}
          onChange={(v) =>
            update("typography", {
              ...settings.typography,
              buttonSize: v,
            })
          }
        />
        <PixelField
          label="Announcement text size"
          value={settings.typography.announcementSize}
          min={10}
          max={24}
          onChange={(v) =>
            update("typography", {
              ...settings.typography,
              announcementSize: v,
            })
          }
        />
        <PixelField
          label="Line height (%)"
          value={settings.typography.lineHeight}
          min={100}
          max={200}
          step={5}
          onChange={(v) =>
            update("typography", {
              ...settings.typography,
              lineHeight: v,
            })
          }
          helpText="140 = 1.4 line height"
        />
      </FormLayout>
    </SettingsSection>
  );
}
