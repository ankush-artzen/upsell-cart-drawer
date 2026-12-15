"use client";

import { AppProvider as PolarisProvider } from "@shopify/polaris";
import "@shopify/polaris/build/esm/styles.css";
import enTranslations from "@shopify/polaris/locales/en.json";
import SessionProvider from "@/app/providers/session-provider";

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <PolarisProvider i18n={enTranslations}>
      <SessionProvider>{children}</SessionProvider>
    </PolarisProvider>
  );
}
