import { adminGraphql } from "@/lib/shopify/admin";
import { findSessionsByShop } from "@/lib/db/session-storage";

export type StorefrontUpsellProduct = {
  id: string;
  title: string;
  handle: string;
  imageUrl: string | null;
  variantId: string;
  priceCents: number;
  available: boolean;
};

type CampaignLike = {
  config: unknown;
};

type ProductNode = {
  id?: string;
  title?: string;
  handle?: string;
  featuredImage?: { url?: string | null } | null;
  variants?: {
    nodes?: Array<{
      id?: string;
      price?: string;
      availableForSale?: boolean;
    }>;
  };
};

const PRODUCTS_QUERY = `#graphql
  query UpsellProductNodes($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on Product {
        id
        title
        handle
        featuredImage {
          url
        }
        variants(first: 20) {
          nodes {
            id
            price
            availableForSale
          }
        }
      }
    }
  }
`;

function numericId(id: string) {
  const part = id.split("/").pop() || id;
  return part;
}

function configOf(config: unknown) {
  if (!config || typeof config !== "object" || Array.isArray(config)) {
    return { productIds: [] as string[], variantIds: [] as string[], maxProducts: 3 };
  }
  const value = config as {
    productIds?: string[];
    variantIds?: string[];
    maxProducts?: number;
  };
  return {
    productIds: Array.isArray(value.productIds) ? value.productIds : [],
    variantIds: Array.isArray(value.variantIds) ? value.variantIds : [],
    maxProducts: value.maxProducts || 3,
  };
}

export async function loadUpsellProductMap(shopDomain: string, productIds: string[]) {
  const unique = [...new Set(productIds.filter(Boolean))].slice(0, 20);
  const empty = new Map<string, StorefrontUpsellProduct[]>();
  if (!unique.length) return empty;

  const sessions = await findSessionsByShop(shopDomain);
  const session =
    sessions.find((item) => !item.isOnline && item.accessToken) ||
    sessions.find((item) => item.accessToken);
  if (!session) return empty;

  const data = await adminGraphql<{ nodes: Array<ProductNode | null> }>(
    session,
    PRODUCTS_QUERY,
    { ids: unique },
  );

  const map = new Map<string, StorefrontUpsellProduct[]>();
  for (const node of data.nodes || []) {
    if (!node?.id || !node.title) continue;
    const variants = node.variants?.nodes || [];
    const products = variants
      .filter((variant) => variant.id)
      .map((variant) => ({
        id: numericId(node.id as string),
        title: node.title as string,
        handle: node.handle || "",
        imageUrl: node.featuredImage?.url || null,
        variantId: numericId(variant.id as string),
        priceCents: Math.round(Number(variant.price || 0) * 100),
        available: variant.availableForSale !== false,
      }));
    map.set(node.id, products);
    map.set(numericId(node.id), products);
  }
  return map;
}

export async function withUpsellProducts<T extends CampaignLike>(
  shopDomain: string,
  campaigns: T[],
) {
  const productIds = campaigns.flatMap((campaign) => configOf(campaign.config).productIds);
  let catalog = new Map<string, StorefrontUpsellProduct[]>();
  try {
    catalog = await loadUpsellProductMap(shopDomain, productIds);
  } catch (error) {
    console.error("Failed to load upsell products", error);
  }

  return campaigns.map((campaign) => {
    const config = configOf(campaign.config);
    const wantedVariants = new Set(config.variantIds.map(numericId));
    const products: StorefrontUpsellProduct[] = [];
    for (const productId of config.productIds) {
      const variants = catalog.get(productId) || catalog.get(numericId(productId)) || [];
      const match = wantedVariants.size
        ? variants.find((variant) => wantedVariants.has(variant.variantId))
        : variants.find((variant) => variant.available) || variants[0];
      if (!match) continue;
      if (products.some((item) => item.variantId === match.variantId)) continue;
      products.push(match);
      if (products.length >= config.maxProducts) break;
    }
    return { ...campaign, products };
  });
}
