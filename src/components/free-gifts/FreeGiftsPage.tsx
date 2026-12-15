"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  Checkbox,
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
import type { FreeGiftCampaignInput } from "@/lib/validations/cart-settings";
import { PlusIcon } from "@shopify/polaris-icons";

type Campaign = FreeGiftCampaignInput & { id: string };

const emptyForm = (): FreeGiftCampaignInput => ({
  name: "",
  status: "draft",
  priority: 0,
  giftProductId: "",
  giftVariantId: "",
  minCartAmountCents: 0,
  requiredProductIds: [],
  requiredCollectionIds: [],
  maxGiftQuantity: 1,
  autoAdd: true,
  autoRemove: true,
  startsAt: null,
  endsAt: null,
});

export default function FreeGiftsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FreeGiftCampaignInput>(emptyForm());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ campaigns: Campaign[] }>("/api/free-gifts");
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

  const save = async () => {
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/api/free-gifts/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch("/api/free-gifts", {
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
    await apiFetch(`/api/free-gifts/${deleteId}`, { method: "DELETE" });
    setDeleteId(null);
    await load();
  };

  if (loading) {
    return <PageLoading title="Free gifts" cards={2} />;
  }

  return (
    <Page
      title="Free gifts"
      subtitle="Automatically add free gift products when shoppers meet cart conditions."
      primaryAction={{
        content: "Create gift campaign",
        icon: PlusIcon,
        onAction: () => {
          setEditingId(null);
          setForm(emptyForm());
          setModalOpen(true);
        },
      }}
    >
      <BlockStack gap="400">
        {error ? (
          <Banner tone="critical" onDismiss={() => setError(null)}>
            <p>{error}</p>
          </Banner>
        ) : null}

        {campaigns.length === 0 ? (
          <EmptyStateCard
            heading="No free gift campaigns"
            description="Automatically add a gift when cart conditions are met."
            actionLabel="Create gift campaign"
            onAction={() => {
              setEditingId(null);
              setForm(emptyForm());
              setModalOpen(true);
            }}
          />
        ) : (
          campaigns.map((c) => (
            <Card key={c.id}>
              <InlineStack align="space-between" blockAlign="center" wrap>
                <BlockStack gap="100">
                  <InlineStack gap="200">
                    <Text as="h3" variant="headingSm">
                      {c.name}
                    </Text>
                    <StatusBadge status={c.status} />
                  </InlineStack>
                  <Text as="p" tone="subdued">
                    Min cart ${((c.minCartAmountCents || 0) / 100).toFixed(2)} ·
                    max qty {c.maxGiftQuantity} ·{" "}
                    {c.autoAdd ? "auto-add" : "manual"} /{" "}
                    {c.autoRemove ? "auto-remove" : "keep"}
                  </Text>
                </BlockStack>
                <InlineStack gap="200">
                  <Button
                    onClick={() => {
                      setEditingId(c.id);
                      setForm({
                        name: c.name,
                        status: c.status,
                        priority: c.priority,
                        giftProductId: c.giftProductId,
                        giftVariantId: c.giftVariantId,
                        minCartAmountCents: c.minCartAmountCents,
                        requiredProductIds: c.requiredProductIds || [],
                        requiredCollectionIds: c.requiredCollectionIds || [],
                        maxGiftQuantity: c.maxGiftQuantity,
                        autoAdd: c.autoAdd,
                        autoRemove: c.autoRemove,
                        startsAt: c.startsAt || null,
                        endsAt: c.endsAt || null,
                      });
                      setModalOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button tone="critical" onClick={() => setDeleteId(c.id)}>
                    Delete
                  </Button>
                </InlineStack>
              </InlineStack>
            </Card>
          ))
        )}
      </BlockStack>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit free gift" : "Create free gift"}
        primaryAction={{ content: "Save", onAction: save, loading: saving }}
        secondaryActions={[
          { content: "Cancel", onAction: () => setModalOpen(false) },
        ]}
      >
        <Modal.Section>
          <FormLayout>
            <TextField
              label="Campaign name"
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
              autoComplete="off"
            />
            <ResourcePickerButton
              type="product"
              multiple={false}
              label="Select gift product"
              selectedIds={form.giftProductId ? [form.giftProductId] : []}
              onSelect={(resources) => {
                const p = resources[0];
                setForm({
                  ...form,
                  giftProductId: p?.id || "",
                  giftVariantId: p?.variants?.[0]?.id || "",
                });
              }}
            />
            <Text as="p" tone="subdued">
              Gift: {form.giftProductId || "none"} / variant{" "}
              {form.giftVariantId || "none"}
            </Text>
            <TextField
              label="Minimum cart amount ($)"
              type="number"
              value={String((form.minCartAmountCents || 0) / 100)}
              onChange={(v) =>
                setForm({
                  ...form,
                  minCartAmountCents: Math.round(Number(v || 0) * 100),
                })
              }
              autoComplete="off"
            />
            <ResourcePickerButton
              type="product"
              label="Required products"
              selectedIds={form.requiredProductIds}
              onSelect={(resources) =>
                setForm({
                  ...form,
                  requiredProductIds: resources.map((r) => r.id),
                })
              }
            />
            <ResourcePickerButton
              type="collection"
              label="Required collections"
              selectedIds={form.requiredCollectionIds}
              onSelect={(resources) =>
                setForm({
                  ...form,
                  requiredCollectionIds: resources.map((r) => r.id),
                })
              }
            />
            <TextField
              label="Max gift quantity"
              type="number"
              value={String(form.maxGiftQuantity)}
              onChange={(v) =>
                setForm({ ...form, maxGiftQuantity: Number(v || 1) })
              }
              autoComplete="off"
            />
            <Checkbox
              label="Automatically add gift"
              checked={form.autoAdd}
              onChange={(v) => setForm({ ...form, autoAdd: v })}
            />
            <Checkbox
              label="Automatically remove ineligible gift"
              checked={form.autoRemove}
              onChange={(v) => setForm({ ...form, autoRemove: v })}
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
                  status: v as FreeGiftCampaignInput["status"],
                })
              }
            />
            <TextField
              label="Priority"
              type="number"
              value={String(form.priority)}
              onChange={(v) => setForm({ ...form, priority: Number(v || 0) })}
              autoComplete="off"
            />
            <TextField
              label="Start date"
              type="date"
              value={form.startsAt?.slice(0, 10) || ""}
              onChange={(v) =>
                setForm({
                  ...form,
                  startsAt: v ? new Date(v).toISOString() : null,
                })
              }
              autoComplete="off"
            />
            <TextField
              label="End date"
              type="date"
              value={form.endsAt?.slice(0, 10) || ""}
              onChange={(v) =>
                setForm({
                  ...form,
                  endsAt: v ? new Date(v).toISOString() : null,
                })
              }
              autoComplete="off"
            />
          </FormLayout>
        </Modal.Section>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete free gift campaign?"
        message="This permanently deletes the campaign."
        destructive
        primaryActionLabel="Delete"
        onConfirm={() => void remove()}
        onClose={() => setDeleteId(null)}
      />
    </Page>
  );
}
