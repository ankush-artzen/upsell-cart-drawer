"use client";

import { useAppBridge } from "@shopify/app-bridge-react";
import { Fragment, useEffect, useState } from "react";
import { storeToken } from "@/app/actions";
import { noteShop, shopFromSessionToken } from "@/lib/client/shop";

export default function SessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const app = useAppBridge();
  const [shop, setShop] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const applyShop = (token: string) => {
      const next = shopFromSessionToken(token);
      noteShop(next);
      if (!cancelled && next) setShop(next);
      return next;
    };

    const sync = async () => {
      const token = await app.idToken();
      applyShop(token);
      await storeToken(token);
    };

    const timeout = window.setTimeout(() => {
      if (!cancelled) setReady(true);
    }, 4000);

    sync()
      .catch((error) => {
        console.error("Failed to store session token", error);
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });

    const onVisible = () => {
      if (document.visibilityState !== "visible") return;
      sync().catch((error) => {
        console.error("Failed to refresh session token", error);
      });
    };

    const onShopChange = (event: Event) => {
      const next = (event as CustomEvent<string>).detail;
      if (next) setShop(next);
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("upcart:shop-change", onShopChange);
    return () => {
      cancelled = true;
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("upcart:shop-change", onShopChange);
    };
  }, [app]);

  if (!ready) return null;

  return <Fragment key={shop ?? "shop"}>{children}</Fragment>;
}
