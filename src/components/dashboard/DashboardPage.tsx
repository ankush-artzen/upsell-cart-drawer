"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  InlineGrid,
  InlineStack,
  Layout,
  List,
  Page,
  Text,
  Badge,
  ProgressBar,
} from "@shopify/polaris";
import { apiFetch } from "@/lib/client/api";
import { useShopDomain, useThemeEditorUrl } from "@/lib/client/hooks";
import EmptyStateCard from "@/components/shared/EmptyStateCard";
import PageLoading from "@/components/shared/PageLoading";

type Metrics = {
  shopName: string;
  shopDomain: string;
  currencyCode: string;
  totalUpsellRevenue: number;
  totalUpsellConversions: number;
  upsellConversionRate: number;
  averageOrderValue: number;
  totalCartInteractions: number;
  activeCampaigns: number;
  activeUpsellCampaigns: number;
  activeRewardCampaigns: number;
  appEnabled: boolean;
  revenueSeries: Array<{ date: string; revenue: number }>;
  recentActivity: Array<{
    id: string;
    type: string;
    revenue: number | null;
    createdAt: string;
  }>;
  checklist: {
    appEnabled: boolean;
    themeEmbedded: boolean;
    hasUpsell: boolean;
    hasReward: boolean;
    storefrontPreviewed: boolean;
    billingReady: boolean;
  };
};

function money(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(value);
}

export default function DashboardPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const shop = useShopDomain();
  const openThemeEditor = useThemeEditorUrl(shop || metrics?.shopDomain || null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ metrics: Metrics }>("/api/analytics");
      setMetrics(data.metrics);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const checklist = metrics?.checklist;
  const checklistItems = checklist
    ? [
        {
          done: checklist.appEnabled,
          label: "Activate theme app embed",
          action: openThemeEditor,
        },
        {
          done: checklist.themeEmbedded,
          label: "Customize cart design",
          url: "/cart-editor",
        },
        {
          done: checklist.hasUpsell,
          label: "Create first upsell",
          url: "/upsells",
        },
        {
          done: checklist.hasReward,
          label: "Configure rewards",
          url: "/rewards",
        },
        {
          done: checklist.storefrontPreviewed,
          label: "Preview storefront cart",
          action: () => {
            const domain = metrics?.shopDomain || shop;
            if (domain) window.open(`https://${domain}`, "_blank");
            void apiFetch("/api/onboarding/preview", { method: "POST" })
              .then(() => load())
              .catch(() => undefined);
          },
        },
      ]
    : [];
  const doneCount = checklistItems.filter((i) => i.done).length;
  const maxRevenue = Math.max(
    ...(metrics?.revenueSeries.map((p) => p.revenue) || [0]),
    1,
  );
  const hasData =
    (metrics?.totalCartInteractions || 0) > 0 ||
    (metrics?.totalUpsellRevenue || 0) > 0;

  if (loading && !metrics) {
    return <PageLoading title="Dashboard" cards={4} />;
  }

  return (
    <Page
      title="Dashboard"
      subtitle={
        metrics
          ? `Welcome back — ${metrics.shopName}. Track cart performance and finish setup.`
          : "Track cart performance, upsell revenue, and finish your store setup."
      }
      primaryAction={{
        content: "Open cart editor",
        url: "/cart-editor",
      }}
      secondaryActions={[
        { content: "Refresh", onAction: load, loading },
        { content: "Activate in theme", onAction: openThemeEditor },
      ]}
    >
      <Layout>
        {error ? (
          <Layout.Section>
            <Banner tone="critical" onDismiss={() => setError(null)}>
              <p>{error}</p>
            </Banner>
          </Layout.Section>
        ) : null}

        <Layout.Section>
          <Card>
            <InlineStack align="space-between" blockAlign="center">
              <BlockStack gap="100">
                <Text as="h2" variant="headingMd">
                  App activation
                </Text>
                <Text as="p" tone="subdued">
                  {metrics?.appEnabled
                    ? "Cart drawer is enabled for your storefront."
                    : "Enable the app embed and publish cart settings to go live."}
                </Text>
              </BlockStack>
              <Badge tone={metrics?.appEnabled ? "success" : "attention"}>
                {metrics?.appEnabled ? "Active" : "Inactive"}
              </Badge>
            </InlineStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <InlineGrid columns={{ xs: 1, sm: 2, md: 4 }} gap="400">
            <Card>
              <BlockStack gap="100">
                <Text as="p" tone="subdued">
                  Upsell revenue
                </Text>
                <Text as="h3" variant="headingLg">
                  {money(
                    metrics?.totalUpsellRevenue || 0,
                    metrics?.currencyCode,
                  )}
                </Text>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="100">
                <Text as="p" tone="subdued">
                  Average order value
                </Text>
                <Text as="h3" variant="headingLg">
                  {money(
                    metrics?.averageOrderValue || 0,
                    metrics?.currencyCode,
                  )}
                </Text>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="100">
                <Text as="p" tone="subdued">
                  Upsell conversion
                </Text>
                <Text as="h3" variant="headingLg">
                  {(metrics?.upsellConversionRate || 0).toFixed(1)}%
                </Text>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="100">
                <Text as="p" tone="subdued">
                  Cart interactions
                </Text>
                <Text as="h3" variant="headingLg">
                  {metrics?.totalCartInteractions || 0}
                </Text>
              </BlockStack>
            </Card>
          </InlineGrid>
        </Layout.Section>

        <Layout.Section variant="oneHalf">
          <Card>
            <BlockStack gap="300">
              <InlineStack align="space-between">
                <Text as="h2" variant="headingMd">
                  Onboarding checklist
                </Text>
                <Text as="span" tone="subdued">
                  {doneCount}/{checklistItems.length}
                </Text>
              </InlineStack>
              {metrics?.shopDomain ? (
                <Text as="p" tone="subdued">
                  Setup progress for {metrics.shopDomain}
                </Text>
              ) : null}
              <ProgressBar
                progress={
                  checklistItems.length
                    ? (doneCount / checklistItems.length) * 100
                    : 0
                }
              />
              <List type="number">
                {checklistItems.map((item) => (
                  <List.Item key={item.label}>
                    <InlineStack gap="200" blockAlign="center">
                      <Badge tone={item.done ? "success" : undefined}>
                        {item.done ? "Done" : "Todo"}
                      </Badge>
                      <Text as="span">{item.label}</Text>
                      {!item.done && item.url ? (
                        <Button url={item.url} size="slim">
                          Open
                        </Button>
                      ) : null}
                      {!item.done && item.action ? (
                        <Button onClick={item.action} size="slim">
                          Open
                        </Button>
                      ) : null}
                    </InlineStack>
                  </List.Item>
                ))}
              </List>
              <Button onClick={openThemeEditor} variant="primary">
                Open Shopify theme editor
              </Button>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section variant="oneHalf">
          <Card>
            <BlockStack gap="300">
              <Text as="h2" variant="headingMd">
                Revenue analytics
              </Text>
              {!hasData || !metrics?.revenueSeries.length ? (
                <Text as="p" tone="subdued">
                  No revenue events yet. Charts will appear once customers
                  interact with upsells and checkout.
                </Text>
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-end",
                    gap: 6,
                    height: 160,
                  }}
                >
                  {metrics.revenueSeries.slice(-14).map((point) => (
                    <div
                      key={point.date}
                      title={`${point.date}: ${money(point.revenue, metrics.currencyCode)}`}
                      style={{
                        flex: 1,
                        background: "#111",
                        height: `${Math.max(4, (point.revenue / maxRevenue) * 100)}%`,
                        borderRadius: 4,
                        opacity: 0.85,
                      }}
                    />
                  ))}
                </div>
              )}
              <Text as="p" tone="subdued">
                Active campaigns: {metrics?.activeCampaigns || 0}
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="300">
              <InlineStack align="space-between">
                <Text as="h2" variant="headingMd">
                  Recent activity
                </Text>
                <InlineStack gap="200">
                  <Button url="/upsells">Create upsell</Button>
                  <Button url="/rewards">Configure rewards</Button>
                  <Button url="/discounts">Manage discounts</Button>
                  <Button url="/analytics">View analytics</Button>
                </InlineStack>
              </InlineStack>
              {!metrics?.recentActivity?.length ? (
                <EmptyStateCard
                  heading="No activity yet"
                  description="Cart opens, upsell clicks, and reward unlocks will show up here."
                />
              ) : (
                <List>
                  {metrics.recentActivity.map((event) => (
                    <List.Item key={event.id}>
                      {event.type} ·{" "}
                      {new Date(event.createdAt).toLocaleString()}
                      {event.revenue
                        ? ` · ${money(event.revenue, metrics.currencyCode)}`
                        : ""}
                    </List.Item>
                  ))}
                </List>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
