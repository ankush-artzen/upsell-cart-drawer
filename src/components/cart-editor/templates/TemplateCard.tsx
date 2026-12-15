"use client";

import {
  Badge,
  BlockStack,
  Box,
  Button,
  Card,
  InlineStack,
  Text,
  Tooltip,
} from "@shopify/polaris";
import type { CartTemplate } from "@/lib/cart/templates";
import type { CartSettingsData } from "@/lib/validations/cart-settings";
import CartPreview from "@/components/cart-editor/CartPreview";
import { applyCartTemplate } from "@/lib/cart/templates";
import styles from "./TemplateGallery.module.css";

export default function TemplateCard({
  template,
  baseSettings,
  isApplied,
  onPreview,
  onApply,
}: {
  template: CartTemplate;
  baseSettings: CartSettingsData;
  isApplied: boolean;
  onPreview: () => void;
  onApply: () => void;
}) {
  const previewSettings = applyCartTemplate(baseSettings, template, {
    applyModuleChanges: true,
  });

  return (
    <div className={isApplied ? styles.selectedRing : undefined}>
      <Card>
        <BlockStack gap="300">
          <div className={styles.cardPreview} aria-hidden>
            <div className={styles.cardPreviewInner}>
              <CartPreview
                settings={previewSettings}
                mode={{ device: "desktop", cartState: "populated" }}
              />
            </div>
          </div>

          <InlineStack align="space-between" blockAlign="start" wrap={false}>
            <BlockStack gap="100">
              <InlineStack gap="200" blockAlign="center">
                <Text as="h3" variant="headingSm">
                  {template.name}
                </Text>
                {isApplied ? <Badge tone="success">Applied</Badge> : null}
              </InlineStack>
              <Text as="p" tone="subdued" variant="bodySm">
                {template.description}
              </Text>
            </BlockStack>
          </InlineStack>

          <div className={styles.swatches} aria-label="Color palette">
            {template.palette.map((color) => (
              <Tooltip key={color} content={color}>
                <span
                  className={styles.swatch}
                  style={{ backgroundColor: color }}
                />
              </Tooltip>
            ))}
          </div>

          <Text as="p" variant="bodySm" tone="subdued">
            Best for: {template.recommendedFor}
          </Text>

          <Box paddingBlockStart="100">
            <InlineStack gap="200">
              <Button onClick={onPreview}>Preview</Button>
              <Button variant="primary" onClick={onApply}>
                {isApplied ? "Re-apply" : "Apply template"}
              </Button>
            </InlineStack>
          </Box>
        </BlockStack>
      </Card>
    </div>
  );
}
