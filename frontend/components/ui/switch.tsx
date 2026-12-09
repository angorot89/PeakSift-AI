"use client";

import { useMessages } from "@/components/i18n/i18n-provider";

/**
 * An on/off switch. The visible track is 24 × 44 px; on touch screens the button around it grows
 * to a 44 × 56 px target (the track stays centred), so it is easy to hit without looking bigger.
 * Name it with `labelledBy` (an element's id) or `label`.
 */
export function Switch({
  checked,
  onChange,
  labelledBy,
  describedBy,
  label,
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  labelledBy?: string;
  describedBy?: string;
  label?: string;
  disabled?: boolean;
}) {
  const words = useMessages().ui.switch;
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : label}
      aria-describedby={describedBy}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="group/switch relative inline-flex shrink-0 items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 pointer-coarse:h-11 pointer-coarse:w-14"
    >
      <span className="sr-only">{checked ? words.on : words.off}</span>
      <span
        aria-hidden="true"
        className={`relative inline-flex h-6 w-11 items-center rounded-full border transition-colors duration-150 ${
          checked ? "border-accent bg-accent" : "border-border-strong bg-surface-3"
        }`}
      >
        <span
          className={`inline-block size-[18px] rounded-full bg-white shadow transition-transform duration-150 motion-reduce:transition-none ${
            checked ? "translate-x-[22px] rtl:-translate-x-[22px]" : "translate-x-[2px] rtl:-translate-x-[2px]"
          }`}
        />
      </span>
    </button>
  );
}
