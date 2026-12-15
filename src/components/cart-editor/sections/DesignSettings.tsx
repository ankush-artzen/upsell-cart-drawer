"use client";

import { BlockStack } from "@shopify/polaris";
import type { CartSettingsData } from "@/lib/validations/cart-settings";
import ColorSettings from "./ColorSettings";
import TypographySettings from "./TypographySettings";
import LayoutSettings from "./LayoutSettings";

export default function DesignSettings({
  settings,
  update,
}: {
  settings: CartSettingsData;
  update: <K extends keyof CartSettingsData>(
    key: K,
    value: CartSettingsData[K],
  ) => void;
}) {
  return (
    <BlockStack gap="400">
      <ColorSettings settings={settings} update={update} />
      <TypographySettings settings={settings} update={update} />
      <LayoutSettings settings={settings} update={update} />
    </BlockStack>
  );
}
