"use client";

import { InlineStack, Select, TextField } from "@shopify/polaris";

export type DateRangeValue = {
  from: string;
  to: string;
  preset: string;
};

function toInputDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

export function getPresetRange(preset: string): DateRangeValue {
  const to = new Date();
  const from = new Date();
  if (preset === "7d") from.setDate(to.getDate() - 7);
  else if (preset === "90d") from.setDate(to.getDate() - 90);
  else if (preset === "all") from.setFullYear(2020, 0, 1);
  else from.setDate(to.getDate() - 30);
  return {
    preset,
    from: toInputDate(from),
    to: toInputDate(to),
  };
}

export default function DateRangePicker({
  value,
  onChange,
}: {
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
}) {
  return (
    <InlineStack gap="300" wrap blockAlign="end">
      <Select
        label="Range"
        options={[
          { label: "Last 7 days", value: "7d" },
          { label: "Last 30 days", value: "30d" },
          { label: "Last 90 days", value: "90d" },
          { label: "All time", value: "all" },
          { label: "Custom", value: "custom" },
        ]}
        value={value.preset}
        onChange={(preset) => {
          if (preset === "custom") {
            onChange({ ...value, preset });
            return;
          }
          onChange(getPresetRange(preset));
        }}
      />
      <TextField
        label="From"
        type="date"
        autoComplete="off"
        value={value.from}
        onChange={(from) => onChange({ ...value, from, preset: "custom" })}
      />
      <TextField
        label="To"
        type="date"
        autoComplete="off"
        value={value.to}
        onChange={(to) => onChange({ ...value, to, preset: "custom" })}
      />
    </InlineStack>
  );
}
