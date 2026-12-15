"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  FormLayout,
  InlineStack,
  Modal,
  Page,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import ResourcePickerButton from "@/components/shared/ResourcePickerButton";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyStateCard from "@/components/shared/EmptyStateCard";
import ConfirmModal from "@/components/shared/ConfirmModal";
import PageLoading from "@/components/shared/PageLoading";
import { apiFetch } from "@/lib/client/api";
import type { RewardCampaignInput } from "@/lib/validations/cart-settings";
import { PlusIcon } from "@shopify/polaris-icons";

type Reward = RewardCampaignInput & {
  id: string;
  shopifyDiscountId?: string | null;
  redemptions?: number;
};

const emptyForm = (): RewardCampaignInput => ({
  name: "",
  type: "free_shipping",
  status: "draft",
  thresholdCents: 5000,
  discountValue: 0,
  config: {
    icon: "gift",
    progressMessage: "Spend {{remaining}} more to unlock {{name}}",
    unlockedMessage: "You've unlocked {{name}}!",
    sortOrder: 0,
  },
});

function money(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

export default function RewardsPage() {
  const [campaigns, setCampaigns] = useState<Reward[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RewardCampaignInput>(emptyForm());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [previewSubtotal, setPreviewSubtotal] = useState(60);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ campaigns: Reward[] }>("/api/rewards");
      setCampaigns(data.campaigns);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setModalOpen(true);
  };

  const openEdit = (r: Reward) => {
    setEditingId(r.id);
    setForm({
      name: r.name,
      type: r.type,
      status: r.status,
      thresholdCents: r.thresholdCents,
      discountValue: r.discountValue,
      config: r.config || emptyForm().config,
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/api/rewards/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch("/api/rewards", {
          method: "POST",
          body: JSON.stringify(form),
        });
      }
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!deleteId) return;
    await apiFetch(`/api/rewards/${deleteId}`, { method: "DELETE" });
    setDeleteId(null);
    await load();
  };

  const active = campaigns
    .filter((c) => c.status === "active")
    .sort((a, b) => (a.thresholdCents || 0) - (b.thresholdCents || 0));
  const maxThreshold = Math.max(
    ...active.map((c) => c.thresholdCents || 0),
    1,
  );
  const previewCents = previewSubtotal * 100;

  if (loading) {
    return <PageLoading title="Rewards" cards={2} />;
  }

  return (
    <Page
      title="Rewards"
      subtitle="Create milestone rewards like free shipping, discounts, and gifts based on cart value."
      primaryAction={{
        content: "Add reward tier",
        onAction: openCreate,
        icon: PlusIcon,
      }}
    >
      <BlockStack gap="400">
        {error ? (
          <Banner tone="critical" onDismiss={() => setError(null)}>
            <p>{error}</p>
          </Banner>
        ) : null}

        <Card>
          <BlockStack gap="300">
            <Text as="h2" variant="headingMd">
              Progress preview
            </Text>
            <TextField
              label="Sample cart subtotal ($)"
              type="number"
              value={String(previewSubtotal)}
              onChange={(v) => setPreviewSubtotal(Number(v || 0))}
              autoComplete="off"
            />
            <div
              style={{
                height: 10,
                borderRadius: 999,
                background: "#e5e7eb",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${Math.min(100, (previewCents / maxThreshold) * 100)}%`,
                  height: "100%",
                  background: "#16a34a",
                }}
              />
            </div>
            <InlineStack gap="300" wrap>
              {active.length === 0 ? (
                <Text as="p" tone="subdued">
                  No active reward tiers yet.
                </Text>
              ) : (
                active.map((tier) => {
                  const unlocked = previewCents >= (tier.thresholdCents || 0);
                  return (
                    <Card key={tier.id}>
                      <BlockStack gap="100">
                        <Text as="span" fontWeight="semibold">
                          {tier.config?.icon ? `${tier.config.icon} ` : ""}
                          {tier.name}
                        </Text>
                        <Text as="span" tone="subdued">
                          {money(tier.thresholdCents || 0)} · {tier.type}
                        </Text>
                        <Text as="span" tone={unlocked ? "success" : "subdued"}>
                          {unlocked
                            ? tier.config?.unlockedMessage || "Unlocked"
                            : (
                                tier.config?.progressMessage ||
                                "Spend {{remaining}} more"
                              ).replace(
                                "{{remaining}}",
                                money(
                                  Math.max(
                                    0,
                                    (tier.thresholdCents || 0) - previewCents,
                                  ),
                                ),
                              ).replace("{{name}}", tier.name)}
                        </Text>
                      </BlockStack>
                    </Card>
                  );
                })
              )}
            </InlineStack>
          </BlockStack>
        </Card>

        {campaigns.length === 0 ? (
          <EmptyStateCard
            heading="No reward tiers"
            description="Create milestones like free shipping or percentage discounts tied to cart value."
            actionLabel="Add reward tier"
            onAction={openCreate}
          />
        ) : (
          <BlockStack gap="300">
            {campaigns.map((r) => (
              <Card key={r.id}>
                <InlineStack align="space-between" blockAlign="center" wrap>
                  <BlockStack gap="100">
                    <InlineStack gap="200">
                      <Text as="h3" variant="headingSm">
                        {r.name}
                      </Text>
                      <StatusBadge status={r.status} />
                    </InlineStack>
                    <Text as="p" tone="subdued">
                      {r.type} · threshold {money(r.thresholdCents || 0)}
                      {r.discountValue
                        ? ` · value ${r.discountValue}${r.type === "percentage" ? "%" : ""}`
                        : ""}
                      {r.shopifyDiscountId ? " · Shopify discount linked" : ""}
                    </Text>
                  </BlockStack>
                  <InlineStack gap="200">
                    <Button onClick={() => openEdit(r)}>Edit</Button>
                    <Button tone="critical" onClick={() => setDeleteId(r.id)}>
                      Delete
                    </Button>
                  </InlineStack>
                </InlineStack>
              </Card>
            ))}
          </BlockStack>
        )}
      </BlockStack>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit reward" : "Add reward"}
        primaryAction={{ content: "Save", onAction: save, loading: saving }}
        secondaryActions={[
          { content: "Cancel", onAction: () => setModalOpen(false) },
        ]}
      >
        <Modal.Section>
          <FormLayout>
            <TextField
              label="Reward name"
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
              autoComplete="off"
            />
            <Select
              label="Reward type"
              options={[
                { label: "Free shipping", value: "free_shipping" },
                { label: "Percentage discount", value: "percentage" },
                { label: "Fixed amount", value: "fixed" },
                { label: "Free gift", value: "gift" },
              ]}
              value={form.type}
              onChange={(v) =>
                setForm({ ...form, type: v as RewardCampaignInput["type"] })
              }
            />
            <TextField
              label="Minimum cart amount ($)"
              type="number"
              value={String((form.thresholdCents || 0) / 100)}
              onChange={(v) =>
                setForm({
                  ...form,
                  thresholdCents: Math.round(Number(v || 0) * 100),
                })
              }
              autoComplete="off"
            />
            {form.type === "percentage" || form.type === "fixed" ? (
              <TextField
                label={
                  form.type === "percentage"
                    ? "Discount percent"
                    : "Discount amount ($)"
                }
                type="number"
                value={String(form.discountValue || 0)}
                onChange={(v) =>
                  setForm({ ...form, discountValue: Number(v || 0) })
                }
                autoComplete="off"
              />
            ) : null}
            <TextField
              label="Icon"
              value={form.config?.icon || ""}
              onChange={(v) =>
                setForm({
                  ...form,
                  config: { ...form.config, icon: v },
                })
              }
              autoComplete="off"
            />
            <TextField
              label="Progress message"
              value={form.config?.progressMessage || ""}
              onChange={(v) =>
                setForm({
                  ...form,
                  config: { ...form.config, progressMessage: v },
                })
              }
              autoComplete="off"
              helpText="Use {{remaining}} and {{name}}"
            />
            <TextField
              label="Unlocked message"
              value={form.config?.unlockedMessage || ""}
              onChange={(v) =>
                setForm({
                  ...form,
                  config: { ...form.config, unlockedMessage: v },
                })
              }
              autoComplete="off"
            />
            <Select
              label="Status"
              options={[
                { label: "Draft", value: "draft" },
                { label: "Active", value: "active" },
                { label: "Paused", value: "paused" },
              ]}
              value={form.status}
              onChange={(v) =>
                setForm({
                  ...form,
                  status: v as RewardCampaignInput["status"],
                })
              }
            />
            {form.type === "gift" ? (
              <ResourcePickerButton
                type="product"
                multiple={false}
                label="Select gift product"
                selectedIds={
                  form.config?.giftProductId
                    ? [form.config.giftProductId]
                    : []
                }
                onSelect={(resources) => {
                  const product = resources[0];
                  setForm({
                    ...form,
                    config: {
                      ...form.config,
                      giftProductId: product?.id,
                      giftVariantId: product?.variants?.[0]?.id,
                    },
                  });
                }}
              />
            ) : null}
          </FormLayout>
        </Modal.Section>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete reward?"
        message="This removes the reward tier and attempts to delete the linked Shopify discount."
        destructive
        primaryActionLabel="Delete"
        onConfirm={() => void remove()}
        onClose={() => setDeleteId(null)}
      />
    </Page>
  );
}
