import { normalizeCartSettings } from "@/lib/cart/normalize";
import type { CartSettingsData } from "@/lib/validations/cart-settings";
import type {
  ApplyTemplateOptions,
  CartTemplate,
  TemplateAppearance,
} from "./types";

function appearancePatch(
  current: CartSettingsData,
  appearance: TemplateAppearance,
): Partial<CartSettingsData> {
  return {
    width: appearance.width,
    colors: { ...current.colors, ...appearance.colors },
    typography: { ...current.typography, ...appearance.typography },
    design: { ...current.design, ...appearance.design },
    announcement: {
      ...current.announcement,
      background: appearance.announcement.background,
      textColor: appearance.announcement.textColor,
      ...(appearance.announcement.enabled !== undefined
        ? { enabled: appearance.announcement.enabled }
        : {}),
      ...(appearance.announcement.text !== undefined
        ? { text: appearance.announcement.text }
        : {}),
    },
    freeShipping: {
      ...current.freeShipping,
      barColor: appearance.freeShipping.barColor,
      ...(appearance.freeShipping.enabled !== undefined
        ? { enabled: appearance.freeShipping.enabled }
        : {}),
    },
    checkout: {
      ...current.checkout,
      ...appearance.checkout,
    },
    upsell: {
      ...current.upsell,
      ...appearance.upsell,
    },
    stickyCart: {
      ...current.stickyCart,
      ...appearance.stickyCart,
      ...(appearance.stickyCart.textColor
        ? { iconColor: appearance.stickyCart.textColor }
        : {}),
    },
  };
}

/**
 * Apply a cart template's appearance settings onto the current editor state.
 * Never mutates campaign data, product selections, thresholds, or store config.
 */
export function applyCartTemplate(
  current: CartSettingsData,
  template: CartTemplate,
  options: ApplyTemplateOptions = {},
): CartSettingsData {
  const patch = appearancePatch(current, template.appearance);
  let next: CartSettingsData = normalizeCartSettings({
    ...current,
    ...patch,
  });

  if (options.applyModuleChanges && template.moduleOverrides?.length) {
    const overrideMap = new Map(
      template.moduleOverrides.map((m) => [m.id, m.enabled]),
    );
    next = normalizeCartSettings({
      ...next,
      modules: next.modules.map((mod) =>
        overrideMap.has(mod.id)
          ? { ...mod, enabled: overrideMap.get(mod.id)! }
          : mod,
      ),
    });
  }

  return next;
}

export function getTemplateChangeSummary(template: CartTemplate): string[] {
  const notes = [
    "Cart colors and accent palette",
    "Typography (font family and sizes)",
    "Spacing, border radius, and product image size",
    "Drawer width and button styles",
    "Announcement and rewards bar colors",
  ];
  if (template.moduleChangeNotes?.length) {
    notes.push(...template.moduleChangeNotes);
  }
  return notes;
}
