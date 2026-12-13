"use client";

import { useEffect, useRef } from "react";
import { useLays } from "./store";

type Props = {
  id: string;
  kind?: "bag" | "ingredient";
  label?: string;
  className?: string;
};

/** Paints a cut-out rendered from the 3D bags (or an ingredient) into a canvas. */
export function BagImage({ id, kind = "bag", label, className }: Props) {
  const { cutouts } = useLays();
  const ref = useRef<HTMLCanvasElement>(null);
  const src = kind === "bag" ? cutouts.images[id] : cutouts.ingredients[id];

  useEffect(() => {
    const c = ref.current;
    if (!c || !src) return;
    c.width = src.width;
    c.height = src.height;
    const ctx = c.getContext("2d")!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(src, 0, 0);
  }, [src]);

  if (!src) return kind === "bag" ? <span className="bag-skeleton" /> : null;
  return (
    <canvas
      ref={ref}
      width={src.width}
      height={src.height}
      className={`bag-img ${className ?? ""}`}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    />
  );
}
