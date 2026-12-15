"use client";

import { useEffect, useRef } from "react";

/** Injects CSS as text so merchant styles cannot break out of the style tag. */
export default function CssText({ css }: { css: string }) {
  const ref = useRef<HTMLStyleElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.textContent = css;
  }, [css]);

  return <style ref={ref} />;
}
