"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banner,
  Button,
  Card,
  InlineStack,
  Layout,
  Page,
  Text,
  Badge,
} from "@shopify/polaris";
import { PaintBrushFlatIcon, ViewIcon } from "@shopify/polaris-icons";
import CartPreview, {
  type PreviewDiscountOffer,
  type PreviewMode,
} from "@/components/cart-editor/CartPreview";
import TemplateGallery from "@/components/cart-editor/templates/TemplateGallery";
import EditorNav, {
  type EditorSection,
} from "@/components/cart-editor/editor/EditorNav";
import SectionPanel from "@/components/cart-editor/editor/SectionPanel";
import ConfirmModal from "@/components/shared/ConfirmModal";
import PageLoading from "@/components/shared/PageLoading";
import { apiFetch } from "@/lib/client/api";
import { DEFAULT_CART_SETTINGS } from "@/lib/cart/defaults";
import { normalizeCartSettings } from "@/lib/cart/normalize";
import {
  useAppBridgeSaveBar,
  useShopDomain,
  useThemeEditorUrl,
  useUnsavedChanges,
} from "@/lib/client/hooks";
import { rewardLabel } from "@/lib/discounts/labels";
import type { DiscountReward } from "@/lib/validations/discounts";
import type { CartSettingsData } from "@/lib/validations/cart-settings";
import styles from "./CartEditor.module.css";

export default function CartEditorPage() {
  const [settings, setSettings] = useState<CartSettingsData>(
    DEFAULT_CART_SETTINGS,
  );
  const [saved, setSaved] = useState<CartSettingsData>(DEFAULT_CART_SETTINGS);
  const [appEnabled, setAppEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [section, setSection] = useState<EditorSection>("design");
  const [resetOpen, setResetOpen] = useState(false);
  const [appliedTemplateId, setAppliedTemplateId] = useState<string | null>(
    null,
  );
  const [mode, setMode] = useState<PreviewMode>({
    device: "desktop",
    cartState: "populated",
  });
  const [discountOffers, setDiscountOffers] = useState<PreviewDiscountOffer[]>(
    [],
  );
  const [storeDomain, setStoreDomain] = useState<string | null>(null);
  const shop = useShopDomain();
  const activeShop = storeDomain || shop;
  const openThemeEditor = useThemeEditorUrl(activeShop);
  const dirty = useUnsavedChanges(
    { settings, appEnabled },
    { settings: saved, appEnabled },
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, discounts] = await Promise.all([
        apiFetch<{
          settings: CartSettingsData;
          appEnabled: boolean;
          shop?: { domain?: string };
        }>("/api/cart-settings"),
        apiFetch<{
          rules: Array<{
            id: string;
            title: string;
            description: string;
            status: string;
            reward: DiscountReward;
          }>;
        }>("/api/discounts").catch(() => ({ rules: [] })),
      ]);
      setDiscountOffers(
        (discounts.rules || [])
          .filter((rule) => rule.status === "active")
          .map((rule) => ({
            id: rule.id,
            title: rule.title,
            description: rule.description,
            reward: rewardLabel({
              type: rule.reward?.type || "cart_discount",
              valueType: rule.reward?.valueType || "percentage",
              value: Number(rule.reward?.value) || 0,
              giftProductId: rule.reward?.giftProductId || "",
              giftVariantId: rule.reward?.giftVariantId || "",
            }),
          })),
      );
      const normalized = normalizeCartSettings(data.settings);
      setSettings(normalized);
      setSaved(normalized);
      setAppEnabled(Boolean(data.appEnabled));
      setStoreDomain(data.shop?.domain || null);
      setAppliedTemplateId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings");
      const fallback = normalizeCartSettings(DEFAULT_CART_SETTINGS);
      setSettings(fallback);
      setSaved(fallback);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(async () => {
    setSaving(true);
    setMessage(null);
    setError(null);
    try {
      const payload = normalizeCartSettings(settings);
      const data = await apiFetch<{
        settings: CartSettingsData;
        appEnabled: boolean;
      }>("/api/cart-settings", {
        method: "PUT",
        body: JSON.stringify({ settings: payload, appEnabled }),
      });
      const normalized = normalizeCartSettings(data.settings);
      setSettings(normalized);
      setSaved(normalized);
      setAppEnabled(data.appEnabled);
      setMessage("Cart settings saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }, [settings, appEnabled]);

  const publish = async () => {
    setSaving(true);
    setError(null);
    try {
      const payload = normalizeCartSettings(settings);
      await apiFetch("/api/cart-settings", {
        method: "PUT",
        body: JSON.stringify({ settings: payload, appEnabled: true }),
      });
      const data = await apiFetch<{ settings: CartSettingsData }>(
        "/api/cart-settings/publish",
        { method: "POST" },
      );
      const normalized = normalizeCartSettings(data.settings);
      setSettings(normalized);
      setSaved(normalized);
      setAppEnabled(true);
      setMessage("Cart configuration published");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed");
    } finally {
      setSaving(false);
    }
  };

  const reset = async () => {
    setSaving(true);
    try {
      const data = await apiFetch<{ settings: CartSettingsData }>(
        "/api/cart-settings/reset",
        { method: "POST" },
      );
      const normalized = normalizeCartSettings(data.settings);
      setSettings(normalized);
      setSaved(normalized);
      setAppliedTemplateId(null);
      setResetOpen(false);
      setMessage("Reset to defaults");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setSaving(false);
    }
  };

  const discard = useCallback(() => {
    setSettings(saved);
    setAppliedTemplateId(null);
    setMessage("Discarded unsaved changes");
  }, [saved]);

  useAppBridgeSaveBar({
    dirty,
    saving,
    onSave: save,
    onDiscard: discard,
  });

  const update = useCallback(
    <K extends keyof CartSettingsData>(key: K, value: CartSettingsData[K]) => {
      setAppliedTemplateId(null);
      setSettings((prev) => normalizeCartSettings({ ...prev, [key]: value }));
    },
    [],
  );

  const updateMany = useCallback(
    (
      partial:
        | Partial<CartSettingsData>
        | ((prev: CartSettingsData) => Partial<CartSettingsData>),
    ) => {
      setAppliedTemplateId(null);
      setSettings((prev) => {
        const next = typeof partial === "function" ? partial(prev) : partial;
        return normalizeCartSettings({ ...prev, ...next });
      });
    },
    [],
  );

  const handleCreateFromScratch = () => {
    setSettings(normalizeCartSettings(DEFAULT_CART_SETTINGS));
    setAppliedTemplateId(null);
    setMessage(
      "Blank cart loaded. Customize it in Design, then save or publish.",
    );
    setSection("design");
  };

  const handleTemplateApply = (next: CartSettingsData, templateId: string) => {
    setSettings(normalizeCartSettings(next));
    setAppliedTemplateId(templateId);
    setMessage(
      "Template applied to the editor. Customize further, then save or publish when ready.",
    );
    setSection("design");
  };

  if (loading) {
    return <PageLoading title="Cart editor" cards={2} />;
  }

  const showLivePreview = true;

  return (
    <Page
      title="Cart editor"
      subtitle={
        activeShop
          ? `Saved only for ${activeShop}.`
          : "Create a cart from scratch or apply a template, then save and publish."
      }
      primaryAction={{
        content: "Save",
        onAction: save,
        loading: saving,
        disabled: !dirty,
      }}
      secondaryActions={[
        {
          content: "Publish",
          onAction: publish,
          icon: ViewIcon,
        },
        {
          content: "Preview storefront",
          onAction: () => {
            if (activeShop) window.open(`https://${activeShop}`, "_blank");
          },
        },
        { content: "Reset", onAction: () => setResetOpen(true) },
        {
          content: appEnabled ? "Disable app" : "Enable app",
          onAction: () => setAppEnabled((v) => !v),
        },
        {
          content: "Theme editor",
          onAction: openThemeEditor,
          icon: PaintBrushFlatIcon,
        },
      ]}
      titleMetadata={
        dirty ? (
          <Badge tone="attention">Unsaved changes</Badge>
        ) : appEnabled ? (
          <Badge tone="success">Live</Badge>
        ) : (
          <Badge>Draft</Badge>
        )
      }
    >
      <Layout>
        {message ? (
          <Layout.Section>
            <Banner tone="success" onDismiss={() => setMessage(null)}>
              <p>{message}</p>
            </Banner>
          </Layout.Section>
        ) : null}
        {error ? (
          <Layout.Section>
            <Banner tone="critical" onDismiss={() => setError(null)}>
              <p>{error}</p>
            </Banner>
          </Layout.Section>
        ) : null}

        <Layout.Section>
          <div
            className={[
              styles.workspace,
              showLivePreview ? styles.workspaceWithPreview : "",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            <div className={styles.editorPane}>
              <div className={styles.editorSplit}>
                <EditorNav
                  section={section}
                  onSelect={setSection}
                  settings={settings}
                />
                <Card>
                  <div className={styles.editorTabs}>
                    {section === "start" ? (
                      <TemplateGallery
                        settings={settings}
                        appliedTemplateId={appliedTemplateId}
                        onApply={handleTemplateApply}
                        onCreateFromScratch={handleCreateFromScratch}
                      />
                    ) : (
                      <SectionPanel
                        section={section}
                        settings={settings}
                        update={update}
                        updateMany={updateMany}
                      />
                    )}
                  </div>
                </Card>
              </div>
            </div>

            {showLivePreview ? (
              <aside className={styles.previewPane} aria-label="Live preview">
                <Card>
                  <div className={styles.previewCard}>
                    <InlineStack align="space-between" blockAlign="center">
                      <Text as="h2" variant="headingSm">
                        Live preview
                      </Text>
                      {appliedTemplateId ? (
                        <Badge tone="info">Template applied</Badge>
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
                      <Button
                        size="slim"
                        pressed={mode.cartState === "reward_unlocked"}
                        onClick={() =>
                          setMode((m) => ({
                            ...m,
                            cartState: "reward_unlocked",
                          }))
                        }
                      >
                        Reward unlocked
                      </Button>
                    </div>
                    <CartPreview
                      settings={settings}
                      mode={mode}
                      compact
                      discountOffers={discountOffers}
                    />
                  </div>
                </Card>
              </aside>
            ) : null}
          </div>
        </Layout.Section>
      </Layout>

      <ConfirmModal
        open={resetOpen}
        title="Reset cart settings?"
        message="This restores the default cart configuration. Unsaved changes will be lost. Campaigns on other pages are not affected."
        primaryActionLabel="Reset"
        destructive
        loading={saving}
        onConfirm={reset}
        onClose={() => setResetOpen(false)}
      />
    </Page>
  );
}
