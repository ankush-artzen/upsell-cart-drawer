"use client";

import { useEffect, useRef } from "react";
import { BlockStack, Button, Checkbox, FormLayout, Select, TextField } from "@shopify/polaris";
import ColorField from "@/components/shared/ColorField";
import PixelField from "@/components/shared/PixelField";
import SettingsSection from "@/components/shared/SettingsSection";
import type { CartSettingsData } from "@/lib/validations/cart-settings";

function withModule(
  settings: CartSettingsData,
  enabled: boolean,
) {
  return settings.modules.map((mod) =>
    mod.id === "announcements" ? { ...mod, enabled } : mod,
  );
}

function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromLocalInput(value: string) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString();
}

export default function AnnouncementSettings({
  settings,
  update,
  updateMany,
}: {
  settings: CartSettingsData;
  update: <K extends keyof CartSettingsData>(
    key: K,
    value: CartSettingsData[K],
  ) => void;
  updateMany: (
    partial:
      | Partial<CartSettingsData>
      | ((prev: CartSettingsData) => Partial<CartSettingsData>),
  ) => void;
}) {
  const bannerOn = settings.announcement.enabled;
  const countdownOn = settings.countdown.enabled;
  const userHidCountdown = useRef(false);

  useEffect(() => {
    if (userHidCountdown.current) return;
    if (!settings.countdown.endAt || settings.countdown.enabled) return;
    updateMany((prev) => ({
      countdown: { ...prev.countdown, enabled: true },
      modules: withModule(prev, true),
    }));
  }, [settings.countdown.enabled, settings.countdown.endAt, updateMany]);

  return (
    <BlockStack gap="400">
      <SettingsSection
        title="Banner"
        description="Add banners and countdown messages inside the cart drawer to drive urgency and trust."
      >
        <FormLayout>
          <Checkbox
            label="Show banner"
            checked={bannerOn}
            onChange={(enabled) =>
              updateMany({
                announcement: { ...settings.announcement, enabled },
                modules: withModule(settings, enabled || countdownOn),
              })
            }
          />
          <TextField
            label="Message"
            value={settings.announcement.text}
            onChange={(text) =>
              update("announcement", { ...settings.announcement, text })
            }
            autoComplete="off"
            multiline={2}
            helpText="An active scheduled banner replaces this message in the live cart."
          />
          <TextField
            label="Icon"
            value={settings.announcement.icon}
            onChange={(icon) =>
              update("announcement", { ...settings.announcement, icon })
            }
            autoComplete="off"
            helpText="Optional emoji or short symbol shown before the message."
          />
          <ColorField
            label="Background"
            value={settings.announcement.background}
            onChange={(background) =>
              update("announcement", { ...settings.announcement, background })
            }
          />
          <ColorField
            label="Text color"
            value={settings.announcement.textColor}
            onChange={(textColor) =>
              update("announcement", { ...settings.announcement, textColor })
            }
          />
          <PixelField
            label="Text size"
            value={settings.typography.announcementSize}
            min={10}
            max={24}
            onChange={(announcementSize) =>
              update("typography", { ...settings.typography, announcementSize })
            }
          />
          <Select
            label="Motion"
            options={[
              { label: "Static", value: "static" },
              { label: "Carousel", value: "carousel" },
              { label: "Marquee", value: "marquee" },
            ]}
            value={settings.announcement.mode}
            onChange={(mode) =>
              update("announcement", {
                ...settings.announcement,
                mode: mode as CartSettingsData["announcement"]["mode"],
              })
            }
            helpText="Optional. Static shows one message. Carousel rotates messages. Marquee scrolls them."
          />
          {settings.announcement.mode !== "static" ? (
            <TextField
              label="Extra messages"
              value={settings.announcement.messages.join("\n")}
              onChange={(value) =>
                update("announcement", {
                  ...settings.announcement,
                  messages: value
                    .split("\n")
                    .slice(0, 8)
                    .map((line) => line.slice(0, 200)),
                })
              }
              multiline={4}
              autoComplete="off"
              helpText="One message per line, up to 8. The main message is always included."
            />
          ) : null}
          {settings.announcement.mode === "carousel" ? (
            <TextField
              label="Rotate every (seconds)"
              type="number"
              min={2}
              max={15}
              value={String(settings.announcement.carouselSeconds)}
              onChange={(value) =>
                update("announcement", {
                  ...settings.announcement,
                  carouselSeconds: Math.min(15, Math.max(2, Number(value) || 4)),
                })
              }
              autoComplete="off"
            />
          ) : null}
          {settings.announcement.mode === "marquee" ? (
            <TextField
              label="Scroll duration (seconds)"
              type="number"
              min={8}
              max={40}
              value={String(settings.announcement.marqueeSeconds)}
              onChange={(value) =>
                update("announcement", {
                  ...settings.announcement,
                  marqueeSeconds: Math.min(40, Math.max(8, Number(value) || 18)),
                })
              }
              autoComplete="off"
              helpText="How long one full scroll takes. A lower number scrolls faster."
            />
          ) : null}
        </FormLayout>
      </SettingsSection>

      <SettingsSection
        title="Countdown"
        description="A timer in the cart drawer. It appears with the banner, or on its own when the banner is off."
      >
        <FormLayout>
          <Checkbox
            label="Show countdown"
            checked={countdownOn}
            onChange={(enabled) => {
              userHidCountdown.current = !enabled;
              updateMany((prev) => ({
                countdown: { ...prev.countdown, enabled },
                modules: withModule(prev, enabled || prev.announcement.enabled),
              }));
            }}
          />
          <TextField
            label="Countdown label"
            value={settings.countdown.label}
            onChange={(label) =>
              updateMany((prev) => ({
                countdown: { ...prev.countdown, label },
              }))
            }
            autoComplete="off"
          />
          <TextField
            label="Countdown end"
            type="datetime-local"
            value={toLocalInput(settings.countdown.endAt)}
            onChange={(value) => {
              const endAt = value ? fromLocalInput(value) : null;
              if (value && !endAt) return;
              updateMany((prev) => {
                if (prev.countdown.endAt === endAt) return {};
                if (endAt) userHidCountdown.current = false;
                return {
                  countdown: {
                    ...prev.countdown,
                    endAt,
                    enabled: endAt ? true : prev.countdown.enabled,
                  },
                  modules: withModule(
                    prev,
                    Boolean(endAt) ||
                      prev.announcement.enabled ||
                      prev.countdown.enabled,
                  ),
                };
              });
            }}
            autoComplete="off"
            helpText="The preview counts down to this time, once a second. Turn Show countdown off to hide it."
          />
          <PixelField
            label="Label size"
            value={settings.countdown.labelSize}
            min={10}
            max={28}
            onChange={(labelSize) =>
              updateMany((prev) => ({
                countdown: { ...prev.countdown, labelSize },
              }))
            }
          />
          <PixelField
            label="Number size"
            value={settings.countdown.valueSize}
            min={12}
            max={48}
            onChange={(valueSize) =>
              updateMany((prev) => ({
                countdown: { ...prev.countdown, valueSize },
              }))
            }
          />
          <PixelField
            label="Unit size"
            value={settings.countdown.unitSize}
            min={8}
            max={20}
            onChange={(unitSize) =>
              updateMany((prev) => ({
                countdown: { ...prev.countdown, unitSize },
              }))
            }
          />
          <ColorField
            label="Background"
            value={settings.countdown.background}
            onChange={(background) =>
              updateMany((prev) => ({
                countdown: { ...prev.countdown, background },
              }))
            }
          />
          <ColorField
            label="Label color"
            value={settings.countdown.labelColor}
            onChange={(labelColor) =>
              updateMany((prev) => ({
                countdown: { ...prev.countdown, labelColor },
              }))
            }
          />
          <ColorField
            label="Number color"
            value={settings.countdown.valueColor}
            onChange={(valueColor) =>
              updateMany((prev) => ({
                countdown: { ...prev.countdown, valueColor },
              }))
            }
          />
          <ColorField
            label="Unit color"
            value={settings.countdown.unitColor}
            onChange={(unitColor) =>
              updateMany((prev) => ({
                countdown: { ...prev.countdown, unitColor },
              }))
            }
          />
          <ColorField
            label="Separator color"
            value={settings.countdown.separatorColor}
            onChange={(separatorColor) =>
              updateMany((prev) => ({
                countdown: { ...prev.countdown, separatorColor },
              }))
            }
          />
          <Button url="/announcements">Manage scheduled banners</Button>
        </FormLayout>
      </SettingsSection>
    </BlockStack>
  );
}
