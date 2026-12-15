"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banner,
  BlockStack,
  Button,
  Card,
  FormLayout,
  Icon,
  InlineStack,
  Layout,
  Modal,
  Page,
  Select,
  Text,
  TextField,
} from "@shopify/polaris";
import { ChevronRightIcon, PlusIcon } from "@shopify/polaris-icons";
import ResourcePickerButton from "@/components/shared/ResourcePickerButton";
import { apiFetch } from "@/lib/client/api";
import { readApiError } from "@/lib/discounts/labels";
import {
  emptyTrigger,
  type DiscountReward,
  type DiscountRuleInput,
  type DiscountTrigger,
} from "@/lib/validations/discounts";
import styles from "./CreateDiscountPage.module.css";

const triggerChoices: Array<{
  type: DiscountTrigger["type"];
  title: string;
  detail: string;
}> = [
  {
    type: "products",
    title: "Specific products",
    detail: "Any item in the cart belongs to selected products or variants",
  },
  {
    type: "collections",
    title: "Specific collections",
    detail: "Any item in the cart belongs to selected collections",
  },
  {
    type: "cart_total",
    title: "Cart total",
    detail: "Combined value of all items before discounts",
  },
  {
    type: "cart_quantity",
    title: "Cart quantity",
    detail: "Total quantity of all items in the cart",
  },
  {
    type: "subscription",
    title: "Subscription",
    detail: "Any item in the cart has a subscription",
  },
  {
    type: "logged_in",
    title: "Customer is logged in",
    detail: "Targeted customer who is logged in",
  },
];

const rewardChoices: Array<{
  type: DiscountReward["type"];
  title: string;
  detail: string;
}> = [
  { type: "free_gift", title: "Free gift", detail: "Give a free gift" },
  {
    type: "cart_discount",
    title: "Cart discount",
    detail: "Apply a discount to the cart total",
  },
  {
    type: "free_shipping",
    title: "Free shipping",
    detail: "No standard shipping costs for the cart",
  },
];

function rewardOf(type: DiscountReward["type"]): DiscountReward {
  return {
    type,
    valueType: "percentage",
    value: 0,
    giftProductId: "",
    giftVariantId: "",
  };
}

function choiceFor(type: DiscountTrigger["type"]) {
  return triggerChoices.find((choice) => choice.type === type);
}

export default function CreateDiscountPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [slots, setSlots] = useState<Array<DiscountTrigger | null>>([null, null]);
  const [triggerSlot, setTriggerSlot] = useState<number | null>(null);
  const [reward, setReward] = useState<DiscountReward | null>(null);
  const [rewardOpen, setRewardOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<"draft" | "active" | null>(null);

  const triggers = slots.filter((slot): slot is DiscountTrigger => Boolean(slot));
  const filled = triggers.length;
  const canSave = Boolean(
    title.trim() && code.trim() && description.trim() && filled && reward,
  );

  const updateSlot = (index: number, patch: Partial<DiscountTrigger>) => {
    setSlots((current) =>
      current.map((slot, i) => (slot && i === index ? { ...slot, ...patch } : slot)),
    );
  };

  const chooseTrigger = (type: DiscountTrigger["type"]) => {
    if (triggerSlot === null) return;
    setSlots((current) =>
      current.map((slot, index) =>
        index === triggerSlot ? emptyTrigger(type) : slot,
      ),
    );
    setTriggerSlot(null);
  };

  const save = async (status: "draft" | "active") => {
    if (!reward) {
      setError("Select a reward");
      return;
    }
    setSaving(status);
    setError(null);
    const payload: DiscountRuleInput = {
      title,
      code,
      description,
      status,
      triggers,
      reward,
    };
    try {
      await apiFetch("/api/discounts", {
        method: "POST",
        body: JSON.stringify(payload),
      });
      router.push("/discounts");
    } catch (err) {
      setError(readApiError(err, "Could not save the discount"));
      setSaving(null);
    }
  };

  const usedTypes = new Set(triggers.map((trigger) => trigger.type));
  const openSlotType = triggerSlot === null ? null : slots[triggerSlot]?.type;
  const availableTriggers = triggerChoices.filter(
    (choice) => choice.type === openSlotType || !usedTypes.has(choice.type),
  );
  const selectedReward = rewardChoices.find((choice) => choice.type === reward?.type);

  return (
    <Page
      fullWidth
      title="Create a discount"
      backAction={{ content: "Discounts", url: "/discounts" }}
      primaryAction={{
        content: "Publish & exit",
        onAction: () => save("active"),
        loading: saving === "active",
        disabled: !canSave || saving === "draft",
      }}
      secondaryActions={[
        {
          content: "Save draft",
          onAction: () => save("draft"),
          loading: saving === "draft",
          disabled: !canSave || saving === "active",
        },
      ]}
    >
      <Layout>
        {error ? (
          <Layout.Section>
            <Banner tone="critical" onDismiss={() => setError(null)}>
              <p>{error}</p>
            </Banner>
          </Layout.Section>
        ) : null}

        <Layout.AnnotatedSection
          title="Overall"
          description="These fields will also be used in your custom template to display on your storefront."
        >
          <Card>
            <FormLayout>
              <FormLayout.Group>
                <TextField
                  label="Title"
                  requiredIndicator
                  placeholder="Free shipping"
                  value={title}
                  onChange={setTitle}
                  maxLength={50}
                  autoComplete="off"
                  suffix={<span className={styles.counter}>{title.length}/50</span>}
                />
                <TextField
                  label="Discount code"
                  requiredIndicator
                  placeholder="FREESHIP"
                  value={code}
                  onChange={setCode}
                  maxLength={25}
                  autoComplete="off"
                  suffix={<span className={styles.counter}>{code.length}/25</span>}
                />
              </FormLayout.Group>
              <TextField
                label="Description"
                requiredIndicator
                placeholder="Spend $50 or more to unlock free shipping on your order."
                value={description}
                onChange={setDescription}
                maxLength={300}
                autoComplete="off"
              />
            </FormLayout>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title={`Triggers * (${filled} of 2)`}
          description="These are the conditions that are met in order to offer a reward to a customer"
        >
          <Card padding="0">
            {slots.map((slot, index) => {
              const choice = slot ? choiceFor(slot.type) : null;
              return (
                <div key={index}>
                  {index > 0 ? <div className={styles.divider} /> : null}
                  {slot && choice ? (
                    <div className={styles.slotFilled}>
                      <BlockStack gap="300">
                        <InlineStack align="space-between" blockAlign="start">
                          <BlockStack gap="100">
                            <Text as="h3" variant="headingSm">
                              {choice.title}
                            </Text>
                            <Text as="p" tone="subdued">
                              {choice.detail}
                            </Text>
                          </BlockStack>
                          <Button
                            variant="plain"
                            tone="critical"
                            onClick={() =>
                              setSlots((current) =>
                                current.map((item, i) => (i === index ? null : item)),
                              )
                            }
                          >
                            Remove
                          </Button>
                        </InlineStack>
                        <TriggerFields
                          trigger={slot}
                          onChange={(patch) => updateSlot(index, patch)}
                        />
                      </BlockStack>
                    </div>
                  ) : (
                    <div className={styles.slot}>
                      <Button icon={PlusIcon} onClick={() => setTriggerSlot(index)}>
                        Add trigger
                      </Button>
                    </div>
                  )}
                </div>
              );
            })}
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection
          title="Reward *"
          description="These are the rewards offered to your customer when the above triggers are met"
        >
          <Card padding="0">
            {reward && selectedReward ? (
              <div className={styles.slotFilled}>
                <BlockStack gap="300">
                  <InlineStack align="space-between" blockAlign="start">
                    <BlockStack gap="100">
                      <Text as="h3" variant="headingSm">
                        {selectedReward.title}
                      </Text>
                      <Text as="p" tone="subdued">
                        {selectedReward.detail}
                      </Text>
                    </BlockStack>
                    <Button variant="plain" onClick={() => setReward(null)}>
                      Remove
                    </Button>
                  </InlineStack>
                  <RewardFields reward={reward} onChange={setReward} />
                </BlockStack>
              </div>
            ) : (
              <div className={styles.slot}>
                <Button icon={PlusIcon} onClick={() => setRewardOpen(true)}>
                  Add reward
                </Button>
              </div>
            )}
          </Card>
        </Layout.AnnotatedSection>
      </Layout>

      <Modal
        open={triggerSlot !== null}
        onClose={() => setTriggerSlot(null)}
        title="Select a trigger condition"
      >
        <Modal.Section flush>
          <ChoiceList
            choices={availableTriggers}
            onSelect={(type) => chooseTrigger(type as DiscountTrigger["type"])}
          />
        </Modal.Section>
      </Modal>

      <Modal
        open={rewardOpen}
        onClose={() => setRewardOpen(false)}
        title="Select a reward"
      >
        <Modal.Section flush>
          <ChoiceList
            choices={rewardChoices}
            onSelect={(type) => {
              setReward(rewardOf(type as DiscountReward["type"]));
              setRewardOpen(false);
            }}
          />
        </Modal.Section>
      </Modal>
    </Page>
  );
}

function ChoiceList({
  choices,
  onSelect,
}: {
  choices: Array<{ type: string; title: string; detail: string }>;
  onSelect: (type: string) => void;
}) {
  return (
    <div className={styles.options}>
      {choices.map((choice) => (
        <button
          key={choice.type}
          type="button"
          className={styles.option}
          onClick={() => onSelect(choice.type)}
        >
          <span>
            <span className={styles.optionTitle}>{choice.title}</span>
            <span className={styles.optionDetail}>{choice.detail}</span>
          </span>
        </button>
        
      ))}
    </div>
  );
}

function TriggerFields({
  trigger,
  onChange,
}: {
  trigger: DiscountTrigger;
  onChange: (patch: Partial<DiscountTrigger>) => void;
}) {
  if (trigger.type === "products") {
    return (
      <BlockStack gap="200">
        <ResourcePickerButton
          type="product"
          label={
            trigger.productIds.length
              ? `${trigger.productIds.length} product(s) selected`
              : "Select products"
          }
          selectedIds={trigger.productIds}
          onSelect={(resources) =>
            onChange({
              productIds: resources.map((item) => item.id),
              variantIds: resources.flatMap((item) =>
                (item.variants || []).map((variant) => variant.id),
              ),
            })
          }
        />
        <TextField
          label="Minimum quantity"
          type="number"
          value={String(trigger.minQuantity)}
          onChange={(value) =>
            onChange({ minQuantity: Math.max(1, Number(value) || 1) })
          }
          autoComplete="off"
        />
      </BlockStack>
    );
  }

  if (trigger.type === "collections") {
    return (
      <BlockStack gap="200">
        <ResourcePickerButton
          type="collection"
          label={
            trigger.collectionIds.length
              ? `${trigger.collectionIds.length} collection(s) selected`
              : "Select collections"
          }
          selectedIds={trigger.collectionIds}
          onSelect={(resources) =>
            onChange({ collectionIds: resources.map((item) => item.id) })
          }
        />
        <TextField
          label="Minimum quantity"
          type="number"
          value={String(trigger.minQuantity)}
          onChange={(value) =>
            onChange({ minQuantity: Math.max(1, Number(value) || 1) })
          }
          autoComplete="off"
        />
      </BlockStack>
    );
  }

  if (trigger.type === "cart_total") {
    return (
      <TextField
        label="Minimum cart total"
        type="number"
        prefix="$"
        value={trigger.minAmountCents ? String(trigger.minAmountCents / 100) : ""}
        onChange={(value) =>
          onChange({
            minAmountCents: Math.max(0, Math.round((Number(value) || 0) * 100)),
          })
        }
        autoComplete="off"
      />
    );
  }

  if (trigger.type === "cart_quantity") {
    return (
      <TextField
        label="Minimum items"
        type="number"
        value={String(trigger.minItems)}
        onChange={(value) =>
          onChange({ minItems: Math.max(1, Number(value) || 1) })
        }
        autoComplete="off"
      />
    );
  }

  return null;
}

function RewardFields({
  reward,
  onChange,
}: {
  reward: DiscountReward;
  onChange: (reward: DiscountReward) => void;
}) {
  if (reward.type === "cart_discount") {
    return (
      <FormLayout>
        <FormLayout.Group>
          <Select
            label="Amount type"
            options={[
              { label: "Percentage", value: "percentage" },
              { label: "Fixed amount", value: "fixed" },
            ]}
            value={reward.valueType}
            onChange={(value) =>
              onChange({
                ...reward,
                valueType: value as DiscountReward["valueType"],
              })
            }
          />
          <TextField
            label="Amount"
            type="number"
            prefix={reward.valueType === "fixed" ? "$" : undefined}
            suffix={reward.valueType === "percentage" ? "%" : undefined}
            value={reward.value ? String(reward.value) : ""}
            onChange={(value) => onChange({ ...reward, value: Number(value) || 0 })}
            autoComplete="off"
          />
        </FormLayout.Group>
      </FormLayout>
    );
  }

  if (reward.type === "free_gift") {
    return (
      <ResourcePickerButton
        type="variant"
        multiple={false}
        label={reward.giftVariantId ? "Gift selected" : "Select gift product"}
        selectedIds={reward.giftProductId ? [reward.giftProductId] : []}
        onSelect={(resources) => {
          const product = resources[0];
          const variant = product?.variants?.[0];
          onChange({
            ...reward,
            giftProductId: product?.id || "",
            giftVariantId: variant?.id || "",
          });
        }}
      />
    );
  }

  return null;
}
