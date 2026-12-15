"use client";

import { NavMenu } from "@shopify/app-bridge-react";

export default function AppNav() {
  return (
    <NavMenu>
      <a href="/" rel="home">
        Dashboard
      </a>
      <a href="/cart-editor">Cart Editor</a>
      <a href="/announcements">Announcements</a>
      <a href="/upsells">Upsells & Cross-sells</a>
      <a href="/sticky-cart">Sticky Cart</a>
      <a href="/rewards">Rewards</a>
      <a href="/discounts">Discounts</a>
      <a href="/free-gifts">Free Gifts</a>
      <a href="/addons">Product Add-ons</a>
      <a href="/analytics">Analytics</a>
      <a href="/settings">Settings</a>
      {/* <a href="/billing">Billing</a> */}
    </NavMenu>
  );
}
