"use client";

import { noteShop, shopFromSessionToken } from "@/lib/client/shop";

declare global {
  interface Window {
    shopify?: {
      idToken: () => Promise<string>;
      resourcePicker?: (options: {
        type: "product" | "collection" | "variant";
        multiple?: boolean;
        selectionIds?: Array<{ id: string }>;
        filter?: { variants?: boolean };
      }) => Promise<
        | Array<{
            id: string;
            title?: string;
            images?: Array<{ originalSrc?: string }>;
            variants?: Array<{ id?: string; title?: string }>;
          }>
        | undefined
      >;
      saveBar?: {
        show: (id?: string) => Promise<void> | void;
        hide: (id?: string) => Promise<void> | void;
      };
    };
  }
}

async function getToken() {
  if (typeof window === "undefined" || !window.shopify?.idToken) {
    throw new Error("App Bridge is not available");
  }
  return window.shopify.idToken();
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  attempt = 0,
): Promise<T> {
  const token = await getToken();
  const shop = shopFromSessionToken(token);
  if (!noteShop(shop)) {
    window.dispatchEvent(
      new CustomEvent("upcart:shop-change", { detail: shop }),
    );
    throw new Error("Store changed. Loading this store's settings.");
  }

  const headers = new Headers(init.headers || {});
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (
    response.status === 401 &&
    attempt < 1 &&
    response.headers.get("X-Shopify-Retry-Invalid-Session-Request")
  ) {
    return apiFetch(path, init, attempt + 1);
  }

  if (!response.ok) {
    const text = await response.text();
    throw new Error(text || `Request failed: ${response.status}`);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}
