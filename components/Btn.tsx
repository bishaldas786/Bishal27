"use client";

import { useRef } from "react";
import { useMagnetic } from "@/lib/useMagnetic";

type Props = {
  href?: string;
  onClick?: () => void;
  children: string;
  variant?: string;
  arrow?: boolean;
  external?: boolean;
  cursor?: string;
  ariaLabel?: string;
};

const Arrow = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

/** Magnetic pill: the label rolls over, the fill rises from the bottom. */
export default function Btn({ href, onClick, children, variant = "", arrow, external, cursor, ariaLabel }: Props) {
  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  useMagnetic(ref);
  const inner = (
    <>
      <span className="btn-t">
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
      {arrow && <Arrow />}
    </>
  );
  const cls = `btn ${variant}`;
  if (href)
    return (
      <a ref={ref} className={cls} href={href} data-cursor={cursor} aria-label={ariaLabel}
        {...(external ? { target: "_blank", rel: "noopener" } : {})}>
        {inner}
      </a>
    );
  return (
    <button ref={ref} type="button" className={cls} onClick={onClick} data-cursor={cursor} aria-label={ariaLabel}>
      {inner}
    </button>
  );
}
