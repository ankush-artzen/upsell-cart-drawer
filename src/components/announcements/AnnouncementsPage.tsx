"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  Checkbox,
  FormLayout,
  InlineStack,
  Layout,
  Modal,
  Page,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import CartPreview, {
  type PreviewMode,
} from "@/components/cart-editor/CartPreview";
import StatusBadge from "@/components/shared/StatusBadge";
import EmptyStateCard from "@/components/shared/EmptyStateCard";
import ConfirmModal from "@/components/shared/ConfirmModal";
import ColorField from "@/components/shared/ColorField";
import PageLoading from "@/components/shared/PageLoading";
import { apiFetch } from "@/lib/client/api";
import { DEFAULT_CART_SETTINGS } from "@/lib/cart/defaults";
import { normalizeCartSettings } from "@/lib/cart/normalize";
import type {
  AnnouncementInput,
  CartSettingsData,
} from "@/lib/validations/cart-settings";
import { PlusIcon } from "@shopify/polaris-icons";
import styles from "./Announcements.module.css";

type Announcement = AnnouncementInput & { id: string };

const emptyForm = (): AnnouncementInput => ({
  title: "",
  message: "Free shipping on orders over $75",
  backgroundColor: "#111111",
  textColor: "#ffffff",
  fontSize: 13,
  icon: "",
  countdownEnabled: false,
  countdownEndAt: null,
  startsAt: null,
  endsAt: null,
  position: "top",
  status: "active",
  sortOrder: 0,
});

function clampFontSize(value: unknown) {
  const n = Number(value);
  if (!Number.isFinite(n)) return 13;
  return Math.min(24, Math.max(10, Math.round(n)));
}

function withAnnouncementPreview(
  base: CartSettingsData,
  campaign: AnnouncementInput,
): CartSettingsData {
  const modules = [...(base.modules || DEFAULT_CART_SETTINGS.modules)];
  const announcementsIdx = modules.findIndex((m) => m.id === "announcements");
  if (announcementsIdx >= 0) {
    modules[announcementsIdx] = {
      ...modules[announcementsIdx],
      enabled: true,
    };
  }

  if (campaign.position === "footer") {
    const [announcementMod] = modules.splice(
      Math.max(0, announcementsIdx),
      announcementsIdx >= 0 ? 1 : 0,
    );
    if (announcementMod) {
      const checkoutIdx = modules.findIndex((m) => m.id === "checkout");
      modules.splice(
        checkoutIdx >= 0 ? checkoutIdx : modules.length,
        0,
        announcementMod,
      );
    }
  } else if (campaign.position === "below_header") {
    const [announcementMod] = modules.splice(
      Math.max(0, announcementsIdx),
      announcementsIdx >= 0 ? 1 : 0,
    );
    if (announcementMod) {
      modules.splice(0, 0, announcementMod);
    }
  }

  const normalized = normalizeCartSettings({
    ...base,
    modules,
    typography: {
      ...base.typography,
      announcementSize: campaign.fontSize || base.typography.announcementSize,
    },
    announcement: {
      enabled: true,
      text: campaign.message,
      background: campaign.backgroundColor,
      textColor: campaign.textColor,
      icon: campaign.icon || "",
    },
    countdown: {
      enabled: Boolean(campaign.countdownEnabled),
      endAt: campaign.countdownEndAt || null,
      label: "Offer ends in",
    },
  });

  return normalized;
}

export default function AnnouncementsPage() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [cartSettings, setCartSettings] = useState<CartSettingsData>(
    DEFAULT_CART_SETTINGS,
  );
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AnnouncementInput>(emptyForm());
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [mode, setMode] = useState<PreviewMode>({
    device: "desktop",
    cartState: "populated",
  });
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [announcementData, cartData] = await Promise.all([
        apiFetch<{ announcements: Announcement[] }>("/api/announcements"),
        apiFetch<{ settings: CartSettingsData }>("/api/cart-settings").catch(
          () => ({ settings: DEFAULT_CART_SETTINGS }),
        ),
      ]);
      setItems(announcementData.announcements);
      setCartSettings(normalizeCartSettings(cartData.settings));
      setSelectedId((prev) => {
        if (
          prev &&
          announcementData.announcements.some((item) => item.id === prev)
        ) {
          return prev;
        }
        const active = announcementData.announcements.find(
          (item) => item.status === "active",
        );
        return active?.id || announcementData.announcements[0]?.id || null;
      });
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
      const payload = { ...form, fontSize: clampFontSize(form.fontSize) };
      if (editingId) {
        await apiFetch(`/api/announcements/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        const created = await apiFetch<{ announcement?: Announcement }>(
          "/api/announcements",
          {
            method: "POST",
            body: JSON.stringify(payload),
          },
        );
        if (created.announcement?.id) {
          setSelectedId(created.announcement.id);
        }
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
    await apiFetch(`/api/announcements/${deleteId}`, { method: "DELETE" });
    setDeleteId(null);
    await load();
  };

  const previewCampaign = useMemo(() => {
    if (modalOpen) return form;
    const selected = items.find((item) => item.id === selectedId);
    if (selected) {
      return {
        title: selected.title,
        message: selected.message,
        backgroundColor: selected.backgroundColor,
        textColor: selected.textColor,
        fontSize: selected.fontSize,
        icon: selected.icon,
        countdownEnabled: selected.countdownEnabled,
        countdownEndAt: selected.countdownEndAt || null,
        startsAt: selected.startsAt || null,
        endsAt: selected.endsAt || null,
        position: selected.position,
        status: selected.status,
        sortOrder: selected.sortOrder,
      } satisfies AnnouncementInput;
    }
    return emptyForm();
  }, [form, items, modalOpen, selectedId]);

  const previewSettings = useMemo(
    () => withAnnouncementPreview(cartSettings, previewCampaign),
    [cartSettings, previewCampaign],
  );

  if (loading) {
    return <PageLoading title="Announcements" cards={2} />;
  }

  return (
    <Page
      title="Announcements"
      subtitle="Add banners and countdown messages inside the cart drawer to drive urgency and trust."
      primaryAction={{
        content: "Create announcement",
        icon: PlusIcon,
        onAction: () => {
          setEditingId(null);
          setForm(emptyForm());
          setModalOpen(true);
        },
      }}
    >
      <Layout>
        {error ? (
          <Layout.Section>
            <Banner tone="critical" onDismiss={() => setError(null)}>
              <p>{error}</p>
            </Banner>
          </Layout.Section>
        ) : null}
        {items.some((item) => item.status !== "active") &&
        !items.some((item) => item.status === "active") ? (
          <Layout.Section>
            <Banner tone="warning">
              <p>
                No active announcements. Set status to Active and save — only
                active campaigns appear in the live cart drawer.
              </p>
            </Banner>
          </Layout.Section>
        ) : null}

        <Layout.Section>
          <div
            className={`${styles.workspace} ${styles.workspaceWithPreview}`}
          >
            <div className={styles.editorPane}>
              <BlockStack gap="400">
                {items.length === 0 ? (
                  <EmptyStateCard
                    heading="No announcements"
                    description="Add banners and countdown messages to the cart drawer."
                    actionLabel="Create announcement"
                    onAction={() => {
                      setEditingId(null);
                      setForm(emptyForm());
                      setModalOpen(true);
                    }}
                  />
                ) : (
                  items.map((a) => (
                    <Card key={a.id}>
                      <InlineStack
                        align="space-between"
                        blockAlign="center"
                        wrap
                      >
                        <BlockStack gap="100">
                          <InlineStack gap="200">
                            <Text as="h3" variant="headingSm">
                              {a.title}
                            </Text>
                            <StatusBadge status={a.status} />
                            {selectedId === a.id && !modalOpen ? (
                              <Text as="span" tone="success" variant="bodySm">
                                Previewing
                              </Text>
                            ) : null}
                          </InlineStack>
                          <Text as="p" tone="subdued">
                            {a.message}
                          </Text>
                        </BlockStack>
                        <InlineStack gap="200">
                          <Button
                            onClick={() => {
                              setSelectedId(a.id);
                            }}
                          >
                            Preview
                          </Button>
                          <Button
                            onClick={() => {
                              setEditingId(a.id);
                              setSelectedId(a.id);
                              setForm({
                                title: a.title,
                                message: a.message,
                                backgroundColor: a.backgroundColor,
                                textColor: a.textColor,
                                fontSize: clampFontSize(a.fontSize),
                                icon: a.icon,
                                countdownEnabled: a.countdownEnabled,
                                countdownEndAt: a.countdownEndAt || null,
                                startsAt: a.startsAt || null,
                                endsAt: a.endsAt || null,
                                position: a.position,
                                status: a.status,
                                sortOrder: a.sortOrder,
                              });
                              setModalOpen(true);
                            }}
                          >
                            Edit
                          </Button>
                          <Button
                            tone="critical"
                            onClick={() => setDeleteId(a.id)}
                          >
                            Delete
                          </Button>
                        </InlineStack>
                      </InlineStack>
                    </Card>
                  ))
                )}
              </BlockStack>
            </div>

            <aside className={styles.previewPane} aria-label="Live preview">
              <Card>
                <div className={styles.previewCard}>
                  <InlineStack align="space-between" blockAlign="center">
                    <Text as="h2" variant="headingSm">
                      Live preview
                    </Text>
                    {modalOpen ? (
                      <Text as="span" tone="subdued" variant="bodySm">
                        Editing draft
                      </Text>
                    ) : null}
                  </InlineStack>
                  <div className={styles.previewControls}>
                    <Button
                      size="slim"
                      pressed={mode.device === "desktop"}
                      onClick={() =>
                        setMode((m) => ({ ...m, device: "desktop" }))
                      }
                    >
                      Desktop
                    </Button>
                    <Button
                      size="slim"
                      pressed={mode.device === "mobile"}
                      onClick={() =>
                        setMode((m) => ({ ...m, device: "mobile" }))
                      }
                    >
                      Mobile
                    </Button>
                    <Button
                      size="slim"
                      pressed={mode.cartState === "empty"}
                      onClick={() =>
                        setMode((m) => ({ ...m, cartState: "empty" }))
                      }
                    >
                      Empty
                    </Button>
                    <Button
                      size="slim"
                      pressed={mode.cartState === "populated"}
                      onClick={() =>
                        setMode((m) => ({ ...m, cartState: "populated" }))
                      }
                    >
                      Populated
                    </Button>
                  </div>
                  <CartPreview
                    settings={previewSettings}
                    mode={mode}
                    compact
                  />
                </div>
              </Card>
            </aside>
          </div>
        </Layout.Section>
      </Layout>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit announcement" : "Create announcement"}
        primaryAction={{ content: "Save", onAction: save, loading: saving }}
        secondaryActions={[
          { content: "Cancel", onAction: () => setModalOpen(false) },
        ]}
      >
        <Modal.Section>
          <FormLayout>
            <TextField
              label="Title"
              value={form.title}
              onChange={(v) => setForm({ ...form, title: v })}
              autoComplete="off"
            />
            <TextField
              label="Message"
              value={form.message}
              onChange={(v) => setForm({ ...form, message: v })}
              autoComplete="off"
            />
            <ColorField
              label="Background color"
              value={form.backgroundColor}
              onChange={(v) => setForm({ ...form, backgroundColor: v })}
            />
            <ColorField
              label="Text color"
              value={form.textColor}
              onChange={(v) => setForm({ ...form, textColor: v })}
            />
            <TextField
              label="Font size"
              type="number"
              min={10}
              max={24}
              value={String(form.fontSize)}
              onChange={(v) =>
                setForm({ ...form, fontSize: clampFontSize(v || 13) })
              }
              autoComplete="off"
              helpText="10–24px"
            />
            <TextField
              label="Icon"
              value={form.icon}
              onChange={(v) => setForm({ ...form, icon: v })}
              autoComplete="off"
              helpText="Optional emoji or short symbol shown before the message."
            />
            <Checkbox
              label="Countdown timer"
              checked={form.countdownEnabled}
              onChange={(v) => setForm({ ...form, countdownEnabled: v })}
            />
            {form.countdownEnabled ? (
              <TextField
                label="Countdown end"
                type="datetime-local"
                value={
                  form.countdownEndAt ? form.countdownEndAt.slice(0, 16) : ""
                }
                onChange={(v) =>
                  setForm({
                    ...form,
                    countdownEndAt: v ? new Date(v).toISOString() : null,
                  })
                }
                autoComplete="off"
              />
            ) : null}
            <Select
              label="Position"
              options={[
                { label: "Top", value: "top" },
                { label: "Below header", value: "below_header" },
                { label: "Footer", value: "footer" },
              ]}
              value={form.position}
              onChange={(v) =>
                setForm({
                  ...form,
                  position: v as AnnouncementInput["position"],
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
                  status: v as AnnouncementInput["status"],
                })
              }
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
        title="Delete announcement?"
        message="This permanently deletes the announcement."
        destructive
        primaryActionLabel="Delete"
        onConfirm={() => void remove()}
        onClose={() => setDeleteId(null)}
      />
    </Page>
  );
}
