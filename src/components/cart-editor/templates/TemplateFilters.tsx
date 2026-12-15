"use client";

import { Button, InlineStack } from "@shopify/polaris";
import { TEMPLATE_FILTERS } from "@/lib/cart/templates";
import type { TemplateFilterCategory } from "@/lib/cart/templates";

export default function TemplateFilters({
  selected,
  onChange,
}: {
  selected: TemplateFilterCategory;
  onChange: (category: TemplateFilterCategory) => void;
}) {
  return (
    <InlineStack gap="200" wrap>
      {TEMPLATE_FILTERS.map((filter) => (
        <Button
          key={filter.id}
          size="slim"
          pressed={selected === filter.id}
          onClick={() => onChange(filter.id)}
        >
          {filter.label}
        </Button>
      ))}
    </InlineStack>
  );
}
