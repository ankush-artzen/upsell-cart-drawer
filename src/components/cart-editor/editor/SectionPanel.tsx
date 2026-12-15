"use client";

import { BlockStack, Button, Checkbox, FormLayout, TextField } from "@shopify/polaris";
import SettingsSection from "@/components/shared/SettingsSection";
import DesignStudio from "@/components/cart-editor/editor/DesignStudio";
import AnnouncementSettings from "@/components/cart-editor/sections/AnnouncementSettings";
import GeneralSettings from "@/components/cart-editor/sections/GeneralSettings";
import DisplaySettings from "@/components/cart-editor/sections/DisplaySettings";
import type { EditorSection } from "@/components/cart-editor/editor/EditorNav";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

function withModule(
  settings: CartSettingsData,
  id: CartSettingsData["modules"][number]["id"],
  enabled: boolean,
) {
  return settings.modules.map((mod) =>
    mod.id === id ? { ...mod, enabled } : mod,
  );
}

export default function SectionPanel({
  section,
  settings,
  update,
  updateMany,
}: {
  section: EditorSection;
  settings: CartSettingsData;
  update: <K extends keyof CartSettingsData>(
    key: K,
    value: CartSettingsData[K],
  ) => void;
  updateMany: (
    partial:
      | Partial<CartSettingsData>
      | ((prev: CartSettingsData) => Partial<CartSettingsData>),
  ) => void;
}) {
  if (section === "design") {
    return (
      <DesignStudio settings={settings} update={update} updateMany={updateMany} />
    );
  }
  if (section === "header") {
    return (
      <BlockStack gap="400">
        <GeneralSettings settings={settings} update={update} />
        <DisplaySettings
          settings={settings}
          update={update}
          updateMany={updateMany}
          focus="header"
        />
      </BlockStack>
    );
  }
  if (section === "items" || section === "upsells" || section === "summary") {
    return (
      <DisplaySettings
        settings={settings}
        update={update}
        updateMany={updateMany}
        focus={section}
      />
    );
  }

  return (
    <BlockStack gap="400">
      {section === "announcements" ? (
        <AnnouncementSettings
          settings={settings}
          update={update}
          updateMany={updateMany}
        />
      ) : null}

      {section === "rewards" ? (
        <SettingsSection
          title="Tiered rewards"
          description="The free-shipping progress bar."
        >
          <FormLayout>
            <Checkbox
              label="Show rewards bar"
              checked={settings.freeShipping.enabled}
              onChange={(v) =>
                updateMany({
                  freeShipping: { ...settings.freeShipping, enabled: v },
                  modules: withModule(settings, "rewards", v),
                })
              }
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
            <TextField
              label="Progress message"
              value={settings.freeShipping.progressMessage}
              onChange={(v) =>
                update("freeShipping", {
                  ...settings.freeShipping,
                  progressMessage: v,
                })
              }
              autoComplete="off"
              helpText="Use {{ remaining }} for the amount left."
            />
            <TextField
              label="Unlocked message"
              value={settings.freeShipping.successMessage}
              onChange={(v) =>
                update("freeShipping", {
                  ...settings.freeShipping,
                  successMessage: v,
                })
              }
              autoComplete="off"
            />
          </FormLayout>
        </SettingsSection>
      ) : null}

      {section === "discounts" ? (
        <SettingsSection
          title="Discounts"
          description="Highlights your live discount offers in the cart so customers can see them."
        >
          <FormLayout>
            <Checkbox
              label="Show discounts"
              checked={settings.discounts.enabled}
              onChange={(v) =>
                updateMany({
                  discounts: { ...settings.discounts, enabled: v },
                  modules: withModule(settings, "discounts", v),
                })
              }
            />
            <TextField
              label="Label"
              value={settings.discounts.label}
              onChange={(v) =>
                update("discounts", { ...settings.discounts, label: v })
              }
              autoComplete="off"
            />
            <Button url="/discounts">Manage all discounts</Button>
          </FormLayout>
        </SettingsSection>
      ) : null}

      {section === "recommendations" ? (
        <SettingsSection
          title="Recommendations"
          description="Related products from the store, shown under the cart items."
        >
          <FormLayout>
            <Checkbox
              label="Show recommendations"
              checked={settings.recommendations.enabled}
              onChange={(v) =>
                updateMany({
                  recommendations: { ...settings.recommendations, enabled: v },
                  modules: withModule(settings, "recommendations", v),
                })
              }
            />
            <TextField
              label="Heading"
              value={settings.recommendations.title}
              onChange={(v) =>
                update("recommendations", {
                  ...settings.recommendations,
                  title: v,
                })
              }
              autoComplete="off"
            />
            <TextField
              label="Products to show"
              type="number"
              value={String(settings.recommendations.limit)}
              onChange={(v) =>
                update("recommendations", {
                  ...settings.recommendations,
                  limit: Math.min(8, Math.max(1, Number(v || 3))),
                })
              }
              autoComplete="off"
            />
          </FormLayout>
        </SettingsSection>
      ) : null}

      {section === "subscriptions" ? (
        <SettingsSection
          title="Subscription upgrades"
          description="Offers a selling plan when a cart product can be subscribed."
        >
          <FormLayout>
            <Checkbox
              label="Show subscription upgrades"
              checked={settings.subscriptions.enabled}
              onChange={(v) =>
                updateMany({
                  subscriptions: { ...settings.subscriptions, enabled: v },
                  modules: withModule(settings, "subscriptions", v),
                })
              }
            />
            <TextField
              label="Heading"
              value={settings.subscriptions.title}
              onChange={(v) =>
                update("subscriptions", { ...settings.subscriptions, title: v })
              }
              autoComplete="off"
            />
            <TextField
              label="Button text"
              value={settings.subscriptions.buttonText}
              onChange={(v) =>
                update("subscriptions", {
                  ...settings.subscriptions,
                  buttonText: v,
                })
              }
              autoComplete="off"
            />
          </FormLayout>
        </SettingsSection>
      ) : null}

      {section === "notes" ? (
        <SettingsSection
          title="Additional notes"
          description="Lets the customer add an order note before checkout."
        >
          <FormLayout>
            <Checkbox
              label="Show order note"
              checked={settings.notes.enabled}
              onChange={(v) =>
                updateMany({
                  notes: { ...settings.notes, enabled: v },
                  modules: withModule(settings, "notes", v),
                })
              }
            />
            <TextField
              label="Label"
              value={settings.notes.label}
              onChange={(v) => update("notes", { ...settings.notes, label: v })}
              autoComplete="off"
            />
            <TextField
              label="Placeholder"
              value={settings.notes.placeholder}
              onChange={(v) =>
                update("notes", { ...settings.notes, placeholder: v })
              }
              autoComplete="off"
            />
          </FormLayout>
        </SettingsSection>
      ) : null}

      {section === "addons" ? (
        <SettingsSection
          title="Add-ons"
          description="Gift wrap, protection, and other extras. Products are managed on the Product Add-ons page."
        >
          <FormLayout>
            <Checkbox
              label="Show add-ons"
              checked={
                settings.modules.find((mod) => mod.id === "addons")?.enabled ??
                false
              }
              onChange={(v) =>
                update("modules", withModule(settings, "addons", v))
              }
            />
            <TextField
              label="Heading"
              value={settings.addonBar.title}
              onChange={(v) => update("addonBar", { title: v })}
              autoComplete="off"
            />
          </FormLayout>
        </SettingsSection>
      ) : null}

      {section === "discount" ? (
        <SettingsSection title="Discount codes">
          <Checkbox
            label="Show discount code field"
            checked={settings.checkout.showDiscountCode}
            onChange={(v) =>
              updateMany({
                checkout: { ...settings.checkout, showDiscountCode: v },
                modules: withModule(settings, "discount_code", v),
              })
            }
          />
        </SettingsSection>
      ) : null}

      {section === "express" ? (
        <SettingsSection
          title="Express payments"
          description="Shop Pay, PayPal, Apple Pay, and Google Pay, when the store has them enabled."
        >
          <Checkbox
            label="Show express payments"
            checked={settings.express.enabled}
            onChange={(v) =>
              updateMany({
                express: { enabled: v },
                modules: withModule(settings, "express", v),
              })
            }
          />
        </SettingsSection>
      ) : null}

      {section === "trust" ? (
        <SettingsSection title="Trust badges">
          <FormLayout>
            <Checkbox
              label="Show trust badges"
              checked={settings.checkout.showTrustBadges}
              onChange={(v) =>
                updateMany({
                  checkout: { ...settings.checkout, showTrustBadges: v },
                  modules: withModule(settings, "trust_badges", v),
                })
              }
            />
            <TextField
              label="Trust text"
              value={settings.checkout.trustBadgeText}
              onChange={(v) =>
                update("checkout", { ...settings.checkout, trustBadgeText: v })
              }
              autoComplete="off"
            />
          </FormLayout>
        </SettingsSection>
      ) : null}

      {section === "behavior" ? (
        <SettingsSection
          title="Settings"
          description="How the cart opens on the storefront."
        >
          <FormLayout>
            <Checkbox
              label="Enable cart drawer"
              checked={settings.enabled}
              onChange={(v) => update("enabled", v)}
            />
            <Checkbox
              label="Open on add to cart"
              checked={settings.behavior.openOnAddToCart}
              onChange={(v) =>
                update("behavior", { ...settings.behavior, openOnAddToCart: v })
              }
            />
            <Checkbox
              label="Replace theme cart drawer"
              checked={settings.behavior.replaceThemeCartDrawer}
              onChange={(v) =>
                update("behavior", {
                  ...settings.behavior,
                  replaceThemeCartDrawer: v,
                })
              }
            />
          </FormLayout>
        </SettingsSection>
      ) : null}
    </BlockStack>
  );
}
