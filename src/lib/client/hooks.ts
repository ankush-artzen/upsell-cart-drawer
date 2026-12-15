"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function useUnsavedChanges<T>(value: T, savedValue: T) {
  const dirty = JSON.stringify(value) !== JSON.stringify(savedValue);
  return dirty;
}

export function useAppBridgeSaveBar({
  dirty,
  saving,
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  saving?: boolean;
  onSave: () => void | Promise<void>;
  onDiscard: () => void;
}) {
  const saveRef = useRef(onSave);
  const discardRef = useRef(onDiscard);
  saveRef.current = onSave;
  discardRef.current = onDiscard;

  useEffect(() => {
    const saveBar = window.shopify?.saveBar;
    if (!saveBar) return;

    if (dirty) {
      void saveBar.show("upcart-save-bar");
    } else {
      void saveBar.hide("upcart-save-bar");
    }
  }, [dirty, saving]);

  useEffect(() => {
    const onSaveEvent = () => {
      void saveRef.current();
    };
    const onDiscardEvent = () => {
      discardRef.current();
    };

    document.addEventListener("shopify:save", onSaveEvent);
    document.addEventListener("shopify:discard", onDiscardEvent);
    return () => {
      document.removeEventListener("shopify:save", onSaveEvent);
      document.removeEventListener("shopify:discard", onDiscardEvent);
      void window.shopify?.saveBar?.hide("upcart-save-bar");
    };
  }, []);
}

export function useShopDomain() {
  const [shop, setShop] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("shop");
    if (fromQuery) {
      setShop(fromQuery);
      return;
    }
    const host = params.get("host");
    if (host) {
      try {
        const decoded = atob(host);
        const domain = decoded.split("/")[0];
        if (domain) setShop(domain);
      } catch {
        // ignore
      }
    }
  }, []);

  return shop;
}

export function useThemeEditorUrl(shopDomain: string | null) {
  return useCallback(() => {
    if (!shopDomain) return;
    const handle = shopDomain.replace(".myshopify.com", "");
    const url = `https://admin.shopify.com/store/${handle}/themes/current/editor?context=apps`;
    window.open(url, "_blank");
  }, [shopDomain]);
}
