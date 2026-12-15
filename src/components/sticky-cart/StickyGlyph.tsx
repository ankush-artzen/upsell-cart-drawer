import { stickyIconMarkup } from "@/lib/cart/sticky-icons";

export default function StickyGlyph({
  id,
  size = 22,
}: {
  id: string;
  size?: number;
}) {
  return (
    <span
      style={{
        width: size,
        height: size,
        display: "inline-flex",
        flex: "0 0 auto",
      }}
      aria-hidden
      dangerouslySetInnerHTML={{ __html: stickyIconMarkup(id) }}
    />
  );
}
