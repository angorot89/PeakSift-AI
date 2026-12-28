"use client";

import { Captions, ScanFace, Images, Scissors, ZoomIn, Check, LoaderCircle } from "lucide-react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { activePreparation, type DraftOptions, type Preparation } from "@/lib/preparation-rules";

const options = [
  ["words", Captions], ["framing", ScanFace], ["broll", Images], ["tighten", Scissors], ["zoom", ZoomIn],
] as const;
const checks = ["words", "framing", "broll"] as const;

export function DraftControls({ value, onChange }: { value: DraftOptions; onChange: (next: DraftOptions) => void }) {
  const t = useMessages().autoEdit.drafts;
  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground">{t.options}</legend>
      <p className="text-xs text-muted">{t.optionsHint}</p>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {options.map(([name, Icon]) => (
          <label key={name} className={`flex cursor-pointer items-center gap-2 rounded-control border px-3 py-2.5 text-sm transition-colors ${value[name] ? "border-accent/40 bg-accent/[0.06] text-foreground" : "border-border text-muted hover:border-accent/40"}`}>
            <Icon aria-hidden="true" className="size-4 shrink-0" />
            <span>{t[name]}</span>
            <input type="checkbox" className="ms-auto size-4 shrink-0 accent-[var(--accent)]" checked={value[name]}
              onChange={(e) => onChange({ ...value, [name]: e.target.checked })} />
          </label>
        ))}
      </div>
      <p className="text-xs text-subtle">{t.pacingHint}</p>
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
