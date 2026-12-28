"use client";

import { Captions, ScanFace, Images, Scissors, ZoomIn, Maximize, Check, LoaderCircle } from "lucide-react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { activePreparation, setups, toggleOption, type DraftOptions, type Preparation } from "@/lib/preparation-rules";

const options = [
  ["words", Captions], ["framing", ScanFace], ["broll", Images], ["tighten", Scissors], ["zoom", ZoomIn], ["full_frame", Maximize],
] as const;
const checks = ["words", "framing", "broll"] as const;

type ControlsProps = {
  value: DraftOptions;
  onChange: (next: DraftOptions) => void;
  onSetup?: (recipe: (typeof setups)[keyof typeof setups]["recipe"]) => void;
};

export function DraftControls({ value, onChange, onSetup }: ControlsProps) {
  const t = useMessages().autoEdit.drafts;
  return (
    <fieldset className="@container/options min-w-0 space-y-2">
      <legend className="text-sm font-medium text-foreground">{t.options}</legend>
      {onSetup ? (
        <div role="group" aria-label={t.presets} className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-muted">{t.presets}</span>
          {(Object.keys(setups) as (keyof typeof setups)[]).map((key) => (
            <button type="button" key={key} onClick={() => {
              onSetup(setups[key].recipe);
              onChange(setups[key].options);
            }} className="rounded-full border border-border-strong px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:border-accent/50 hover:bg-accent/10">
              {t[key]}
            </button>
          ))}
        </div>
      ) : null}
      <p className="text-xs text-muted">{t.optionsHint}</p>
      <div className="grid gap-2 @[23rem]/options:grid-cols-2 @[38rem]/options:grid-cols-3">
        {options.filter(([name]) => name !== "full_frame" || onSetup).map(([name, Icon]) => (
          <label key={name} className={`flex cursor-pointer items-center gap-2 rounded-control border px-3 py-2.5 text-sm transition-colors ${value[name] ? "border-accent/40 bg-accent/[0.06] text-foreground" : "border-border text-muted hover:border-accent/40"}`}>
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            <span>{t[name]}</span>
            <input type="checkbox" className="ms-auto size-4 shrink-0 accent-[var(--accent)]" checked={value[name]}
              onChange={() => onChange(toggleOption(value, name))} />
          </label>
        ))}
      </div>
      <p className="text-xs text-subtle">{value.full_frame ? t.frameHint : t.pacingHint}</p>
    </fieldset>
  );
}

export function DraftProgress({ job }: { job: Preparation }) {
  const t = useMessages().autoEdit.drafts;
  return (
    <div className="space-y-2" role="status">
      <p className="flex items-center gap-1.5 text-sm font-medium text-foreground">
        {activePreparation(job) ? <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" /> : null}
        {job.stage === "ready" ? <Check aria-hidden="true" className="size-4 text-accent" /> : null}
        {t.stage[job.stage]}
      </p>
      <ul className="flex flex-wrap gap-1.5 text-xs text-muted">
        {checks.filter((name) => job.checks[name] !== "skipped").map((name) => (
          <li key={name} className="rounded-control border border-border px-2 py-1">
            {t[name]} · {t.check[job.checks[name]]}
          </li>
        ))}
      </ul>
    </div>
  );
}
