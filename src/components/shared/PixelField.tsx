"use client";

import { InlineStack, RangeSlider, TextField, Text } from "@shopify/polaris";

/** Exact px control: number input + slider for live cart design edits. */
export default function PixelField({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  helpText,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  helpText?: string;
}) {
  const safe = Number.isFinite(value) ? value : min;

  return (
    <div>
      <InlineStack align="space-between" blockAlign="center" wrap>
        <Text as="p" variant="bodyMd">
          {label}
        </Text>
        <div style={{ width: 96 }}>
          <TextField
            label={label}
            labelHidden
            type="number"
            suffix="px"
            autoComplete="off"
            min={min}
            max={max}
            value={String(safe)}
            onChange={(v) => {
              const next = Math.round(Number(v));
              if (!Number.isFinite(next)) return;
              onChange(Math.min(max, Math.max(min, next)));
            }}
          />
        </div>
      </InlineStack>
      <div style={{ marginTop: 8 }}>
        <RangeSlider
          label={label}
          labelHidden
          value={safe}
          min={min}
          max={max}
          step={step}
          onChange={(v) => onChange(Number(v))}
          output
        />
      </div>
      {helpText ? (
        <Text as="p" tone="subdued" variant="bodySm">
          {helpText}
        </Text>
      ) : null}
    </div>
  );
}
