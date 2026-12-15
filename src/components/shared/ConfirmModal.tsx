"use client";

import { Modal, Text } from "@shopify/polaris";

export default function ConfirmModal({
  open,
  title,
  message,
  primaryActionLabel = "Confirm",
  destructive,
  loading,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  primaryActionLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      primaryAction={{
        content: primaryActionLabel,
        onAction: onConfirm,
        destructive,
        loading,
      }}
      secondaryActions={[{ content: "Cancel", onAction: onClose }]}
    >
      <Modal.Section>
        <Text as="p">{message}</Text>
      </Modal.Section>
    </Modal>
  );
}
