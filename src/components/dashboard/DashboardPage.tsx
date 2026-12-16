"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Banner,
  BlockStack,
  Box,
  Button,
  Card,
  Divider,
  Icon,
  InlineGrid,
  InlineStack,
  Layout,
  Page,
  ProgressBar,
  Text,
  Tooltip,
} from "@shopify/polaris";
import {
  AlertCircleIcon,
  CartDownIcon,
  CartIcon,
  CartUpIcon,
  CashDollarIcon,
  ChartLineIcon,
  CheckIcon,
  ClockIcon,
  CursorIcon,
  DiscountIcon,
  GiftCardIcon,
  MegaphoneIcon,
  NoteIcon,
  OrderIcon,
  PlusIcon,
  ProductIcon,
  RewardIcon,
  StatusActiveIcon,
  TargetIcon,
  ViewIcon,
} from "@shopify/polaris-icons";
import { apiFetch } from "@/lib/client/api";
import { useShopDomain, useThemeEditorUrl } from "@/lib/client/hooks";
import PageLoading from "@/components/shared/PageLoading";
import styles from "./Dashboard.module.css";

type IconType = typeof CartIcon;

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
  activeGiftCampaigns?: number;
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

type ChecklistItem = {
  done: boolean;
  label: string;
  hint: string;
  cta: string;
  primaryCta: string;
  url?: string;
  action?: () => void;
};

type ActivityGroup = {
  id: string;
  type: string;
  count: number;
  revenue: number;
  latest: string;
};

const GHOST_BARS = [32, 48, 36, 64, 42, 78, 55, 40, 70, 46, 58, 34];

const EVENT_META: Record<string, { label: string; icon: IconType }> = {
  cart_open: { label: "Cart opened", icon: CartIcon },
  add_to_cart: { label: "Added to cart", icon: CartDownIcon },
  upsell_impression: { label: "Upsell shown", icon: ViewIcon },
  upsell_click: { label: "Upsell clicked", icon: CursorIcon },
  upsell_add: { label: "Upsell added", icon: CartUpIcon },
  checkout: { label: "Checkout started", icon: OrderIcon },
  reward_unlock: { label: "Reward unlocked", icon: RewardIcon },
  addon_add: { label: "Add-on added", icon: PlusIcon },
  gift_add: { label: "Gift added", icon: GiftCardIcon },
  announcement_view: { label: "Announcement viewed", icon: MegaphoneIcon },
};

const TONE_CLASS = {
  success: styles.toneSuccess,
  info: styles.toneInfo,
  magic: styles.toneMagic,
  caution: styles.toneCaution,
  neutral: styles.toneNeutral,
} as const;

function money(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(value);
}

function eventMeta(type: string) {
  return (
    EVENT_META[type] ?? {
      label: type
        .replace(/_/g, " ")
        .replace(/^\w/, (char) => char.toUpperCase()),
      icon: NoteIcon,
    }
  );
}

function eventTone(type: string) {
  if (type === "checkout" || type.startsWith("upsell")) return "success" as const;
  if (type === "reward_unlock" || type === "gift_add") return "magic" as const;
  if (type === "announcement_view") return "info" as const;
  return "neutral" as const;
}

function formatStamp(iso: string) {
  const date = new Date(iso);
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  if (sameDay) return time;
  return `${date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  })}, ${time}`;
}

function formatDay(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, (month || 1) - 1, day || 1).toLocaleDateString(
    undefined,
    { month: "short", day: "numeric" },
  );
}

function groupActivity(events: Metrics["recentActivity"]): ActivityGroup[] {
  const groups: ActivityGroup[] = [];
  for (const event of events) {
    const prev = groups[groups.length - 1];
    const gap = prev
      ? new Date(prev.latest).getTime() - new Date(event.createdAt).getTime()
      : Number.POSITIVE_INFINITY;
    if (prev && prev.type === event.type && gap >= 0 && gap < 2 * 60 * 1000) {
      prev.count += 1;
      prev.revenue += event.revenue || 0;
      continue;
    }
    groups.push({
      id: event.id,
      type: event.type,
      count: 1,
      revenue: event.revenue || 0,
      latest: event.createdAt,
    });
  }
  return groups;
}

function MetricTile({
  label,
  value,
  hint,
  icon,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  icon: IconType;
  tone: keyof typeof TONE_CLASS;
}) {
  return (
    <Card>
      <BlockStack gap="300">
        <InlineStack align="space-between" blockAlign="start">
          <Text as="p" tone="subdued" variant="bodySm">
            {label}
          </Text>
          <span className={`${styles.well} ${TONE_CLASS[tone]}`}>
            <Icon source={icon} />
          </span>
        </InlineStack>
        <BlockStack gap="100">
          <Text as="p" variant="headingLg">
            {value}
          </Text>
          <Text as="p" tone="subdued" variant="bodySm">
            {hint}
          </Text>
        </BlockStack>
      </BlockStack>
    </Card>
  );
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

  const previewStorefront = useCallback(() => {
    const domain = metrics?.shopDomain || shop;
    if (domain) window.open(`https://${domain}`, "_blank");
    void apiFetch("/api/onboarding/preview", { method: "POST" })
      .then(() => load())
      .catch(() => undefined);
  }, [load, metrics?.shopDomain, shop]);

  const checklist = metrics?.checklist;
  const checklistItems: ChecklistItem[] = checklist
    ? [
        {
          done: checklist.appEnabled,
          label: "Activate theme app embed",
          hint: "Turn on the Upcart embed so the drawer can open.",
          cta: "Open",
          primaryCta: "Open theme editor",
          action: openThemeEditor,
        },
        {
          done: checklist.themeEmbedded,
          label: "Customize cart design",
          hint: "Set the layout, colors, and cart modules.",
          cta: "Edit",
          primaryCta: "Open cart editor",
          url: "/cart-editor",
        },
        {
          done: checklist.hasUpsell,
          label: "Create first upsell",
          hint: "Recommend a product while the cart is open.",
          cta: "Create",
          primaryCta: "Create upsell",
          url: "/upsells",
        },
        {
          done: checklist.hasReward,
          label: "Configure rewards",
          hint: "Unlock a gift or discount at a spend goal.",
          cta: "Set up",
          primaryCta: "Configure rewards",
          url: "/rewards",
        },
        {
          done: checklist.storefrontPreviewed,
          label: "Preview storefront cart",
          hint: "Open the live store and add a product.",
          cta: "Preview",
          primaryCta: "Preview store",
          action: previewStorefront,
        },
      ]
    : [];
  const doneCount = checklistItems.filter((item) => item.done).length;
  const progress = checklistItems.length
    ? Math.round((doneCount / checklistItems.length) * 100)
    : 0;
  const nextItem = checklistItems.find((item) => !item.done);
  const remaining = checklistItems.length - doneCount;
  const currency = metrics?.currencyCode;
  const revenue = metrics?.totalUpsellRevenue || 0;
  const orderValue = metrics?.averageOrderValue || 0;
  const conversion = metrics?.upsellConversionRate || 0;
  const interactions = metrics?.totalCartInteractions || 0;
  const series = metrics?.revenueSeries.slice(-14) ?? [];
  const maxRevenue = Math.max(...series.map((point) => point.revenue), 1);
  const hasRevenue = series.some((point) => point.revenue > 0);
  const activity = groupActivity(metrics?.recentActivity ?? []);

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

        {nextItem ? (
          <Layout.Section>
            <Card>
              <InlineStack align="space-between" blockAlign="center" gap="400">
                <InlineStack gap="300" blockAlign="center">
                  <span className={`${styles.well} ${styles.toneInfo}`}>
                    <Icon source={TargetIcon} />
                  </span>
                  <BlockStack gap="100">
                    <Text as="p" tone="subdued" variant="bodySm">
                      Next step
                    </Text>
                    <Text as="h2" variant="headingMd">
                      {nextItem.label}
                    </Text>
                    <Text as="p" tone="subdued">
                      {nextItem.hint}
                    </Text>
                  </BlockStack>
                </InlineStack>
                {nextItem.url ? (
                  <Button variant="primary" url={nextItem.url}>
                    {nextItem.primaryCta}
                  </Button>
                ) : (
                  <Button variant="primary" onClick={nextItem.action}>
                    {nextItem.primaryCta}
                  </Button>
                )}
              </InlineStack>
            </Card>
          </Layout.Section>
        ) : null}

        <Layout.Section>
          <InlineGrid columns={{ xs: 1, md: 2 }} gap="400">
            <Card>
              <InlineStack align="space-between" blockAlign="center" gap="400">
                <InlineStack gap="300" blockAlign="center">
                  <span
                    className={`${styles.well} ${
                      metrics?.appEnabled ? styles.toneSuccess : styles.toneCaution
                    }`}
                  >
                    <Icon
                      source={
                        metrics?.appEnabled ? StatusActiveIcon : AlertCircleIcon
                      }
                    />
                  </span>
                  <BlockStack gap="100">
                    <Text as="h2" variant="headingMd">
                      App activation
                    </Text>
                    <Text as="p" tone="subdued">
                      {metrics?.appEnabled
                        ? "Cart drawer is enabled for your storefront."
                        : "Enable the app embed and publish cart settings to go live."}
                    </Text>
                    {metrics?.shopDomain ? (
                      <Text as="p" tone="subdued" variant="bodySm">
                        {metrics.shopDomain}
                      </Text>
                    ) : null}
                  </BlockStack>
                </InlineStack>
                <Box
                  paddingInline="200"
                  paddingBlock="100"
                  borderRadius="200"
                  background={
                    metrics?.appEnabled
                      ? "bg-fill-success-secondary"
                      : "bg-fill-warning-secondary"
                  }
                >
                  <Text
                    as="span"
                    variant="bodySm"
                    fontWeight="semibold"
                    tone={metrics?.appEnabled ? "success" : "caution"}
                  >
                    {metrics?.appEnabled ? "Active" : "Inactive"}
                  </Text>
                </Box>
              </InlineStack>
            </Card>

            <Card>
              <InlineStack align="space-between" blockAlign="center" gap="400">
                <BlockStack gap="200">
                  <Text as="h2" variant="headingMd">
                    Setup progress
                  </Text>
                  <Text as="p" tone="subdued">
                    {remaining === 0
                      ? "Every setup step is complete."
                      : `${remaining} step${remaining === 1 ? "" : "s"} left to finish.`}
                  </Text>
                  <Text as="p" variant="bodySm" tone="subdued">
                    {doneCount} of {checklistItems.length} complete
                  </Text>
                  <ProgressBar progress={progress} tone="primary" size="small" />
                </BlockStack>
                <div
                  className={styles.ring}
                  style={{ ["--progress" as string]: `${progress}%` }}
                  aria-hidden
                >
                  <span className={styles.ringValue}>{progress}%</span>
                </div>
              </InlineStack>
            </Card>
          </InlineGrid>
        </Layout.Section>

        <Layout.Section>
          <InlineGrid columns={{ xs: 1, sm: 2, md: 4 }} gap="400">
            <MetricTile
              label="Upsell revenue"
              value={money(revenue, currency)}
              hint={
                revenue > 0
                  ? "From products added through cart offers"
                  : "Waiting for the first upsell sale"
              }
              icon={CashDollarIcon}
              tone="success"
            />
            <MetricTile
              label="Average order value"
              value={money(orderValue, currency)}
              hint={
                orderValue > 0
                  ? "Average checkout tracked from the cart"
                  : "No checkout orders yet"
              }
              icon={OrderIcon}
              tone="info"
            />
            <MetricTile
              label="Upsell conversion"
              value={`${conversion.toFixed(1)}%`}
              hint={
                conversion > 0
                  ? "Upsell views that became an add to cart"
                  : "No upsell views yet"
              }
              icon={TargetIcon}
              tone="magic"
            />
            <MetricTile
              label="Cart interactions"
              value={String(interactions)}
              hint={
                interactions > 0
                  ? "Times shoppers opened the cart"
                  : "No cart opens yet"
              }
              icon={CartIcon}
              tone="neutral"
            />
          </InlineGrid>
        </Layout.Section>

        <Layout.Section>
          <InlineGrid columns={{ xs: 1, md: 2 }} gap="400">
            <Card>
              <BlockStack gap="300">
                <InlineStack align="space-between" blockAlign="center">
                  <Text as="h2" variant="headingMd">
                    Onboarding checklist
                  </Text>
                  <Text as="span" tone="subdued" variant="bodySm">
                    {doneCount}/{checklistItems.length}
                  </Text>
                </InlineStack>
                <div className={styles.steps}>
                  {checklistItems.map((item, index) => {
                    const isNext = item === nextItem;
                    return (
                      <div
                        key={item.label}
                        className={`${styles.step} ${isNext ? styles.stepNext : ""}`}
                      >
                        <span
                          className={styles.stepMark}
                          data-done={item.done ? "true" : "false"}
                          data-next={isNext ? "true" : "false"}
                        >
                          {item.done ? <Icon source={CheckIcon} /> : index + 1}
                        </span>
                        <div className={styles.stepMain}>
                          <BlockStack gap="050">
                            <Text as="h3" variant="headingSm">
                              {item.label}
                            </Text>
                            <Text as="p" tone="subdued" variant="bodySm">
                              {item.hint}
                            </Text>
                          </BlockStack>
                        </div>
                        {item.done ? (
                          <Text as="span" tone="success" variant="bodySm">
                            Done
                          </Text>
                        ) : item.url ? (
                          <Button url={item.url} size="slim" variant={isNext ? "primary" : undefined}>
                            {item.cta}
                          </Button>
                        ) : (
                          <Button
                            onClick={item.action}
                            size="slim"
                            variant={isNext ? "primary" : undefined}
                          >
                            {item.cta}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </BlockStack>
            </Card>

            <Card>
              <BlockStack gap="400">
                <BlockStack gap="100">
                  <Text as="h2" variant="headingMd">
                    Revenue analytics
                  </Text>
                  <Text as="p" tone="subdued" variant="bodySm">
                    Last 14 days with upsell or checkout revenue
                  </Text>
                </BlockStack>

                {hasRevenue ? (
                  <BlockStack gap="200">
                    <div
                      className={styles.chart}
                      role="img"
                      aria-label="Upsell and checkout revenue over the last 14 days"
                    >
                      {series.map((point) => (
                        <div
                          key={point.date}
                          className={styles.bar}
                          title={`${formatDay(point.date)}: ${money(point.revenue, currency)}`}
                          style={{
                            height: `${Math.max(8, (point.revenue / maxRevenue) * 100)}%`,
                          }}
                        />
                      ))}
                    </div>
                    <div className={styles.axis}>
                      <span>{formatDay(series[0].date)}</span>
                      <span>{formatDay(series[series.length - 1].date)}</span>
                    </div>
                  </BlockStack>
                ) : (
                  <BlockStack gap="300">
                    <div className={styles.chart} aria-hidden>
                      {GHOST_BARS.map((height, index) => (
                        <div
                          key={index}
                          className={styles.barGhost}
                          style={{ height: `${height}%` }}
                        />
                      ))}
                    </div>
                    <Text as="p" tone="subdued">
                      No revenue events yet. This chart fills in after shoppers
                      add an upsell or reach checkout.
                    </Text>
                    {checklist?.hasUpsell ? (
                      <div>
                        <Button onClick={previewStorefront}>Preview storefront</Button>
                      </div>
                    ) : (
                      <div>
                        <Button url="/upsells">Create an upsell</Button>
                      </div>
                    )}
                  </BlockStack>
                )}

                <Divider />

                <BlockStack gap="200">
                  <InlineStack align="space-between" blockAlign="center">
                    <Text as="h3" variant="headingSm">
                      Active campaigns
                    </Text>
                    <Text as="span" tone="subdued" variant="bodySm">
                      {metrics?.activeCampaigns || 0} live
                    </Text>
                  </InlineStack>
                  <div className={styles.split}>
                    <div className={styles.splitItem}>
                      <span className={styles.splitValue}>
                        {metrics?.activeUpsellCampaigns || 0}
                      </span>
                      <span className={styles.splitLabel}>Upsells</span>
                    </div>
                    <div className={styles.splitItem}>
                      <span className={styles.splitValue}>
                        {metrics?.activeRewardCampaigns || 0}
                      </span>
                      <span className={styles.splitLabel}>Rewards</span>
                    </div>
                    <div className={styles.splitItem}>
                      <span className={styles.splitValue}>
                        {metrics?.activeGiftCampaigns || 0}
                      </span>
                      <span className={styles.splitLabel}>Gifts</span>
                    </div>
                  </div>
                </BlockStack>
              </BlockStack>
            </Card>
          </InlineGrid>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="400">
              <InlineStack align="space-between" blockAlign="center">
                <Text as="h2" variant="headingMd">
                  Recent activity
                </Text>
                <Button url="/analytics" variant="plain">
                  View analytics
                </Button>
              </InlineStack>
              {activity.length === 0 ? (
                <div className={styles.emptyActivity}>
                  <span className={`${styles.well} ${styles.toneNeutral}`}>
                    <Icon source={ClockIcon} tone="subdued" />
                  </span>
                  <Text as="h3" variant="headingSm">
                    No activity yet
                  </Text>
                  <Text as="p" tone="subdued">
                    Cart opens, upsell clicks, and announcement views will show
                    up here.
                  </Text>
                </div>
              ) : (
                <div className={styles.activity}>
                  {activity.map((event) => {
                    const meta = eventMeta(event.type);
                    const detail = [
                      event.count > 1 ? `${event.count} events` : null,
                      event.revenue > 0 ? money(event.revenue, currency) : null,
                    ]
                      .filter(Boolean)
                      .join(" · ");
                    return (
                      <div key={event.id} className={styles.activityRow}>
                        <span
                          className={`${styles.well} ${TONE_CLASS[eventTone(event.type)]}`}
                        >
                          <Icon source={meta.icon} />
                        </span>
                        <div className={styles.activityMain}>
                          <Text as="p" fontWeight="semibold">
                            {meta.label}
                          </Text>
                          {detail ? (
                            <Text as="p" tone="subdued" variant="bodySm">
                              {detail}
                            </Text>
                          ) : null}
                        </div>
                        <Tooltip content={new Date(event.latest).toLocaleString()}>
                          <span className={styles.time}>{formatStamp(event.latest)}</span>
                        </Tooltip>
                      </div>
                    );
                  })}
                </div>
              )}
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <BlockStack gap="300">
            <Text as="h2" variant="headingMd">
              Shortcuts
            </Text>
            <div className={styles.shortcuts}>
              <a className={styles.shortcut} href="/upsells">
                <span className={`${styles.well} ${styles.toneSuccess}`}>
                  <Icon source={ProductIcon} />
                </span>
                <span className={styles.shortcutTitle}>Create upsell</span>
                <span className={styles.shortcutHint}>
                  Recommend a product inside the cart.
                </span>
              </a>
              <a className={styles.shortcut} href="/rewards">
                <span className={`${styles.well} ${styles.toneMagic}`}>
                  <Icon source={RewardIcon} />
                </span>
                <span className={styles.shortcutTitle}>Configure rewards</span>
                <span className={styles.shortcutHint}>
                  Unlock a gift or discount at a spend goal.
                </span>
              </a>
              <a className={styles.shortcut} href="/discounts">
                <span className={`${styles.well} ${styles.toneCaution}`}>
                  <Icon source={DiscountIcon} />
                </span>
                <span className={styles.shortcutTitle}>Manage discounts</span>
                <span className={styles.shortcutHint}>
                  Publish rewards shoppers can earn in cart.
                </span>
              </a>
              <a className={styles.shortcut} href="/analytics">
                <span className={`${styles.well} ${styles.toneInfo}`}>
                  <Icon source={ChartLineIcon} />
                </span>
                <span className={styles.shortcutTitle}>View analytics</span>
                <span className={styles.shortcutHint}>
                  See revenue, clicks, and cart opens.
                </span>
              </a>
            </div>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
