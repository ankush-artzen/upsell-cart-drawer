"use client";

import {
  BlockStack,
  Checkbox,
  FormLayout,
  Select,
  TextField,
} from "@shopify/polaris";
import ColorField from "@/components/shared/ColorField";
import PixelField from "@/components/shared/PixelField";
import SettingsSection from "@/components/shared/SettingsSection";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

type Display = CartSettingsData["display"];
type Upsell = CartSettingsData["upsell"];

const WEIGHTS = [
  { label: "Regular", value: "400" },
  { label: "Medium", value: "500" },
  { label: "Semibold", value: "600" },
  { label: "Bold", value: "700" },
];

export default function DisplaySettings({
  settings,
  update,
  updateMany,
  focus,
}: {
  settings: CartSettingsData;
  update: <K extends keyof CartSettingsData>(
    key: K,
    value: CartSettingsData[K],
  ) => void;
  updateMany: (partial: Partial<CartSettingsData>) => void;
  focus?: "header" | "items" | "upsells" | "summary";
}) {
  const display = settings.display;

  const set = (patch: Partial<Display>) => {
    update("display", { ...display, ...patch });
  };

  const show = (name: NonNullable<typeof focus>) => !focus || focus === name;

  const setUpsell = (patch: Partial<Upsell>) => {
    const upsell = { ...settings.upsell, ...patch };
    updateMany({
      upsell,
      modules: settings.modules.map((mod) =>
        mod.id === "upsells" ? { ...mod, enabled: upsell.enabled } : mod,
      ),
    });
  };

  return (
    <BlockStack gap="400">
      {show("header") ? (
      <SettingsSection
        title="Header"
        description="Control the cart title area, item count, and the close button in the top corner."
      >
        <FormLayout>
          <Checkbox
            label="Show item count"
            checked={display.showItemCount}
            onChange={(v) => set({ showItemCount: v })}
            helpText='Example: "5 items" under the cart title.'
          />
          <TextField
            label="Item count (one item)"
            value={display.itemCountOne}
            onChange={(v) => set({ itemCountOne: v })}
            autoComplete="off"
            helpText="Use {{ count }} where the number should appear."
          />
          <TextField
            label="Item count (more than one)"
            value={display.itemCountOther}
            onChange={(v) => set({ itemCountOther: v })}
            autoComplete="off"
          />
          <Checkbox
            label="Show close button"
            checked={display.showCloseButton}
            onChange={(v) => set({ showCloseButton: v })}
            helpText="The button in the top corner of the cart. Shoppers can still close the cart by clicking outside it."
          />
          <Select
            label="Close button style"
            options={[
              { label: "Circle", value: "circle" },
              { label: "Icon only", value: "plain" },
            ]}
            value={display.closeStyle}
            onChange={(v) => set({ closeStyle: v as Display["closeStyle"] })}
          />
          <Checkbox
            label="Custom close button colors"
            checked={display.useCustomCloseColors}
            onChange={(v) => set({ useCustomCloseColors: v })}
            helpText="Off uses your cart background and text colors, so the button matches a light or dark cart."
          />
          {display.useCustomCloseColors ? (
            <>
              <ColorField
                label="Close button background"
                value={display.closeBackground}
                onChange={(v) => set({ closeBackground: v })}
              />
              <ColorField
                label="Close icon color"
                value={display.closeIconColor}
                onChange={(v) => set({ closeIconColor: v })}
              />
            </>
          ) : null}
        </FormLayout>
      </SettingsSection>
      ) : null}

      {show("items") ? (
      <SettingsSection
        title="Product rows"
        description="Choose what appears on each product in the cart, including gift card denominations and prices."
      >
        <FormLayout>
          <Checkbox
            label="Show product image"
            checked={display.showProductImage}
            onChange={(v) => set({ showProductImage: v })}
          />
          <Checkbox
            label="Show product title"
            checked={display.showProductTitle}
            onChange={(v) => set({ showProductTitle: v })}
          />
          <Checkbox
            label="Show variant"
            checked={display.showVariantTitle}
            onChange={(v) => set({ showVariantTitle: v })}
            helpText='The short variant name, such as "$10" or "Medium / Black".'
          />
          <Checkbox
            label="Show option details"
            checked={display.showOptions}
            onChange={(v) => set({ showOptions: v })}
            helpText='Extra option lines such as "Denominations: $10". Turn this off to hide them.'
          />
          <Select
            label="Option detail format"
            options={[
              { label: "Name and value (Denominations: $10)", value: "name_value" },
              { label: "Value only ($10)", value: "value_only" },
            ]}
            value={display.optionFormat}
            onChange={(v) =>
              set({ optionFormat: v as Display["optionFormat"] })
            }
            disabled={!display.showOptions}
          />
          <Checkbox
            label="Show line item properties"
            checked={display.showProperties}
            onChange={(v) => set({ showProperties: v })}
            helpText="Custom properties added with the product, such as a gift message."
          />
          <Checkbox
            label="Show selling plan"
            checked={display.showSellingPlan}
            onChange={(v) => set({ showSellingPlan: v })}
            helpText="Subscription or selling-plan name, when the item has one."
          />
          <Checkbox
            label="Show compare-at price"
            checked={display.showComparePrice}
            onChange={(v) => set({ showComparePrice: v })}
            helpText="The crossed-out original price next to a discounted line."
          />
          <Checkbox
            label="Show quantity controls"
            checked={display.showQuantity}
            onChange={(v) => set({ showQuantity: v })}
          />
          <Checkbox
            label="Show remove button"
            checked={display.showRemove}
            onChange={(v) => set({ showRemove: v })}
          />
          <Checkbox
            label="Show line price"
            checked={display.showLinePrice}
            onChange={(v) => set({ showLinePrice: v })}
          />
        </FormLayout>
      </SettingsSection>
      ) : null}

      {show("upsells") ? (
      <SettingsSection
        title="Upsells and cross-sells"
        description="Turn the recommendation cards on and choose what each card shows. The live preview updates with the cart."
      >
        <FormLayout>
          <Checkbox
            label="Show upsells in the cart"
            checked={settings.upsell.enabled}
            onChange={(v) => setUpsell({ enabled: v })}
            helpText="Cards appear under the products when the cart has items. Set the preview to Populated to see them."
          />
          <TextField
            label="Heading"
            value={settings.upsell.title}
            onChange={(v) => setUpsell({ title: v })}
            autoComplete="off"
          />
          <Select
            label="Placement"
            options={[
              { label: "Below cart products", value: "below_items" },
              { label: "Above checkout", value: "above_checkout" },
              { label: "In the footer", value: "footer" },
            ]}
            value={settings.upsell.placement}
            onChange={(v) =>
              setUpsell({ placement: v as Upsell["placement"] })
            }
          />
          <Checkbox
            label="Show product image"
            checked={settings.upsell.showImage}
            onChange={(v) => setUpsell({ showImage: v })}
          />
          <Checkbox
            label="Show price"
            checked={settings.upsell.showPrice}
            onChange={(v) => setUpsell({ showPrice: v })}
          />
          <Checkbox
            label="Show crossed-out compare price"
            checked={settings.upsell.showComparePrice}
            onChange={(v) => setUpsell({ showComparePrice: v })}
          />
          <TextField
            label="Add button text"
            value={settings.upsell.buttonText}
            onChange={(v) => setUpsell({ buttonText: v })}
            autoComplete="off"
          />
          <TextField
            label="Sold out text"
            value={settings.upsell.soldOutText}
            onChange={(v) => setUpsell({ soldOutText: v })}
            autoComplete="off"
          />
        </FormLayout>
      </SettingsSection>
      ) : null}

      {show("summary") ? (
      <>
      <SettingsSection
        title="Subtotal"
        description="Choose whether the subtotal shows, which amount it uses, and how it looks."
      >
        <FormLayout>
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
            helpText="Turn this off to hide the subtotal row above checkout."
          />
          <Select
            label="Amount"
            options={[
              { label: "Cart total", value: "total" },
              { label: "Original total, before discounts", value: "original" },
              {
                label: "Total, with the original price crossed out",
                value: "compare",
              },
            ]}
            value={display.subtotalSource}
            onChange={(v) =>
              set({ subtotalSource: v as Display["subtotalSource"] })
            }
            disabled={!settings.checkout.showSubtotal}
          />
          <TextField
            label="Subtotal label"
            value={display.subtotalLabel}
            onChange={(v) => set({ subtotalLabel: v })}
            autoComplete="off"
            disabled={!settings.checkout.showSubtotal}
          />
          <PixelField
            label="Label size"
            value={display.subtotalLabelSize}
            min={10}
            max={32}
            onChange={(v) => set({ subtotalLabelSize: v })}
          />
          <PixelField
            label="Amount size"
            value={display.subtotalAmountSize}
            min={12}
            max={40}
            onChange={(v) => set({ subtotalAmountSize: v })}
          />
          <Select
            label="Label weight"
            options={WEIGHTS}
            value={String(display.subtotalLabelWeight)}
            onChange={(v) => set({ subtotalLabelWeight: Number(v) })}
          />
          <Select
            label="Amount weight"
            options={WEIGHTS}
            value={String(display.subtotalAmountWeight)}
            onChange={(v) => set({ subtotalAmountWeight: Number(v) })}
          />
          <Checkbox
            label="Custom subtotal colors"
            checked={display.useCustomSubtotalColors}
            onChange={(v) => set({ useCustomSubtotalColors: v })}
            helpText="Off uses your cart text color for both the label and the amount."
          />
          {display.useCustomSubtotalColors ? (
            <>
              <ColorField
                label="Label color"
                value={display.subtotalLabelColor}
                onChange={(v) => set({ subtotalLabelColor: v })}
              />
              <ColorField
                label="Amount color"
                value={display.subtotalAmountColor}
                onChange={(v) => set({ subtotalAmountColor: v })}
              />
            </>
          ) : null}
        </FormLayout>
      </SettingsSection>

      <SettingsSection
        title="Strikethrough price"
        description="The crossed-out compare price on a discounted line. Size, line thickness, and colors update in CSS."
      >
        <FormLayout>
          <PixelField
            label="Compare price size"
            value={display.compareSize}
            min={10}
            max={28}
            onChange={(v) => set({ compareSize: v })}
          />
          <PixelField
            label="Strike thickness"
            value={display.strikeThickness}
            min={1}
            max={6}
            onChange={(v) => set({ strikeThickness: v })}
            helpText="How thick the line through the old price is, in pixels."
          />
          <Checkbox
            label="Custom strikethrough colors"
            checked={display.useCustomStrikeColors}
            onChange={(v) => set({ useCustomStrikeColors: v })}
            helpText="Off uses your muted text color for the old price and the line through it."
          />
          {display.useCustomStrikeColors ? (
            <>
              <ColorField
                label="Old price color"
                value={display.compareColor}
                onChange={(v) => set({ compareColor: v })}
              />
              <ColorField
                label="Strike line color"
                value={display.strikeColor}
                onChange={(v) => set({ strikeColor: v })}
              />
            </>
          ) : null}
        </FormLayout>
      </SettingsSection>
      </>
      ) : null}
    </BlockStack>
  );
}
