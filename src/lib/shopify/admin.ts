import { Session } from "@shopify/shopify-api";
import shopify from "@/lib/shopify/initialize-context";

export { ensureShopRecord } from "@/lib/shopify/shop-record";

export async function adminGraphql<T = unknown>(
  session: Session,
  query: string,
  variables?: Record<string, unknown>,
): Promise<T> {
  const client = new shopify.clients.Graphql({ session });
  const response = await client.request(query, { variables });
  return response.data as T;
}
