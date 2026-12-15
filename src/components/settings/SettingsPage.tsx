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
  Layout,
  Page,
  Text,
  TextField,
} from "@shopify/polaris";
import ConfirmModal from "@/components/shared/ConfirmModal";
import PageLoading from "@/components/shared/PageLoading";
import { apiFetch } from "@/lib/client/api";
import { DEFAULT_CART_SETTINGS, MODULE_LABELS } from "@/lib/cart/defaults";
import {
  useShopDomain,
  useThemeEditorUrl,
  useUnsavedChanges,
  useAppBridgeSaveBar,
} from "@/lib/client/hooks";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

export default function SettingsPage() {
  const [settings, setSettings] = useState<CartSettingsData>(DEFAULT_CART_SETTINGS);
  const [saved, setSaved] = useState<CartSettingsData>(DEFAULT_CART_SETTINGS);
  const [appEnabled, setAppEnabled] = useState(false);
  const [savedAppEnabled, setSavedAppEnabled] = useState(false);
  const [shopInfo, setShopInfo] = useState<{
    domain?: string;
    name?: string | null;
    currencyCode?: string | null;
  }>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const shop = useShopDomain();
  const openThemeEditor = useThemeEditorUrl(shop || shopInfo.domain || null);
  const dirty = useUnsavedChanges(
    { settings, appEnabled },
    { settings: saved, appEnabled },
  );

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{
        settings: CartSettingsData;
        appEnabled: boolean;
        shop?: {
          domain: string;
          name?: string | null;
          currencyCode?: string | null;
        };
      }>("/api/cart-settings");
      setSettings(data.settings);
      setSaved(data.settings);
      setAppEnabled(data.appEnabled);
      setSavedAppEnabled(data.appEnabled);
      setShopInfo(data.shop || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = useCallback(async () => {
    setSaving(true);
    setError(null);
    try {
      const data = await apiFetch<{
        settings: CartSettingsData;
        appEnabled: boolean;
      }>("/api/cart-settings", {
        method: "PUT",
        body: JSON.stringify({ settings, appEnabled }),
      });
      setSettings(data.settings);
      setSaved(data.settings);
      setAppEnabled(data.appEnabled);
      setSavedAppEnabled(data.appEnabled);
      setMessage("Settings saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }, [settings, appEnabled]);

  useAppBridgeSaveBar({
    dirty,
    saving,
    onSave: save,
    onDiscard: () => {
      setSettings(saved);
      setAppEnabled(savedAppEnabled);
    },
  });

  const reset = async () => {
    setSaving(true);
    try {
      const data = await apiFetch<{ settings: CartSettingsData }>(
        "/api/cart-settings/reset",
        { method: "POST" },
      );
      setSettings(data.settings);
      setSaved(data.settings);
      setResetOpen(false);
      setMessage("Configuration reset to defaults");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reset failed");
    } finally {
      setSaving(false);
    }
  };

  const publish = async () => {
    setSaving(true);
    try {
      await apiFetch("/api/cart-settings", {
        method: "PUT",
        body: JSON.stringify({ settings, appEnabled: true }),
      });
      const data = await apiFetch<{ settings: CartSettingsData }>(
        "/api/cart-settings/publish",
        { method: "POST" },
      );
      setSettings(data.settings);
      setSaved(data.settings);
      setAppEnabled(true);
      setMessage("Configuration published");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Publish failed");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <PageLoading title="Settings" cards={3} />;
  }

  return (
    <Page
      title="Settings"
      subtitle="Manage app activation, module visibility, custom code, and store details."
      primaryAction={{
        content: "Save",
        onAction: save,
        loading: saving,
        disabled: !dirty,
      }}
      secondaryActions={[
        { content: "Publish", onAction: publish },
        { content: "Reset to defaults", onAction: () => setResetOpen(true) },
      ]}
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
          <Card>
            <BlockStack gap="200">
              <Text as="h2" variant="headingMd">
                Store information
              </Text>
              <Text as="p">Store: {shopInfo.name || shopInfo.domain || shop || "—"}</Text>
              <Text as="p">Domain: {shopInfo.domain || shop || "—"}</Text>
              <Text as="p">
                Currency: {shopInfo.currencyCode || "USD"}
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <FormLayout>
              <Text as="h2" variant="headingMd">
                General configuration
              </Text>
              <Checkbox
                label="App enabled"
                checked={appEnabled}
                onChange={setAppEnabled}
              />
              <Checkbox
                label="Cart drawer enabled"
                checked={settings.enabled}
                onChange={(v) => setSettings({ ...settings, enabled: v })}
              />
              <InlineStack gap="300">
                <Button onClick={openThemeEditor}>
                  Open theme editor (activate embed)
                </Button>
                <Text as="span" tone="subdued">
                  Publishing status:{" "}
                  {settings.publishedAt
                    ? `Published ${new Date(settings.publishedAt).toLocaleString()}`
                    : "Not published"}
                </Text>
              </InlineStack>
            </FormLayout>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <FormLayout>
              <Text as="h2" variant="headingMd">
                Module visibility
              </Text>
              {settings.modules.map((mod) => (
                <Checkbox
                  key={mod.id}
                  label={MODULE_LABELS[mod.id] || mod.id.replace(/_/g, " ")}
                  checked={mod.enabled}
                  onChange={(enabled) =>
                    setSettings({
                      ...settings,
                      modules: settings.modules.map((m) =>
                        m.id === mod.id ? { ...m, enabled } : m,
                      ),
                    })
                  }
                />
              ))}
            </FormLayout>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <FormLayout>
              <Text as="h2" variant="headingMd">
                Custom CSS
              </Text>
              <TextField
                label="Custom CSS"
                labelHidden
                value={settings.customCss}
                onChange={(v) => setSettings({ ...settings, customCss: v })}
                multiline={8}
                autoComplete="off"
              />
              <Text as="h2" variant="headingMd">
                Custom HTML (sanitized)
              </Text>
              <TextField
                label="Custom HTML"
                labelHidden
                value={settings.customHtml}
                onChange={(v) => setSettings({ ...settings, customHtml: v })}
                multiline={6}
                autoComplete="off"
                helpText="Scripts and unsafe tags are stripped on save."
              />
            </FormLayout>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="200">
              <Text as="h2" variant="headingMd">
                Support
              </Text>
              <Text as="p" tone="subdued">
                Need help configuring UpCart? Contact support with your shop
                domain ({shopInfo.domain || shop || "unknown"}).
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>

      <ConfirmModal
        open={resetOpen}
        title="Reset to default configuration?"
        message="This restores default cart settings. Campaigns are not deleted."
        destructive
        primaryActionLabel="Reset"
        loading={saving}
        onConfirm={reset}
        onClose={() => setResetOpen(false)}
      />
    </Page>
  );
}
