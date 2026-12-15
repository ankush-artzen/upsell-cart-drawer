"use client";

import { useAppBridge } from "@shopify/app-bridge-react";
import { useEffect } from "react";
import { storeToken } from "@/app/actions";

export default function SessionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const app = useAppBridge();

  useEffect(() => {
    let cancelled = false;

    app
      .idToken()
      .then(async (token) => {
        if (cancelled) return;
        await storeToken(token);
      })
      .catch((error) => {
        console.error("Failed to store session token", error);
      });

    return () => {
      cancelled = true;
    };
  }, [app]);

  return <>{children}</>;
}
