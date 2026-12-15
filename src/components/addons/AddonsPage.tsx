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
import type { ProductAddonInput } from "@/lib/validations/cart-settings";
import { PlusIcon } from "@shopify/polaris-icons";

type Addon = ProductAddonInput & { id: string };

const emptyForm = (): ProductAddonInput => ({
  name: "",
  type: "gift_wrapping",
  status: "draft",
  productId: "",
  variantId: "",
  title: "",
  description: "",
  imageUrl: "",
  position: "below_items",
  sortOrder: 0,
});

export default function AddonsPage() {
  const [addons, setAddons] = useState<Addon[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductAddonInput>(emptyForm());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ addons: Addon[] }>("/api/addons");
      setAddons(data.addons);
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
        await apiFetch(`/api/addons/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(form),
        });
      } else {
        await apiFetch("/api/addons", {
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
    await apiFetch(`/api/addons/${deleteId}`, { method: "DELETE" });
    setDeleteId(null);
    await load();
  };

  if (loading) {
    return <PageLoading title="Product add-ons" cards={2} />;
  }

  return (
    <Page
      title="Product add-ons"
      subtitle="Offer gift wrapping, shipping protection, warranties, and accessories in the cart."
      primaryAction={{
        content: "Add add-on",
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

        <Card>
          <BlockStack gap="200">
            <Text as="h3" variant="headingSm">
              Cart drawer preview
            </Text>
            {(addons.filter((a) => a.status === "active")[0] || form).title ? (
              <div
                style={{
                  border: "1px solid #e1e3e5",
                  borderRadius: 8,
                  padding: 12,
                  display: "flex",
                  gap: 12,
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 6,
                    background: "#d8dde3",
                    backgroundImage: form.imageUrl
                      ? `url(${form.imageUrl})`
                      : undefined,
                    backgroundSize: "cover",
                  }}
                />
                <div>
                  <strong>
                    {(addons.find((a) => a.status === "active") || form).title ||
                      "Add-on title"}
                  </strong>
                  <div style={{ color: "#6d7175", fontSize: 13 }}>
                    {(
                      addons.find((a) => a.status === "active") || form
                    ).description || "Description"}
                  </div>
                </div>
              </div>
            ) : (
              <Text as="p" tone="subdued">
                Configure an add-on to see a preview.
              </Text>
            )}
          </BlockStack>
        </Card>

        {addons.length === 0 ? (
          <EmptyStateCard
            heading="No product add-ons"
            description="Offer gift wrapping, shipping protection, warranties, and more."
            actionLabel="Add add-on"
            onAction={() => {
              setEditingId(null);
              setForm(emptyForm());
              setModalOpen(true);
            }}
          />
        ) : (
          addons.map((a) => (
            <Card key={a.id}>
              <InlineStack align="space-between" blockAlign="center" wrap>
                <BlockStack gap="100">
                  <InlineStack gap="200">
                    <Text as="h3" variant="headingSm">
                      {a.title || a.name}
                    </Text>
                    <StatusBadge status={a.status} />
                  </InlineStack>
                  <Text as="p" tone="subdued">
                    {a.type} · {a.position}
                  </Text>
                </BlockStack>
                <InlineStack gap="200">
                  <Button
                    onClick={() => {
                      setEditingId(a.id);
                      setForm({
                        name: a.name,
                        type: a.type,
                        status: a.status,
                        productId: a.productId,
                        variantId: a.variantId,
                        title: a.title,
                        description: a.description,
                        imageUrl: a.imageUrl || "",
                        position: a.position,
                        sortOrder: a.sortOrder,
                      });
                      setModalOpen(true);
                    }}
                  >
                    Edit
                  </Button>
                  <Button tone="critical" onClick={() => setDeleteId(a.id)}>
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
        title={editingId ? "Edit add-on" : "Create add-on"}
        primaryAction={{ content: "Save", onAction: save, loading: saving }}
        secondaryActions={[
          { content: "Cancel", onAction: () => setModalOpen(false) },
        ]}
      >
        <Modal.Section>
          <FormLayout>
            <TextField
              label="Internal name"
              value={form.name}
              onChange={(v) => setForm({ ...form, name: v })}
              autoComplete="off"
            />
            <Select
              label="Type"
              options={[
                { label: "Gift wrapping", value: "gift_wrapping" },
                { label: "Shipping protection", value: "shipping_protection" },
                { label: "Accessory", value: "accessory" },
                { label: "Extended warranty", value: "warranty" },
                { label: "Premium packaging", value: "packaging" },
              ]}
              value={form.type}
              onChange={(v) =>
                setForm({ ...form, type: v as ProductAddonInput["type"] })
              }
            />
            <ResourcePickerButton
              type="product"
              multiple={false}
              label="Select add-on product"
              selectedIds={form.productId ? [form.productId] : []}
              onSelect={(resources) => {
                const p = resources[0];
                setForm({
                  ...form,
                  productId: p?.id || "",
                  variantId: p?.variants?.[0]?.id || "",
                  title: form.title || p?.title || "",
                  imageUrl:
                    form.imageUrl || p?.images?.[0]?.originalSrc || "",
                });
              }}
            />
            <TextField
              label="Display title"
              value={form.title}
              onChange={(v) => setForm({ ...form, title: v })}
              autoComplete="off"
            />
            <TextField
              label="Description"
              value={form.description}
              onChange={(v) => setForm({ ...form, description: v })}
              multiline={3}
              autoComplete="off"
            />
            <TextField
              label="Image URL"
              value={form.imageUrl || ""}
              onChange={(v) => setForm({ ...form, imageUrl: v })}
              autoComplete="off"
            />
            <Select
              label="Display position"
              options={[
                { label: "Below items", value: "below_items" },
                { label: "Above checkout", value: "above_checkout" },
                { label: "Footer", value: "footer" },
              ]}
              value={form.position}
              onChange={(v) =>
                setForm({
                  ...form,
                  position: v as ProductAddonInput["position"],
                })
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
                  status: v as ProductAddonInput["status"],
                })
              }
            />
          </FormLayout>
        </Modal.Section>
      </Modal>

      <ConfirmModal
        open={Boolean(deleteId)}
        title="Delete add-on?"
        message="This permanently deletes the product add-on."
        destructive
        primaryActionLabel="Delete"
        onConfirm={() => void remove()}
        onClose={() => setDeleteId(null)}
      />
    </Page>
  );
}
