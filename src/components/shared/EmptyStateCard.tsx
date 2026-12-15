"use client";

import { Card, EmptyState, Text } from "@shopify/polaris";

export default function EmptyStateCard({
  heading,
  description,
  actionLabel,
  onAction,
  actionUrl,
  image,
}: {
  heading: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionUrl?: string;
  image?: string;
}) {
  return (
    <Card>
      <EmptyState
        heading={heading}
        image={
          image ||
          "https://cdn.shopify.com/s/files/1/0262/4071/2726/files/emptystate-files.png"
        }
        action={
          actionLabel
            ? {
                content: actionLabel,
                onAction,
                url: actionUrl,
              }
            : undefined
        }
      >
        <Text as="p">{description}</Text>
      </EmptyState>
    </Card>
  );
}
