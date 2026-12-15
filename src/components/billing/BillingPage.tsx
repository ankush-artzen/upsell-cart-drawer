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
} from "@shopify/polaris";
import PageLoading from "@/components/shared/PageLoading";
import { apiFetch } from "@/lib/client/api";
import { PLANS, type PlanKey } from "@/lib/shopify/billing";

type BillingResponse = {
  subscription: {
    plan: string;
    status: string;
    shopifySubscriptionId: string | null;
    trialEndsAt: string | null;
    currentPeriodEnd: string | null;
  };
  plans: typeof PLANS;
  shop: { domain: string; name?: string | null; currencyCode?: string | null };
};

export default function BillingPage() {
  const [data, setData] = useState<BillingResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [subscribing, setSubscribing] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<BillingResponse>("/api/billing");
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load billing");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const subscribe = async (plan: Exclude<PlanKey, "free">) => {
    setSubscribing(plan);
    setError(null);
    try {
      const res = await apiFetch<{ confirmationUrl?: string; error?: unknown }>(
        `/api/billing/subscribe?plan=${plan}`,
      );
      if (!res.confirmationUrl) {
        throw new Error("Shopify did not return a confirmation URL");
      }
      // Redirect merchant to real Shopify billing confirmation — never fake success
      window.top
        ? (window.top.location.href = res.confirmationUrl)
        : (window.location.href = res.confirmationUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Subscribe failed");
      setSubscribing(null);
    }
  };

  const current = data?.subscription;
  const planEntries = Object.entries(PLANS) as Array<
    [PlanKey, (typeof PLANS)[PlanKey]]
  >;

  if (loading && !data) {
    return <PageLoading title="Billing" cards={3} />;
  }

  return (
    <Page
      title="Billing"
      subtitle="Choose a plan that matches your store volume. Upgrades are confirmed through Shopify."
      primaryAction={{ content: "Refresh", onAction: load, loading }}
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
            <BlockStack gap="200">
              <Text as="h2" variant="headingMd">
                Current subscription
              </Text>
              <InlineGrid columns={{ xs: 1, sm: 3 }} gap="400">
                <BlockStack gap="100">
                  <Text as="p" tone="subdued">
                    Plan
                  </Text>
                  <Text as="p" fontWeight="semibold">
                    {current?.plan || "free"}
                  </Text>
                </BlockStack>
                <BlockStack gap="100">
                  <Text as="p" tone="subdued">
                    Status
                  </Text>
                  <Badge
                    tone={
                      current?.status === "active"
                        ? "success"
                        : current?.status === "pending"
                          ? "attention"
                          : undefined
                    }
                  >
                    {current?.status || "unknown"}
                  </Badge>
                </BlockStack>
                <BlockStack gap="100">
                  <Text as="p" tone="subdued">
                    Trial ends
                  </Text>
                  <Text as="p">
                    {current?.trialEndsAt
                      ? new Date(current.trialEndsAt).toLocaleDateString()
                      : "—"}
                  </Text>
                </BlockStack>
              </InlineGrid>
              {current?.status === "pending" ? (
                <Banner tone="info">
                  <p>
                    Subscription is pending Shopify confirmation. Complete the
                    charge approval to activate the plan.
                  </p>
                </Banner>
              ) : null}
            </BlockStack>
          </Card>
        </Layout.Section>

        <Layout.Section>
          <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
            {planEntries.map(([key, plan]) => {
              const isCurrent = current?.plan === key && current.status === "active";
              const price =
                "price" in plan ? plan.price : 0;
              return (
                <Card key={key}>
                  <BlockStack gap="300">
                    <InlineStack align="space-between">
                      <Text as="h3" variant="headingMd">
                        {plan.name}
                      </Text>
                      {isCurrent ? <Badge tone="success">Current</Badge> : null}
                    </InlineStack>
                    <Text as="p" variant="headingLg">
                      {price === 0 ? "Free" : `$${price}/mo`}
                    </Text>
                    {"trialDays" in plan && plan.trialDays ? (
                      <Text as="p" tone="subdued">
                        {plan.trialDays}-day trial
                      </Text>
                    ) : null}
                    <List>
                      {plan.features.map((feature) => (
                        <List.Item key={feature}>{feature}</List.Item>
                      ))}
                    </List>
                    {key === "free" ? (
                      <Button disabled={isCurrent}>Included</Button>
                    ) : (
                      <Button
                        variant="primary"
                        disabled={isCurrent}
                        loading={subscribing === key}
                        onClick={() =>
                          void subscribe(key as Exclude<PlanKey, "free">)
                        }
                      >
                        {current?.plan === key && current.status === "pending"
                          ? "Complete approval"
                          : isCurrent
                            ? "Current plan"
                            : current && current.plan !== "free"
                              ? "Switch plan"
                              : "Upgrade"}
                      </Button>
                    )}
                  </BlockStack>
                </Card>
              );
            })}
          </InlineGrid>
        </Layout.Section>

        <Layout.Section>
          <Card>
            <BlockStack gap="200">
              <Text as="h2" variant="headingMd">
                Usage limits
              </Text>
              <Text as="p" tone="subdued">
                Every cart feature is included on Free. Paid plans are optional
                and do not unlock extra cart tools. Upgrades redirect to
                Shopify&apos;s billing confirmation — activation only happens
                after approval.
              </Text>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
