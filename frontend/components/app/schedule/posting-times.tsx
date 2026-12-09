"use client";

import { Copy, Plus, X } from "lucide-react";
import { useId, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { inputClasses } from "@/components/ui/input-styles";
import { errorMessage } from "@/lib/api";
import { currentFormatLocale } from "@/lib/format";
import { savePostingSlots, type PostingSlots } from "@/lib/publishing";
import {
  MAX_SLOTS_PER_DAY,
  WEEKDAYS,
  addSlot,
  copyDayToAll,
  isSlotTime,
  removeSlot,
  slotTimeLabel,
  slotsSummary,
  type Slot,
  weekdayName,
} from "@/lib/schedule-rules";

/** "Monday", "Lundi": Intl's name, with a capital for a row label. */
const dayLabel = (weekday: number, locale: string) => {
  const name = weekdayName(weekday, locale);
  return name.charAt(0).toLocaleUpperCase(locale) + name.slice(1);
};

/** The creator's own time zone, as their browser knows it. */
const browserZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

/**
 * Posting times: the weekly slots the creator likes to post at. A preference — PeakSift only
 * offers the next free slot when they schedule a Short; nothing is ever scheduled from it by
 * itself, and posts already scheduled keep their times.
 */
export function PostingTimes({
  current,
  onSaved,
  onClose,
}: {
  current: PostingSlots;
  onSaved: (saved: PostingSlots) => void;
  onClose: () => void;
}) {
  const m = useMessages();
  const words = m.schedule;
  const w = words.times;
  const locale = currentFormatLocale();
  const id = useId();
  const [slots, setSlots] = useState<Slot[]>(current.slots);
  const [drafts, setDrafts] = useState<Record<number, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const zone = browserZone();
  const movedZone = current.timezone !== null && current.timezone !== zone;

  async function save() {
    setBusy(true);
    setError(null);
    try {
      onSaved(await savePostingSlots(zone, slots));
      onClose();
    } catch (failure) {
      setError(errorMessage(failure));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-small text-muted">
        {w.zone}
        <span className="text-foreground">({zone})</span>.{" "}
        {movedZone && current.timezone ? w.movedZone(current.timezone, zone) : ""}
        {w.offers}
      </p>

      <ul className="space-y-2">
        {WEEKDAYS.map((weekday) => {
          const label = dayLabel(weekday, locale);
          const name = weekdayName(weekday, locale);
          const day = slots.filter((slot) => slot.weekday === weekday);
          const draft = drafts[weekday] ?? "19:00";
          const full = day.length >= MAX_SLOTS_PER_DAY;
          return (
            <li key={weekday} className="rounded-block border border-border bg-surface-2/60 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                <span className="w-24 shrink-0 text-sm font-medium text-foreground">{label}</span>
                <ul className="flex min-w-0 flex-1 flex-wrap gap-1.5" aria-label={w.dayTimes(name)}>
                  {day.length === 0 ? <li className="text-small text-subtle">{w.noPosts}</li> : null}
                  {day.map((slot) => (
                    <li key={slot.time}>
                      <span className="inline-flex min-h-8 items-center gap-1 rounded-full border border-accent/35 bg-accent/10 pe-1 ps-2.5 text-small font-medium text-accent-soft">
                        {slotTimeLabel(slot.time, locale)}
                        <button
                          type="button"
                          aria-label={w.remove(name, slotTimeLabel(slot.time, locale))}
                          onClick={() => setSlots((previous) => removeSlot(previous, slot))}
                          className="flex size-6 items-center justify-center rounded-full hover:bg-accent/20 focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:size-9"
                        >
                          <X aria-hidden="true" className="size-3.5" />
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="flex items-center gap-1.5">
                  <label htmlFor={`${id}-${weekday}`} className="sr-only">
                    {w.newTime(name)}
                  </label>
                  <input
                    id={`${id}-${weekday}`}
                    type="time"
                    value={draft}
                    disabled={full}
                    onChange={(event) => setDrafts((previous) => ({ ...previous, [weekday]: event.target.value }))}
                    className={`${inputClasses} w-32`}
                  />
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={full || !isSlotTime(draft)}
                    onClick={() => setSlots((previous) => addSlot(previous, { weekday, time: draft }))}
                  >
                    <Plus aria-hidden="true" />
                    {w.add}
                  </Button>
                </div>
              </div>
              {day.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setSlots((previous) => copyDayToAll(previous, weekday))}
                  className="mt-1.5 inline-flex min-h-8 items-center gap-1.5 rounded text-caption text-muted underline-offset-2 hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:min-h-11"
                >
                  <Copy aria-hidden="true" className="size-3.5" />
                  {w.copyDay(name)}
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>

      <FormError>{error}</FormError>
      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-small text-muted" aria-live="polite">
          {slotsSummary(slots, words)}
        </p>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            {m.common.cancel}
          </Button>
          <Button onClick={save} disabled={busy}>
            {busy ? m.common.saving : w.save}
          </Button>
        </div>
      </div>
    </div>
  );
}
