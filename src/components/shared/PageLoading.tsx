"use client";

import {
  BlockStack,
  Card,
  InlineGrid,
  Page,
  SkeletonBodyText,
  SkeletonDisplayText,
  SkeletonPage,
} from "@shopify/polaris";

export default function PageLoading({
  title,
  cards = 2,
}: {
  title: string;
  cards?: number;
}) {
  return (
    <SkeletonPage title={title} primaryAction>
      <BlockStack gap="400">
        <InlineGrid columns={{ xs: 1, sm: Math.min(cards, 2), md: Math.min(cards, 3) }} gap="400">
          {Array.from({ length: cards }).map((_, index) => (
            <Card key={index}>
              <BlockStack gap="300">
                <SkeletonDisplayText size="small" />
                <SkeletonBodyText lines={4} />
              </BlockStack>
            </Card>
          ))}
        </InlineGrid>
      </BlockStack>
    </SkeletonPage>
  );
}

export function SimplePageSpinner({ title }: { title: string }) {
  return (
    <Page title={title}>
      <Card>
        <BlockStack gap="300">
          <SkeletonDisplayText size="small" />
          <SkeletonBodyText lines={6} />
        </BlockStack>
      </Card>
    </Page>
  );
}
