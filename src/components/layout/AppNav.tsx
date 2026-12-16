"use client";

import { NavMenu } from "@shopify/app-bridge-react";

export default function AppNav() {
  return (
    <NavMenu>
      <a href="/" rel="home">
        Upcart Cart Drawer
      </a>
      <a href="/cart-editor">Carts</a>
      <a href="/discounts">Discounts</a>
      <a href="/sticky-cart">Sticky cart</a>
      <a href="/analytics">Analytics</a>
      <a href="/help">Help & Support</a>
    </NavMenu>
  );
}
