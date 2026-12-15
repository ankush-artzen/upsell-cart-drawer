"use client";

import { Button } from "@shopify/polaris";

type ResourceType = "product" | "collection" | "variant";

export type SelectedResource = {
  id: string;
  title?: string;
  images?: Array<{ originalSrc?: string }>;
  variants?: Array<{ id: string; title?: string }>;
};

export default function ResourcePickerButton({
  type,
  multiple = true,
  label,
  selectedIds = [],
  onSelect,
  disabled,
}: {
  type: ResourceType;
  multiple?: boolean;
  label: string;
  selectedIds?: string[];
  onSelect: (resources: SelectedResource[]) => void;
  disabled?: boolean;
}) {
  const open = async () => {
    if (!window.shopify?.resourcePicker) {
      console.warn("Resource picker is unavailable outside Shopify admin");
      return;
    }
    const selection = await window.shopify.resourcePicker({
      type: type === "variant" ? "product" : type,
      multiple,
      selectionIds: selectedIds.map((id) => ({ id })),
      filter: type === "variant" ? { variants: true } : undefined,
    });
    if (!selection) return;
    onSelect(
      selection.map((item) => ({
        id: item.id,
        title: item.title,
        images: item.images,
        variants: (item.variants || [])
          .filter((v): v is { id: string; title?: string } => Boolean(v.id))
          .map((v) => ({ id: v.id as string, title: v.title })),
      })),
    );
  };

  return (
    <Button onClick={open} disabled={disabled}>
      {label}
    </Button>
  );
}
