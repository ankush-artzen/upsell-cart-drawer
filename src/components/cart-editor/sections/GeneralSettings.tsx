"use client";

import {
  BlockStack,
  Button,
  ButtonGroup,
  Checkbox,
  FormLayout,
  InlineStack,
  Text,
  TextField,
} from "@shopify/polaris";
import SettingsSection from "@/components/shared/SettingsSection";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

export default function GeneralSettings({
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
    <BlockStack gap="400">
      <SettingsSection
        title="Cart drawer"
        description="Control when the drawer appears and how it behaves on your storefront."
      >
        <FormLayout>
          <Checkbox
            label="Enable cart drawer"
            checked={settings.enabled}
            onChange={(v) => update("enabled", v)}
            helpText="When disabled, the UpCart drawer will not open on the storefront."
          />
          <TextField
            label="Cart title"
            value={settings.title}
            onChange={(v) => update("title", v)}
            autoComplete="off"
            helpText="The heading at the top of the cart, such as Your cart."
          />
          <BlockStack gap="200">
            <Text as="p" variant="bodyMd">
              Title alignment
            </Text>
            <ButtonGroup variant="segmented">
              <Button
                pressed={settings.titleAlign === "left"}
                onClick={() => update("titleAlign", "left")}
              >
                Left
              </Button>
              <Button
                pressed={settings.titleAlign === "center"}
                onClick={() => update("titleAlign", "center")}
              >
                Center
              </Button>
              <Button
                pressed={settings.titleAlign === "right"}
                onClick={() => update("titleAlign", "right")}
              >
                Right
              </Button>
            </ButtonGroup>
            <Text as="p" tone="subdued" variant="bodySm">
              {settings.titleAlign === "center"
                ? "The title sits in the middle of the header."
                : settings.titleAlign === "right"
                  ? "The title sits on the right, beside the close button."
                  : "The title sits on the left."}
            </Text>
          </BlockStack>
          <BlockStack gap="200">
            <Text as="p" variant="bodyMd">
              Drawer position
            </Text>
            <ButtonGroup variant="segmented">
              <Button
                pressed={settings.position === "left"}
                onClick={() => update("position", "left")}
              >
                Left side
              </Button>
              <Button
                pressed={settings.position === "right"}
                onClick={() => update("position", "right")}
              >
                Right side
              </Button>
            </ButtonGroup>
            <Text as="p" tone="subdued" variant="bodySm">
              {settings.position === "left"
                ? "The cart slides in from the left edge of the screen."
                : "The cart slides in from the right edge of the screen."}
            </Text>
          </BlockStack>
          <Text as="p" tone="subdued" variant="bodySm">
            Cart width is set in Design. Desktop can be Default (420 px), Wide
            (520 px), or a custom size.
          </Text>
          <InlineStack gap="400">
            <Checkbox
              label="Show on desktop"
              checked={settings.visibility.desktop}
              onChange={(v) =>
                update("visibility", {
                  ...settings.visibility,
                  desktop: v,
                })
              }
            />
            <Checkbox
              label="Show on mobile"
              checked={settings.visibility.mobile}
              onChange={(v) =>
                update("visibility", {
                  ...settings.visibility,
                  mobile: v,
                })
              }
            />
          </InlineStack>
        </FormLayout>
      </SettingsSection>

      <SettingsSection
        title="Empty cart & checkout"
        description="Messaging shoppers see when the cart is empty or ready to checkout."
      >
        <FormLayout>
          <TextField
            label="Empty cart message"
            value={settings.emptyState.message}
            onChange={(v) =>
              update("emptyState", {
                ...settings.emptyState,
                message: v,
              })
            }
            autoComplete="off"
          />
          <TextField
            label="Continue shopping text"
            value={settings.emptyState.ctaText}
            onChange={(v) =>
              update("emptyState", {
                ...settings.emptyState,
                ctaText: v,
              })
            }
            autoComplete="off"
          />
          <TextField
            label="Checkout button text"
            value={settings.checkout.buttonText}
            onChange={(v) =>
              update("checkout", {
                ...settings.checkout,
                buttonText: v,
              })
            }
            autoComplete="off"
          />
        </FormLayout>
      </SettingsSection>

      <SettingsSection title="Behavior">
        <FormLayout>
          <Checkbox
            label="Open on add to cart"
            checked={settings.behavior.openOnAddToCart}
            onChange={(v) =>
              update("behavior", {
                ...settings.behavior,
                openOnAddToCart: v,
              })
            }
            helpText="Automatically open the drawer when a product is added."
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
            helpText="Intercept theme cart opens so shoppers see your UpCart drawer."
          />
        </FormLayout>
      </SettingsSection>
    </BlockStack>
  );
}
