"use client";

import { FormLayout } from "@shopify/polaris";
import ColorField from "@/components/shared/ColorField";
import SettingsSection from "@/components/shared/SettingsSection";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

/** Color controls extracted for reuse; DesignSettings composes this section. */
export default function ColorSettings({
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
      title="Colors"
      description="Brand your cart with background, text, accent, and button colors."
    >
      <FormLayout>
        <ColorField
          label="Background"
          value={settings.colors.background}
          onChange={(v) =>
            update("colors", { ...settings.colors, background: v })
          }
        />
        <ColorField
          label="Text"
          value={settings.colors.text}
          onChange={(v) => update("colors", { ...settings.colors, text: v })}
        />
        <ColorField
          label="Primary / accent"
          value={settings.colors.accent}
          onChange={(v) => update("colors", { ...settings.colors, accent: v })}
        />
        <ColorField
          label="Button background"
          value={settings.colors.buttonBackground}
          onChange={(v) =>
            update("colors", { ...settings.colors, buttonBackground: v })
          }
        />
        <ColorField
          label="Button text"
          value={settings.colors.buttonText}
          onChange={(v) =>
            update("colors", { ...settings.colors, buttonText: v })
          }
        />
        <ColorField
          label="Muted text"
          value={settings.colors.muted}
          onChange={(v) => update("colors", { ...settings.colors, muted: v })}
        />
        <ColorField
          label="Border"
          value={settings.colors.border}
          onChange={(v) => update("colors", { ...settings.colors, border: v })}
        />
        <ColorField
          label="Design border color"
          value={settings.design.borderColor}
          onChange={(v) =>
            update("design", { ...settings.design, borderColor: v })
          }
        />
        <ColorField
          label="Announcement background"
          value={settings.announcement.background}
          onChange={(v) =>
            update("announcement", {
              ...settings.announcement,
              background: v,
            })
          }
        />
        <ColorField
          label="Announcement text"
          value={settings.announcement.textColor}
          onChange={(v) =>
            update("announcement", {
              ...settings.announcement,
              textColor: v,
            })
          }
        />
        <ColorField
          label="Rewards bar color"
          value={settings.freeShipping.barColor}
          onChange={(v) =>
            update("freeShipping", {
              ...settings.freeShipping,
              barColor: v,
            })
          }
        />
      </FormLayout>
    </SettingsSection>
  );
}
