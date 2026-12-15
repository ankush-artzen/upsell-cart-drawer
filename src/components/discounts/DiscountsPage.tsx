"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  Checkbox,
  Icon,
  IndexTable,
  InlineStack,
  Page,
  Text,
  Tooltip,
} from "@shopify/polaris";
import { InfoIcon, PlusIcon } from "@shopify/polaris-icons";
import PageLoading from "@/components/shared/PageLoading";
import ConfirmModal from "@/components/shared/ConfirmModal";
import { apiFetch } from "@/lib/client/api";
import {
  readApiError,
  rewardLabel,
  ruleDetails,
  triggersLabel,
} from "@/lib/discounts/labels";
import type {
  DiscountReward,
  DiscountSettingsInput,
  DiscountTrigger,
} from "@/lib/validations/discounts";

type Rule = {
  id: string;
  title: string;
  code: string;
  description: string;
  status: "draft" | "active";
  triggers: DiscountTrigger[];
  reward: DiscountReward;
};

const emptySettings: DiscountSettingsInput = {
  productDiscounts: false,
  orderDiscounts: false,
  shippingDiscounts: false,
};

function asTriggers(value: unknown): DiscountTrigger[] {
  return Array.isArray(value) ? (value as DiscountTrigger[]) : [];
}

function asReward(value: unknown): DiscountReward {
  const reward = (value || {}) as Partial<DiscountReward>;
  return {
    type: reward.type || "cart_discount",
    valueType: reward.valueType || "percentage",
    value: Number(reward.value) || 0,
    giftProductId: reward.giftProductId || "",
    giftVariantId: reward.giftVariantId || "",
  };
}

export default function DiscountsPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [settings, setSettings] = useState<DiscountSettingsInput>(emptySettings);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{
        rules: Array<Omit<Rule, "triggers" | "reward"> & {
          triggers: unknown;
          reward: unknown;
        }>;
        settings: DiscountSettingsInput;
      }>("/api/discounts");
      setRules(
        data.rules.map((rule) => ({
          ...rule,
          status: rule.status === "active" ? "active" : "draft",
          triggers: asTriggers(rule.triggers),
          reward: asReward(rule.reward),
        })),
      );
      setSettings(data.settings || emptySettings);
    } catch (err) {
      setError(readApiError(err, "Failed to load discounts"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id: string, status: "draft" | "active") => {
    setBusyId(id);
    setError(null);
    try {
      await apiFetch(`/api/discounts/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
    } catch (err) {
      setError(readApiError(err, "Could not update that discount"));
    } finally {
      setBusyId(null);
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    setBusyId(deleteId);
    try {
      await apiFetch(`/api/discounts/${deleteId}`, { method: "DELETE" });
      setDeleteId(null);
      await load();
    } catch (err) {
      setError(readApiError(err, "Could not delete that discount"));
    } finally {
      setBusyId(null);
    }
  };

  const saveSettings = async (next: DiscountSettingsInput) => {
    const previous = settings;
    setSettings(next);
    try {
      await apiFetch("/api/discounts/settings", {
        method: "PUT",
        body: JSON.stringify(next),
      });
    } catch (err) {
      setSettings(previous);
      setError(readApiError(err, "Could not save discount combinations"));
    }
  };

  if (loading) {
    return <PageLoading title="Discounts" cards={3} />;
  }

  const live = rules.filter((rule) => rule.status === "active");
  const drafts = rules.filter((rule) => rule.status === "draft");

  return (
    <Page
      title="Discounts"
      subtitle="Automatic rewards that apply when a cart meets your conditions."
      primaryAction={{
        content: "Create a discount",
        icon: PlusIcon,
        url: "/discounts/new",
      }}
    >
      <BlockStack gap="400">
        {error ? (
          <Banner tone="critical" onDismiss={() => setError(null)}>
            <p>{error}</p>
          </Banner>
        ) : null}

        <RulesTable
          title="Live discounts"
          rules={live}
          empty="No live discounts"
          busyId={busyId}
          onUnpublish={(id) => setStatus(id, "draft")}
        />

        <RulesTable
          title="Draft discounts"
          rules={drafts}
          emptyHeading="No draft discounts"
          empty="Discounts created in your carts will appear here. Draft discounts won’t go live until you publish them."
          busyId={busyId}
          onPublish={(id) => setStatus(id, "active")}
          onDelete={setDeleteId}
        />

        <Card>
          <BlockStack gap="400">
            <BlockStack gap="100">
              <Text as="h2" variant="headingMd">
                Discount combinations
              </Text>
              <Text as="p" tone="subdued">
                One store-wide setting. It applies to every discount rule.
              </Text>
            </BlockStack>
            <Checkbox
              label="Product discounts"
              helpText="Applies alongside other product-level discounts for different items; only the best discount applies if targeting the same product."
              checked={settings.productDiscounts}
              onChange={(value) =>
                saveSettings({ ...settings, productDiscounts: value })
              }
            />
            <Checkbox
              label="Order discounts"
              helpText="Applies with order-level discounts; product discounts are applied first, then order-level discounts on the subtotal."
              checked={settings.orderDiscounts}
              onChange={(value) =>
                saveSettings({ ...settings, orderDiscounts: value })
              }
            />
            <Checkbox
              label="Shipping discounts"
              helpText="Applies together with free shipping or shipping-level discounts to get the largest eligible shipping discount."
              checked={settings.shippingDiscounts}
              onChange={(value) =>
                saveSettings({ ...settings, shippingDiscounts: value })
              }
            />
          </BlockStack>
        </Card>
      </BlockStack>

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete draft discount"
        message="This removes the draft. Live discounts have to be unpublished before they can be deleted."
        primaryActionLabel="Delete"
        destructive
        loading={Boolean(deleteId && busyId === deleteId)}
        onConfirm={remove}
        onClose={() => setDeleteId(null)}
      />
    </Page>
  );
}

function RulesTable({
  title,
  rules,
  empty,
  emptyHeading,
  busyId,
  onPublish,
  onUnpublish,
  onDelete,
}: {
  title: string;
  rules: Rule[];
  empty: string;
  emptyHeading?: string;
  busyId: string | null;
  onPublish?: (id: string) => void;
  onUnpublish?: (id: string) => void;
  onDelete?: (id: string) => void;
}) {
  if (!rules.length) {
    return (
      <Card>
        <BlockStack gap="200">
          <Text as="h2" variant="headingMd">
            {title}
          </Text>
          {emptyHeading ? (
            <Text as="h3" variant="headingSm">
              {emptyHeading}
            </Text>
          ) : null}
          <Text as="p" tone="subdued">
            {empty}
          </Text>
        </BlockStack>
      </Card>
    );
  }

  return (
    <Card padding="0">
      <Box padding="400" paddingBlockEnd="0">
        <Text as="h2" variant="headingMd">
          {title}
        </Text>
      </Box>
      <IndexTable
        resourceName={{ singular: "discount", plural: "discounts" }}
        itemCount={rules.length}
        selectable={false}
        headings={[
          { title: "Name" },
          { title: "Triggers" },
          { title: "Rewards" },
          { title: "Info" },
          { title: "Actions" },
        ]}
      >
        {rules.map((rule, index) => (
          <IndexTable.Row id={rule.id} key={rule.id} position={index}>
            <IndexTable.Cell>
              <BlockStack gap="050">
                <Text as="span" fontWeight="semibold">
                  {rule.code}
                </Text>
                <Text as="span" tone="subdued">
                  {rule.title}
                </Text>
              </BlockStack>
            </IndexTable.Cell>
            <IndexTable.Cell>{triggersLabel(rule.triggers)}</IndexTable.Cell>
            <IndexTable.Cell>{rewardLabel(rule.reward)}</IndexTable.Cell>
            <IndexTable.Cell>
              <Tooltip
                content={ruleDetails(rule.description, rule.triggers, rule.reward)}
              >
                <span style={{ display: "inline-flex" }}>
                  <Icon source={InfoIcon} tone="subdued" />
                </span>
              </Tooltip>
            </IndexTable.Cell>
            <IndexTable.Cell>
              <InlineStack gap="200">
                {onUnpublish ? (
                  <Button
                    size="slim"
                    loading={busyId === rule.id}
                    onClick={() => onUnpublish(rule.id)}
                  >
                    Unpublish
                  </Button>
                ) : null}
                {onPublish ? (
                  <Button
                    size="slim"
                    variant="primary"
                    loading={busyId === rule.id}
                    onClick={() => onPublish(rule.id)}
                  >
                    Publish
                  </Button>
                ) : null}
                {onDelete ? (
                  <Button
                    size="slim"
                    tone="critical"
                    onClick={() => onDelete(rule.id)}
                  >
                    Delete
                  </Button>
                ) : null}
              </InlineStack>
            </IndexTable.Cell>
          </IndexTable.Row>
        ))}
      </IndexTable>
    </Card>
  );
}
