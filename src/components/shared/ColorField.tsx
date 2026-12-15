"use client";

import { InlineStack, TextField, Text } from "@shopify/polaris";

const PRESETS = [
  "#111111",
  "#ffffff",
  "#f6f6f7",
  "#e5e7eb",
  "#6b7280",
  "#16a34a",
  "#2563eb",
  "#dc2626",
  "#f59e0b",
  "#7c3aed",
];

function toHex(value: string) {
  const v = (value || "").trim();
  if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
  if (/^#[0-9a-fA-F]{3}$/.test(v)) {
    const [, a, b, c] = v;
    return `#${a}${a}${b}${b}${c}${c}`.toLowerCase();
  }
  return "#000000";
}

export default function ColorField({
  label,
  value,
  onChange,
  helpText,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  helpText?: string;
}) {
  const hex = toHex(value);

  return (
    <div>
      <Text as="p" variant="bodyMd">
        {label}
      </Text>
      <div style={{ marginTop: 6 }}>
        <InlineStack gap="300" blockAlign="center" wrap>
          <input
            type="color"
            aria-label={label}
            value={hex}
            onChange={(e) => onChange(e.target.value)}
            style={{
              width: 44,
              height: 36,
              padding: 0,
              border: "1px solid #c9cccf",
              borderRadius: 8,
              background: "transparent",
              cursor: "pointer",
            }}
          />
          <div style={{ flex: 1, minWidth: 160 }}>
            <TextField
              label={label}
              labelHidden
              value={value}
              onChange={onChange}
              autoComplete="off"
              helpText={helpText}
              connectedRight={
                <div
                  style={{
                    width: 36,
                    height: 36,
                    borderRadius: 6,
                    border: "1px solid #c9cccf",
                    background: hex,
                  }}
                  aria-hidden
                />
              }
            />
          </div>
        </InlineStack>
      </div>
      <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
        {PRESETS.map((color) => (
          <button
            key={color}
            type="button"
            title={color}
            onClick={() => onChange(color)}
            style={{
              width: 22,
              height: 22,
              borderRadius: 999,
              border:
                hex === color ? "2px solid #111" : "1px solid rgba(0,0,0,.2)",
              background: color,
              cursor: "pointer",
              padding: 0,
            }}
          />
        ))}
      </div>
    </div>
  );
}
