"use client";

import { useState } from "react";
import {
  Badge,
  BlockStack,
  Button,
  Divider,
  InlineStack,
  Modal,
  Text,
  Tooltip,
} from "@shopify/polaris";
import type { CartTemplate } from "@/lib/cart/templates";
import { applyCartTemplate } from "@/lib/cart/templates";
import type { CartSettingsData } from "@/lib/validations/cart-settings";
import CartPreview, {
  type PreviewMode,
} from "@/components/cart-editor/CartPreview";
import styles from "./TemplateGallery.module.css";

export default function TemplatePreviewModal({
  open,
  template,
  baseSettings,
  onClose,
  onApply,
}: {
  open: boolean;
  template: CartTemplate | null;
  baseSettings: CartSettingsData;
  onClose: () => void;
  onApply: () => void;
}) {
  const [mode, setMode] = useState<PreviewMode>({
    device: "desktop",
    cartState: "populated",
  });

  if (!template) return null;

  const previewSettings = applyCartTemplate(baseSettings, template, {
    applyModuleChanges: true,
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`${template.name} preview`}
      size="large"
      primaryAction={{
        content: "Apply template",
        onAction: onApply,
      }}
      secondaryActions={[{ content: "Close", onAction: onClose }]}
    >
      <Modal.Section>
        <div className={styles.previewModalBody}>
          <BlockStack gap="200">
            <Text as="p">{template.description}</Text>
            <InlineStack gap="200" blockAlign="center">
              <Text as="span" tone="subdued" variant="bodySm">
                Best for: {template.recommendedFor}
              </Text>
              {template.tags.map((tag) => (
                <Badge key={tag}>{tag}</Badge>
              ))}
            </InlineStack>
            <InlineStack gap="200" blockAlign="center">
              <Text as="span" variant="bodySm" tone="subdued">
                Palette
              </Text>
              <div className={styles.swatches}>
                {template.palette.map((color) => (
                  <Tooltip key={color} content={color}>
                    <span
                      className={styles.swatch}
                      style={{ backgroundColor: color }}
                    />
                  </Tooltip>
                ))}
              </div>
            </InlineStack>
          </BlockStack>

          <Divider />

          <InlineStack gap="200" wrap>
            <Button
              size="slim"
              pressed={mode.device === "desktop"}
              onClick={() => setMode((m) => ({ ...m, device: "desktop" }))}
            >
              Desktop
            </Button>
            <Button
              size="slim"
              pressed={mode.device === "mobile"}
              onClick={() => setMode((m) => ({ ...m, device: "mobile" }))}
            >
              Mobile
            </Button>
            <Button
              size="slim"
              pressed={mode.cartState === "populated"}
              onClick={() =>
                setMode((m) => ({ ...m, cartState: "populated" }))
              }
            >
              Populated cart
            </Button>
            <Button
              size="slim"
              pressed={mode.cartState === "empty"}
              onClick={() => setMode((m) => ({ ...m, cartState: "empty" }))}
            >
              Empty cart
            </Button>
            <Button
              size="slim"
              pressed={mode.cartState === "reward_unlocked"}
              onClick={() =>
                setMode((m) => ({ ...m, cartState: "reward_unlocked" }))
              }
            >
              Reward unlocked
            </Button>
          </InlineStack>

          <Text as="p" tone="subdued" variant="bodySm">
            Preview only — your live cart settings are not changed until you
            apply and save.
          </Text>

          <div
            className={`${styles.previewStage} ${
              mode.device === "mobile" ? styles.previewStageMobile : ""
            }`}
          >
            <CartPreview settings={previewSettings} mode={mode} />
          </div>
        </div>
      </Modal.Section>
    </Modal>
  );
}
