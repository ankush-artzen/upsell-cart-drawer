"use client";

import { FormLayout } from "@shopify/polaris";
import PixelField from "@/components/shared/PixelField";
import SettingsSection from "@/components/shared/SettingsSection";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

export default function LayoutSettings({
  settings,
  update,
}: {
  settings: CartSettingsData;
  update: <K extends keyof CartSettingsData>(
    key: K,
    value: CartSettingsData[K],
  ) => void;
}) {
  return (
    <SettingsSection
      title="Size & spacing"
      description="Fine-tune drawer width, padding, image size, and button shape."
    >
      <FormLayout>
        <PixelField
          label="Drawer width"
          value={settings.width}
          min={320}
          max={560}
          step={10}
          onChange={(v) => update("width", v)}
        />
        <PixelField
          label="Border radius"
          value={settings.design.borderRadius}
          min={0}
          max={48}
          onChange={(v) =>
            update("design", { ...settings.design, borderRadius: v })
          }
        />
        <PixelField
          label="Button border radius"
          value={settings.design.buttonBorderRadius}
          min={0}
          max={48}
          onChange={(v) =>
            update("design", {
              ...settings.design,
              buttonBorderRadius: v,
            })
          }
        />
        <PixelField
          label="Button height"
          value={settings.design.buttonHeight}
          min={32}
          max={72}
          onChange={(v) =>
            update("design", { ...settings.design, buttonHeight: v })
          }
        />
        <PixelField
          label="Product image size"
          value={settings.design.productImageSize}
          min={40}
          max={160}
          onChange={(v) =>
            update("design", {
              ...settings.design,
              productImageSize: v,
            })
          }
        />
        <PixelField
          label="Padding"
          value={settings.design.padding}
          min={4}
          max={48}
          onChange={(v) =>
            update("design", { ...settings.design, padding: v })
          }
        />
        <PixelField
          label="Item spacing"
          value={settings.design.spacing}
          min={0}
          max={40}
          onChange={(v) =>
            update("design", { ...settings.design, spacing: v })
          }
        />
      </FormLayout>
    </SettingsSection>
  );
}
