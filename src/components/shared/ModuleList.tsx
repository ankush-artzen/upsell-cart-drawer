"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { BlockStack, Card, Checkbox, InlineStack, Text } from "@shopify/polaris";
import { MODULE_LABELS } from "@/lib/cart/defaults";
import type { CartModuleId } from "@/lib/validations/cart-settings";

export type ModuleItem = { id: CartModuleId; enabled: boolean };

function SortableRow({
  item,
  onToggle,
}: {
  item: ModuleItem;
  onToggle: (id: CartModuleId, enabled: boolean) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition } =
    useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    padding: "10px 12px",
    border: "1px solid var(--p-color-border, #e1e3e5)",
    borderRadius: 8,
    background: "#fff",
    marginBottom: 8,
    cursor: "grab",
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <InlineStack align="space-between" blockAlign="center">
        <InlineStack gap="300" blockAlign="center">
          <Text as="span" tone="subdued">
            ⋮⋮
          </Text>
          <Text as="span">{MODULE_LABELS[item.id]}</Text>
        </InlineStack>
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <Checkbox
            label="Enabled"
            labelHidden
            checked={item.enabled}
            onChange={(checked) => onToggle(item.id, checked)}
          />
        </div>
      </InlineStack>
    </div>
  );
}

export default function ModuleList({
  modules,
  onChange,
}: {
  modules: ModuleItem[];
  onChange: (modules: ModuleItem[]) => void;
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const onDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = modules.findIndex((m) => m.id === active.id);
    const newIndex = modules.findIndex((m) => m.id === over.id);
    onChange(arrayMove(modules, oldIndex, newIndex));
  };

  return (
    <Card>
      <BlockStack gap="300">
        <Text as="h3" variant="headingSm">
          Cart modules
        </Text>
        <Text as="p" tone="subdued">
          Drag to reorder. Toggle to show or hide in the cart drawer.
        </Text>
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={modules.map((m) => m.id)}
            strategy={verticalListSortingStrategy}
          >
            {modules.map((item) => (
              <SortableRow
                key={item.id}
                item={item}
                onToggle={(id, enabled) =>
                  onChange(
                    modules.map((m) => (m.id === id ? { ...m, enabled } : m)),
                  )
                }
              />
            ))}
          </SortableContext>
        </DndContext>
      </BlockStack>
    </Card>
  );
}
