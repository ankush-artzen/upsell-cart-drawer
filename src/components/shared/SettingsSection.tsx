"use client";

import { BlockStack, Box, Card, Text } from "@shopify/polaris";

export default function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <BlockStack gap="400">
        <BlockStack gap="100">
          <Text as="h3" variant="headingSm">
            {title}
          </Text>
          {description ? (
            <Text as="p" tone="subdued" variant="bodySm">
              {description}
            </Text>
          ) : null}
        </BlockStack>
        <Box>{children}</Box>
      </BlockStack>
    </Card>
  );
}
