/** Minimal HTML allowlist sanitizer for merchant custom HTML. */
const ALLOWED_TAGS = new Set([
  "b",
  "i",
  "em",
  "strong",
  "a",
  "p",
  "br",
  "ul",
  "ol",
  "li",
  "span",
  "div",
]);

export function sanitizeHtml(input: string): string {
  if (!input) return "";
  // Strip scripts/styles and event handlers
  let html = input
    .replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");

  html = html.replace(/<\/?([a-z0-9]+)(\s[^>]*)?>/gi, (match, tag: string) => {
    const name = tag.toLowerCase();
    if (!ALLOWED_TAGS.has(name)) return "";
    if (name === "a") {
      const hrefMatch = match.match(/href\s*=\s*("([^"]*)"|'([^']*)')/i);
      const href = hrefMatch?.[2] || hrefMatch?.[3] || "#";
      if (/^https?:\/\//i.test(href) || href.startsWith("/")) {
        return `<a href="${href}" rel="noopener noreferrer">`;
      }
      return "<a>";
    }
    if (match.startsWith("</")) return `</${name}>`;
    return `<${name}>`;
  });

  return html.slice(0, 10_000);
}
