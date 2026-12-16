"use client";

import { BlockStack, Card, Layout, List, Page, Text } from "@shopify/polaris";
import { useShopDomain, useThemeEditorUrl } from "@/lib/client/hooks";

export default function HelpPage() {
  const shop = useShopDomain();
  const openThemeEditor = useThemeEditorUrl(shop);

  return (
    <Page
      title="Help & Support"
      subtitle="Turn on the cart drawer and find the pages that configure this store."
      primaryAction={{
        content: "Open theme editor",
        onAction: openThemeEditor,
      }}
    >
      <Layout>
        <Layout.Section>
          <Card>
            <BlockStack gap="300">
              <Text as="h2" variant="headingMd">
                Show the cart on your store
              </Text>
              <List type="number">
                <List.Item>
                  Open Carts, adjust the design, then save and publish.
                </List.Item>
                <List.Item>
                  In the theme editor, turn on the Upcart app embed.
                </List.Item>
                <List.Item>Open your storefront and add a product to the cart.</List.Item>
              </List>
            </BlockStack>
          </Card>
        </Layout.Section>
        <Layout.Section>
          <Card>
            <BlockStack gap="300">
              <Text as="h2" variant="headingMd">
                Pages in this app
              </Text>
              <List>
                <List.Item>Carts — design and publish the cart drawer.</List.Item>
                <List.Item>Discounts — rewards that apply in the cart.</List.Item>
                <List.Item>Sticky cart — the button that reopens the cart.</List.Item>
                <List.Item>Analytics — cart and upsell results for this store.</List.Item>
              </List>
            </BlockStack>
          </Card>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
