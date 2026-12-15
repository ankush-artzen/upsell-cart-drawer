export const CART_ICON_OPTIONS = [
  { id: "option-1", label: "Option 1" },
  { id: "option-2", label: "Option 2" },
  { id: "option-3", label: "Option 3" },
] as const;

export const OPTIONAL_STICKY_ICONS = [
  { id: "gift", label: "Gift" },
  { id: "tag", label: "Tag" },
  { id: "heart", label: "Heart" },
  { id: "star", label: "Star" },
  { id: "percent", label: "Percent" },
  { id: "truck", label: "Truck" },
  { id: "bell", label: "Bell" },
  { id: "spark", label: "Spark" },
] as const;

export type CartIconId = (typeof CART_ICON_OPTIONS)[number]["id"];
export type OptionalStickyIconId = (typeof OPTIONAL_STICKY_ICONS)[number]["id"];

const ICON_ALIAS: Record<string, string> = {
  cart: "option-1",
  bag: "option-2",
  basket: "option-3",
};

const ICON_BODIES: Record<string, string> = {
  "option-1":
    '<circle cx="9" cy="20" r="1.25" fill="currentColor" stroke="none"/><circle cx="17.2" cy="20" r="1.25" fill="currentColor" stroke="none"/><path d="M3.5 4.5h2.2l1.9 10.4h10.4l1.7-6.8H7.1"/>',
  "option-2":
    '<path d="M6.4 8h11.2l-1 11.2H7.4L6.4 8z"/><path d="M9 8V6.8a3 3 0 0 1 6 0V8"/>',
  "option-3":
    '<path d="M3.8 9.2h16.4l-1.4 10.2H5.2L3.8 9.2z"/><path d="M3.8 13h16.4"/><path d="M8.6 9.2 10 4.8M15.4 9.2 14 4.8"/>',
  gift: '<rect x="4" y="10" width="16" height="9.2" rx="1.2"/><path d="M4 14.2h16M12 10v9.2"/><path d="M12 10c-1.6 0-3.2-1-3.2-2.5S10 5.2 12 7.6C14 5.2 15.6 5.6 15.6 7.5S13.6 10 12 10z"/>',
  tag: '<path d="M3.6 12.2 11.2 4.6h8.2v8.2l-7.6 7.6-8.2-8.2z"/><circle cx="15.6" cy="8.4" r="1" fill="currentColor" stroke="none"/>',
  heart:
    '<path d="M12 19.2s-6.4-4-6.4-8.1A3.35 3.35 0 0 1 12 8.3a3.35 3.35 0 0 1 6.4 2.8c0 4.1-6.4 8.1-6.4 8.1z"/>',
  star: '<path d="m12 3.8 1.9 4.4 4.8.4-3.6 3.1 1.1 4.7L12 14.2 7.8 16.4l1.1-4.7L5.3 8.6l4.8-.4L12 3.8z"/>',
  percent:
    '<circle cx="8" cy="8" r="2.3"/><circle cx="16" cy="16" r="2.3"/><path d="m16.8 6.2-9.6 11.6"/>',
  truck:
    '<path d="M3 7.2h10.2V16H3z"/><path d="M13.2 10.2H17l3.2 3.1V16h-7"/><circle cx="7" cy="17.4" r="1.35" fill="currentColor" stroke="none"/><circle cx="17.2" cy="17.4" r="1.35" fill="currentColor" stroke="none"/>',
  bell: '<path d="M6.2 16V11a5.8 5.8 0 0 1 11.6 0v5"/><path d="M4.8 16h14.4"/><path d="M10 18.4a2 2 0 0 0 4 0"/>',
  spark:
    '<path d="M12 3.2 13.3 9 19 12l-5.7 3L12 20.8 10.7 15 5 12l5.7-3L12 3.2z"/>',
};

function svg(body: string) {
  return `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

/** SVG markup for a sticky-cart icon. Unknown ids fall back to option 1. */
export function stickyIconMarkup(id: string) {
  const key = ICON_ALIAS[id] || id;
  const body = ICON_BODIES[key] || ICON_BODIES["option-1"];
  return svg(body);
}

export const STICKY_CSS_CLASSES = [
  { name: ".upcart-sticky", hint: "Floating button" },
  { name: ".upcart-sticky__icon", hint: "Cart icon" },
  { name: ".upcart-sticky__optional", hint: "Optional icon" },
  { name: ".upcart-sticky__badge", hint: "Quantity badge" },
  { name: ".upcart-sticky__label", hint: "Button label" },
  { name: ".upcart-sticky--labeled", hint: "Button when a label is set" },
  { name: ".upcart-sticky--bottom-right", hint: "Bottom right position" },
  { name: ".upcart-sticky--bottom-left", hint: "Bottom left position" },
  { name: ".upcart-sticky--top-right", hint: "Top right position" },
  { name: ".upcart-sticky--top-left", hint: "Top left position" },
  { name: ".upcart-sticky--desktop-only", hint: "Hidden on mobile" },
  { name: ".upcart-sticky--mobile-only", hint: "Hidden on desktop" },
] as const;
