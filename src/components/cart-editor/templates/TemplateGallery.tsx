"use client";

import { useMemo, useState } from "react";
import {
  Banner,
  BlockStack,
  Box,
  Button,
  Checkbox,
  InlineGrid,
  InlineStack,
  Modal,
  Text,
} from "@shopify/polaris";
import {
  applyCartTemplate,
  filterCartTemplates,
  getTemplateChangeSummary,
  type CartTemplate,
  type TemplateFilterCategory,
} from "@/lib/cart/templates";
import type { CartSettingsData } from "@/lib/validations/cart-settings";
import TemplateFilters from "./TemplateFilters";
import TemplateCard from "./TemplateCard";
import TemplatePreviewModal from "./TemplatePreviewModal";
import styles from "./TemplateGallery.module.css";

export default function TemplateGallery({
  settings,
  appliedTemplateId,
  onApply,
  onCreateFromScratch,
}: {
  settings: CartSettingsData;
  appliedTemplateId: string | null;
  onApply: (next: CartSettingsData, templateId: string) => void;
  onCreateFromScratch: () => void;
}) {
  const [filter, setFilter] = useState<TemplateFilterCategory>("all");
  const [previewTemplate, setPreviewTemplate] = useState<CartTemplate | null>(
    null,
  );
  const [pendingTemplate, setPendingTemplate] = useState<CartTemplate | null>(
    null,
  );
  const [applyModules, setApplyModules] = useState(true);
  const [scratchOpen, setScratchOpen] = useState(false);

  const templates = useMemo(() => filterCartTemplates(filter), [filter]);

  const confirmApply = () => {
    if (!pendingTemplate) return;
    const next = applyCartTemplate(settings, pendingTemplate, {
      applyModuleChanges:
        applyModules && Boolean(pendingTemplate.moduleOverrides?.length),
    });
    onApply(next, pendingTemplate.id);
    setPendingTemplate(null);
    setPreviewTemplate(null);
  };

  const openApply = (template: CartTemplate) => {
    setApplyModules(Boolean(template.moduleOverrides?.length));
    setPendingTemplate(template);
  };

  return (
    <div className={styles.gallery}>
      <BlockStack gap="400">
        <BlockStack gap="200">
          <Text as="h2" variant="headingMd">
            Start a cart
          </Text>
          <Text as="p" tone="subdued">
            Create a blank cart and design every part yourself, or apply a
            template. Either way, nothing is published until you save.
          </Text>
        </BlockStack>

        <Box
          padding="400"
          background="bg-surface-secondary"
          borderRadius="200"
          borderWidth="025"
          borderColor="border"
        >
          <InlineStack align="space-between" blockAlign="center" gap="400">
            <BlockStack gap="100">
              <Text as="h3" variant="headingSm">
                Create from scratch
              </Text>
              <Text as="p" tone="subdued">
                Start with the same cart shoppers see by default: white drawer
                on the right, shipping bar, product rows, subtotal, and checkout.
              </Text>
            </BlockStack>
            <Button variant="primary" onClick={() => setScratchOpen(true)}>
              Create from scratch
            </Button>
          </InlineStack>
        </Box>

        <BlockStack gap="200">
          <Text as="h2" variant="headingMd">
            Or use a template
          </Text>
          <Text as="p" tone="subdued">
            Templates update appearance only. Campaigns, products, and business
            rules stay intact.
          </Text>
        </BlockStack>

        <TemplateFilters selected={filter} onChange={setFilter} />

        {templates.length === 0 ? (
          <Banner tone="info">
            <p>No templates match this filter. Try another category.</p>
          </Banner>
        ) : (
          <InlineGrid columns={{ xs: 1, sm: 2, md: 2, lg: 3 }} gap="400">
            {templates.map((template) => (
              <TemplateCard
                key={template.id}
                template={template}
                baseSettings={settings}
                isApplied={appliedTemplateId === template.id}
                onPreview={() => setPreviewTemplate(template)}
                onApply={() => openApply(template)}
              />
            ))}
          </InlineGrid>
        )}
      </BlockStack>

      <TemplatePreviewModal
        open={Boolean(previewTemplate)}
        template={previewTemplate}
        baseSettings={settings}
        onClose={() => setPreviewTemplate(null)}
        onApply={() => {
          if (previewTemplate) openApply(previewTemplate);
        }}
      />

      <Modal
        open={scratchOpen}
        onClose={() => setScratchOpen(false)}
        title="Create a cart from scratch?"
        primaryAction={{
          content: "Create from scratch",
          onAction: () => {
            setScratchOpen(false);
            onCreateFromScratch();
          },
        }}
        secondaryActions={[
          { content: "Cancel", onAction: () => setScratchOpen(false) },
        ]}
      >
        <Modal.Section>
          <Text as="p">
            This replaces the cart currently in the editor with a blank
            default. Your upsell, reward, and gift campaigns are not deleted.
            Save or publish when the new cart is ready.
          </Text>
        </Modal.Section>
      </Modal>

      <Modal
        open={Boolean(pendingTemplate)}
        onClose={() => setPendingTemplate(null)}
        title={
          pendingTemplate
            ? `Apply “${pendingTemplate.name}” template?`
            : "Apply template?"
        }
        primaryAction={{
          content: "Apply template",
          onAction: confirmApply,
        }}
        secondaryActions={[
          { content: "Cancel", onAction: () => setPendingTemplate(null) },
        ]}
      >
        <Modal.Section>
          <BlockStack gap="300">
            <Text as="p">
              This updates your cart appearance in the editor. Nothing is
              published until you save. Campaigns, rewards, free gifts,
              add-ons, product selections, and thresholds are not overwritten.
            </Text>
            <Text as="p" fontWeight="semibold">
              Appearance changes
            </Text>
            <ul className={styles.applyList}>
              {(pendingTemplate
                ? getTemplateChangeSummary(pendingTemplate).filter(
                    (note) =>
                      !pendingTemplate.moduleChangeNotes?.includes(note),
                  )
                : []
              ).map((note) => (
                <li key={note}>
                  <Text as="span">{note}</Text>
                </li>
              ))}
            </ul>

            {pendingTemplate?.moduleChangeNotes?.length ? (
              <Box>
                <BlockStack gap="200">
                  <Text as="p" fontWeight="semibold">
                    Optional module layout changes
                  </Text>
                  <ul className={styles.applyList}>
                    {pendingTemplate.moduleChangeNotes.map((note) => (
                      <li key={note}>
                        <Text as="span">{note}</Text>
                      </li>
                    ))}
                  </ul>
                  <Checkbox
                    label="Also apply recommended module visibility changes"
                    checked={applyModules}
                    onChange={setApplyModules}
                    helpText="Uncheck to keep your current module layout and only update colors, typography, and spacing."
                  />
                </BlockStack>
              </Box>
            ) : null}
          </BlockStack>
        </Modal.Section>
      </Modal>
    </div>
  );
}
