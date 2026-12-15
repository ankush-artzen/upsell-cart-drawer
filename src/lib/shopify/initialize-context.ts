import "@shopify/shopify-api/adapters/web-api";
import {
  ApiVersion,
  LogSeverity,
  shopifyApi,
} from "@shopify/shopify-api";

const shopify = shopifyApi({
  apiKey: process.env.SHOPIFY_API_KEY || "",
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  scopes: (process.env.SCOPES || "").split(",").filter(Boolean),
  hostName: (process.env.HOST || process.env.SHOPIFY_APP_URL || "")
    .replace(/https?:\/\//, "")
    .replace(/\/$/, ""),
  hostScheme: "https",
  isEmbeddedApp: true,
  apiVersion: ApiVersion.October25,
  logger: {
    level:
      process.env.NODE_ENV === "development"
        ? LogSeverity.Warning
        : LogSeverity.Error,
  },
});

export default shopify;
