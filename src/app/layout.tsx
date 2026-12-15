import type { Metadata } from "next";
import Providers from "@/app/providers/providers";
import AppNav from "@/components/layout/AppNav";
import "./globals.css";

export const metadata: Metadata = {
  title: "UpCart — Cart Drawer & Upsells",
  description: "Production cart drawer and upsell app for Shopify",
  other: {
    "shopify-api-key": process.env.NEXT_PUBLIC_SHOPIFY_API_KEY || "",
    "shopify-app-origins": process.env.NEXT_PUBLIC_HOST || "",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="https://cdn.shopify.com/shopifycloud/app-bridge.js" />
      </head>
      <body>
        <Providers>
          <AppNav />
          {children}
        </Providers>
      </body>
    </html>
  );
}
