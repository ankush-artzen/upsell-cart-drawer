"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  FormLayout,
  IndexTable,
  InlineStack,
  Modal,
  Page,
  Select,
  Text,
  TextField,
  useIndexResourceState,
} from "@shopify/polaris";
import ResourcePickerButton, {
  type SelectedResource,
} from "@/components/shared/ResourcePickerButton";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyStateCard from "@/components/shared/EmptyStateCard";
import ConfirmModal from "@/components/shared/ConfirmModal";
import { apiFetch } from "@/lib/client/api";
import type { UpsellCampaignInput } from "@/lib/validations/cart-settings";
import { PlusIcon } from "@shopify/polaris-icons";

type Campaign = UpsellCampaignInput & {
  id: string;
  impressions: number;
  conversions: number;
  revenue: number;
};

const emptyForm = (): UpsellCampaignInput => ({
  name: "",
  type: "manual",
  status: "draft",
  priority: 0,
  config: {
    maxProducts: 3,
    displayTitle: "You may also like",
    headline: "",
    buttonText: "Add",
    productIds: [],
    triggerProductIds: [],
    triggerCollectionIds: [],
    variantIds: [],
    minCartValueCents: 0,
  },
  startsAt: null,
  endsAt: null,
});

export default function UpsellsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [type, setType] = useState("all");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UpsellCampaignInput>(emptyForm());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (search) params.set("search", search);
      if (status !== "all") params.set("status", status);
      if (type !== "all") params.set("type", type);
      const data = await apiFetch<{ campaigns: Campaign[] }>(
        `/api/upsells?${params.toString()}`,
      );
      setCampaigns(data.campaigns);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load");
    } finally {
      setLoading(false);
    }
  }, [search, status, type]);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setModalOpen(true);
  };

  const openEdit = (c: Campaign) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      type: c.type,
      status: c.status,
      priority: c.priority,
      config: {
        ...c.config,
        maxProducts: c.config?.maxProducts || 3,
      },
      startsAt: c.startsAt || null,
      endsAt: c.endsAt || null,
    });
    setModalOpen(true);
  };

  const save = async () => {
    setSaving(true);
    try {
      if (editingId) {
        await apiFetch(`/api/upsells/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch("/api/upsells", {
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

  const duplicate = async (c: Campaign) => {
    await apiFetch("/api/upsells", {
      method: "POST",
      body: JSON.stringify({
        name: `${c.name} (copy)`,
        type: c.type,
        status: "draft",
        priority: c.priority,
        config: c.config,
        startsAt: c.startsAt,
        endsAt: c.endsAt,
      }),
    });
    await load();
  };

  const toggleStatus = async (c: Campaign) => {
    await apiFetch(`/api/upsells/${c.id}`, {
      method: "PUT",
      body: JSON.stringify({
        status: c.status === "active" ? "paused" : "active",
      }),
    });
    await load();
  };

  const remove = async () => {
    if (!deleteId) return;
    await apiFetch(`/api/upsells/${deleteId}`, { method: "DELETE" });
    setDeleteId(null);
    await load();
  };

  const resourceName = { singular: "campaign", plural: "campaigns" };
  const { selectedResources, allResourcesSelected, handleSelectionChange } =
    useIndexResourceState(campaigns);

  const rows = useMemo(
    () =>
      campaigns.map((c, index) => (
        <IndexTable.Row
          id={c.id}
          key={c.id}
          position={index}
          selected={selectedResources.includes(c.id)}
        >
          <IndexTable.Cell>
            <Text as="span" fontWeight="semibold">
              {c.name}
            </Text>
          </IndexTable.Cell>
          <IndexTable.Cell>{c.type}</IndexTable.Cell>
          <IndexTable.Cell>
            <StatusBadge status={c.status} />
          </IndexTable.Cell>
          <IndexTable.Cell>{c.priority}</IndexTable.Cell>
          <IndexTable.Cell>{c.impressions}</IndexTable.Cell>
          <IndexTable.Cell>{c.conversions}</IndexTable.Cell>
          <IndexTable.Cell>${(c.revenue || 0).toFixed(2)}</IndexTable.Cell>
          <IndexTable.Cell>
            <InlineStack gap="200">
              <Button size="slim" onClick={() => openEdit(c)}>
                Edit
              </Button>
              <Button size="slim" onClick={() => void duplicate(c)}>
                Duplicate
              </Button>
              <Button size="slim" onClick={() => void toggleStatus(c)}>
                {c.status === "active" ? "Pause" : "Activate"}
              </Button>
              <Button size="slim" tone="critical" onClick={() => setDeleteId(c.id)}>
                Delete
              </Button>
            </InlineStack>
          </IndexTable.Cell>
        </IndexTable.Row>
      )),
    [campaigns, selectedResources],
  );

  return (
    <Page
      title="Upsells & cross-sells"
      subtitle="Recommend products in the cart drawer based on products, collections, or cart value."
      primaryAction={{
        content: "Create campaign",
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
          <InlineStack gap="300" wrap>
            <div style={{ minWidth: 220 }}>
              <TextField
                label="Search"
                labelHidden
                placeholder="Search campaigns"
                value={search}
                onChange={setSearch}
                autoComplete="off"
                clearButton
                onClearButtonClick={() => setSearch("")}
              />
            </div>
            <Select
              label="Status"
              labelHidden
              options={[
                { label: "All statuses", value: "all" },
                { label: "Active", value: "active" },
                { label: "Draft", value: "draft" },
                { label: "Paused", value: "paused" },
              ]}
              value={status}
              onChange={setStatus}
            />
            <Select
              label="Type"
              labelHidden
              options={[
                { label: "All types", value: "all" },
                { label: "Manual", value: "manual" },
                { label: "Product", value: "product" },
                { label: "Collection", value: "collection" },
                { label: "Cart value", value: "cart_value" },
                { label: "Auto", value: "auto" },
              ]}
              value={type}
              onChange={setType}
            />
            <Button onClick={() => void load()} loading={loading}>
              Refresh
            </Button>
          </InlineStack>
        </Card>

        {!loading && campaigns.length === 0 ? (
          <EmptyStateCard
            heading="No upsell campaigns yet"
            description="Create your first campaign to recommend products in the cart drawer."
            actionLabel="Create campaign"
            onAction={openCreate}
          />
        ) : (
          <Card padding="0">
            <IndexTable
              resourceName={resourceName}
              itemCount={campaigns.length}
              selectedItemsCount={
                allResourcesSelected ? "All" : selectedResources.length
              }
              onSelectionChange={handleSelectionChange}
              headings={[
                { title: "Name" },
                { title: "Type" },
                { title: "Status" },
                { title: "Priority" },
                { title: "Impressions" },
                { title: "Conversions" },
                { title: "Revenue" },
                { title: "Actions" },
              ]}
              loading={loading}
            >
              {rows}
            </IndexTable>
          </Card>
        )}
      </BlockStack>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit campaign" : "Create campaign"}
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
            <Select
              label="Campaign type"
              options={[
                { label: "Manual recommendations", value: "manual" },
                { label: "Product-based", value: "product" },
                { label: "Collection-based", value: "collection" },
                { label: "Cart value", value: "cart_value" },
                { label: "Auto", value: "auto" },
              ]}
              value={form.type}
              onChange={(v) =>
                setForm({ ...form, type: v as UpsellCampaignInput["type"] })
              }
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
                  status: v as UpsellCampaignInput["status"],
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
              label="Display title"
              value={form.config.displayTitle || ""}
              onChange={(v) =>
                setForm({
                  ...form,
                  config: { ...form.config, displayTitle: v },
                })
              }
              autoComplete="off"
            />
            <TextField
              label="Max recommendations"
              type="number"
              value={String(form.config.maxProducts || 3)}
              onChange={(v) =>
                setForm({
                  ...form,
                  config: { ...form.config, maxProducts: Number(v || 3) },
                })
              }
              autoComplete="off"
            />
            <TextField
              label="Minimum cart value ($)"
              type="number"
              value={String((form.config.minCartValueCents || 0) / 100)}
              onChange={(v) =>
                setForm({
                  ...form,
                  config: {
                    ...form.config,
                    minCartValueCents: Math.round(Number(v || 0) * 100),
                  },
                })
              }
              autoComplete="off"
            />
            <InlineStack gap="300">
              <ResourcePickerButton
                type="product"
                label="Trigger products"
                selectedIds={form.config.triggerProductIds || []}
                onSelect={(resources: SelectedResource[]) =>
                  setForm({
                    ...form,
                    config: {
                      ...form.config,
                      triggerProductIds: resources.map((r) => r.id),
                    },
                  })
                }
              />
              <ResourcePickerButton
                type="collection"
                label="Trigger collections"
                selectedIds={form.config.triggerCollectionIds || []}
                onSelect={(resources) =>
                  setForm({
                    ...form,
                    config: {
                      ...form.config,
                      triggerCollectionIds: resources.map((r) => r.id),
                    },
                  })
                }
              />
              <ResourcePickerButton
                type="product"
                label="Recommended products"
                selectedIds={form.config.productIds || []}
                onSelect={(resources) =>
                  setForm({
                    ...form,
                    config: {
                      ...form.config,
                      productIds: resources.map((r) => r.id),
                      variantIds: resources.flatMap(
                        (r) => r.variants?.map((v) => v.id) || [],
                      ),
                    },
                  })
                }
              />
            </InlineStack>
            <Text as="p" tone="subdued">
              Triggers: {(form.config.triggerProductIds || []).length} products,{" "}
              {(form.config.triggerCollectionIds || []).length} collections ·
              Recommended: {(form.config.productIds || []).length} products
            </Text>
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
        title="Delete campaign?"
        message="This permanently deletes the upsell campaign."
        primaryActionLabel="Delete"
        destructive
        onConfirm={() => void remove()}
        onClose={() => setDeleteId(null)}
      />
    </Page>
  );
}
