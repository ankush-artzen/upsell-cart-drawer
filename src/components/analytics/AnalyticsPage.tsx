"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banner,
  BlockStack,
  Card,
  DataTable,
  InlineGrid,
  Layout,
  Page,
  Text,
} from "@shopify/polaris";
import DateRangePicker, {
  getPresetRange,
  type DateRangeValue,
} from "@/components/shared/DateRangePicker";
import EmptyStateCard from "@/components/shared/EmptyStateCard";
import PageLoading from "@/components/shared/PageLoading";
import { apiFetch } from "@/lib/client/api";

type Metrics = {
  currencyCode: string;
  totalUpsellRevenue: number;
  upsellImpressions: number;
  upsellClicks: number;
  upsellConversionRate: number;
  averageOrderValue: number;
  rewardConversions: number;
  addonRevenue: number;
  totalCartInteractions: number;
  revenueSeries: Array<{ date: string; revenue: number }>;
  topCampaigns: Array<{
    id: string;
    name: string;
    type: string;
    status: string;
    impressions: number;
    conversions: number;
    revenue: number;
  }>;
};

function money(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(value);
}

export default function AnalyticsPage() {
  const [range, setRange] = useState<DateRangeValue>(getPresetRange("30d"));
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ metrics: Metrics }>(
        `/api/analytics?from=${range.from}&to=${range.to}`,
      );
      setMetrics(data.metrics);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load analytics");
    } finally {
      setLoading(false);
    }
  }, [range.from, range.to]);

  useEffect(() => {
    load();
  }, [load]);

  const maxRevenue = Math.max(
    ...(metrics?.revenueSeries.map((p) => p.revenue) || [0]),
    1,
  );
  const hasEvents =
    (metrics?.totalCartInteractions || 0) +
      (metrics?.upsellImpressions || 0) +
      (metrics?.rewardConversions || 0) >
    0;

  if (loading && !metrics) {
    return <PageLoading title="Analytics" cards={4} />;
  }

  return (
    <Page
      title="Analytics"
      subtitle="Measure cart opens, upsell performance, rewards, and revenue over time."
      primaryAction={{ content: "Refresh", onAction: load, loading }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <DateRangePicker value={range} onChange={setRange} />
          </Card>
        </Layout.Section>

        {error ? (
          <Layout.Section>
            <Banner tone="critical" onDismiss={() => setError(null)}>
              <p>{error}</p>
            </Banner>
          </Layout.Section>
        ) : null}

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
                  Impressions
                </Text>
                <Text as="h3" variant="headingLg">
                  {metrics?.upsellImpressions || 0}
                </Text>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="100">
                <Text as="p" tone="subdued">
                  Clicks
                </Text>
                <Text as="h3" variant="headingLg">
                  {metrics?.upsellClicks || 0}
                </Text>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="100">
                <Text as="p" tone="subdued">
                  Conversion rate
                </Text>
                <Text as="h3" variant="headingLg">
                  {(metrics?.upsellConversionRate || 0).toFixed(1)}%
                </Text>
              </BlockStack>
            </Card>
          </InlineGrid>
        </Layout.Section>

        <Layout.Section>
          <InlineGrid columns={{ xs: 1, sm: 2, md: 3 }} gap="400">
            <Card>
              <BlockStack gap="100">
                <Text as="p" tone="subdued">
                  Average order value
                </Text>
                <Text as="h3" variant="headingMd">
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
                  Reward conversions
                </Text>
                <Text as="h3" variant="headingMd">
                  {metrics?.rewardConversions || 0}
                </Text>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="100">
                <Text as="p" tone="subdued">
                  Add-on revenue
                </Text>
                <Text as="h3" variant="headingMd">
                  {money(metrics?.addonRevenue || 0, metrics?.currencyCode)}
                </Text>
              </BlockStack>
            </Card>
          </InlineGrid>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="300">
              <Text as="h2" variant="headingMd">
                Revenue over time
              </Text>
              {!hasEvents || !metrics?.revenueSeries.length ? (
                <Text as="p" tone="subdued">
                  No analytics events in this range.
                </Text>
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-end",
                    gap: 4,
                    height: 180,
                  }}
                >
                  {metrics.revenueSeries.map((point) => (
                    <div
                      key={point.date}
                      title={`${point.date}: ${money(point.revenue, metrics.currencyCode)}`}
                      style={{
                        flex: 1,
                        minWidth: 8,
                        background: "#111827",
                        height: `${Math.max(4, (point.revenue / maxRevenue) * 100)}%`,
                        borderRadius: 3,
                      }}
                    />
                  ))}
                </div>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          {!metrics?.topCampaigns?.length ? (
            <EmptyStateCard
              heading="No campaign performance yet"
              description="Top-performing upsell campaigns will appear here once they record conversions."
              actionLabel="Manage upsells"
              actionUrl="/upsells"
            />
          ) : (
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">
                  Top-performing campaigns
                </Text>
                <DataTable
                  columnContentTypes={[
                    "text",
                    "text",
                    "numeric",
                    "numeric",
                    "numeric",
                  ]}
                  headings={[
                    "Campaign",
                    "Type",
                    "Impressions",
                    "Conversions",
                    "Revenue",
                  ]}
                  rows={metrics.topCampaigns.map((c) => [
                    c.name,
                    c.type,
                    String(c.impressions),
                    String(c.conversions),
                    money(c.revenue, metrics.currencyCode),
                  ])}
                />
              </BlockStack>
            </Card>
          )}
        </Layout.Section>
      </Layout>
    </Page>
  );
}
