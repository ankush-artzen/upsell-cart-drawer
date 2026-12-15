"use client";

import { BlockStack, Checkbox, FormLayout, TextField } from "@shopify/polaris";
import ModuleList from "@/components/shared/ModuleList";
import SettingsSection from "@/components/shared/SettingsSection";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

export default function ModuleSettings({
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
  return (
    <BlockStack gap="400">
      <SettingsSection
        title="Module order"
        description="Drag to reorder modules in the cart drawer. Toggle visibility without deleting campaigns."
      >
        <ModuleList
          modules={settings.modules}
          onChange={(modules) => {
            const upsells = modules.find((mod) => mod.id === "upsells");
            const subtotal = modules.find((mod) => mod.id === "subtotal");
            updateMany({
              modules,
              upsell: {
                ...settings.upsell,
                enabled: upsells ? upsells.enabled : settings.upsell.enabled,
              },
              checkout: {
                ...settings.checkout,
                showSubtotal: subtotal
                  ? subtotal.enabled
                  : settings.checkout.showSubtotal,
              },
            });
          }}
        />
      </SettingsSection>

      <SettingsSection
        title="Module content"
        description="Configure announcement copy, rewards bar, upsells, and checkout extras."
      >
        <FormLayout>
          <Checkbox
            label="Announcement module content enabled"
            checked={settings.announcement.enabled}
            onChange={(v) =>
              update("announcement", {
                ...settings.announcement,
                enabled: v,
              })
            }
          />
          <TextField
            label="Announcement text"
            value={settings.announcement.text}
            onChange={(v) =>
              update("announcement", {
                ...settings.announcement,
                text: v,
              })
            }
            autoComplete="off"
          />
          <Checkbox
            label="Rewards / free shipping bar"
            checked={settings.freeShipping.enabled}
            onChange={(v) =>
              update("freeShipping", {
                ...settings.freeShipping,
                enabled: v,
              })
            }
            helpText="Thresholds and gift campaigns are managed on the Rewards and Free Gifts pages."
          />
          <TextField
            label="Free shipping threshold ($)"
            type="number"
            value={String((settings.freeShipping.thresholdCents / 100).toFixed(2))}
            onChange={(v) =>
              update("freeShipping", {
                ...settings.freeShipping,
                thresholdCents: Math.round(Number(v || 0) * 100),
              })
            }
            autoComplete="off"
          />
          <Checkbox
            label="Show discount code"
            checked={settings.checkout.showDiscountCode}
            onChange={(v) =>
              update("checkout", {
                ...settings.checkout,
                showDiscountCode: v,
              })
            }
          />
          <Checkbox
            label="Show subtotal"
            checked={settings.checkout.showSubtotal}
            onChange={(v) =>
              updateMany({
                checkout: { ...settings.checkout, showSubtotal: v },
                modules: settings.modules.map((mod) =>
                  mod.id === "subtotal" ? { ...mod, enabled: v } : mod,
                ),
              })
            }
          />
          <Checkbox
            label="Show payment icons"
            checked={settings.checkout.showPaymentIcons}
            onChange={(v) =>
              update("checkout", {
                ...settings.checkout,
                showPaymentIcons: v,
              })
            }
          />
          <Checkbox
            label="Show trust badges"
            checked={settings.checkout.showTrustBadges}
            onChange={(v) =>
              update("checkout", {
                ...settings.checkout,
                showTrustBadges: v,
              })
            }
          />
        </FormLayout>
      </SettingsSection>
    </BlockStack>
  );
}
