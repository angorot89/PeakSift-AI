"use client";

import { Undo2 } from "lucide-react";
import { useMemo, useState } from "react";
import { ControlGroup } from "@/components/app/editor/controls";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/input-styles";
import { SegmentedControl } from "@/components/ui/segmented-control";
import {
  fold,
  maskWord,
  MAX_CENSORED_WORDS,
  NO_CENSOR,
  sameWords,
  toggleWord,
  type CensorSound,
  type CensorState,
  type SpokenWord,
} from "@/lib/censor";

const SOUNDS: CensorSound[] = ["bleep", "silence"];

/**
 * Censor: pick words from the clip's real word timing; the Short bleeps (or silences) them and
 * the captions show them masked. Words are toggled where they are spoken; "every time" censors
 * each occurrence of the same word.
 */
export function CensorPanel({
  state,
  onChange,
  words,
  trackId,
  wordsNote,
  isRemoved,
  onSeek,
}: {
  state: CensorState;
  onChange: (next: CensorState) => void;
  /** The clip's words with their timing; null while not available (`wordsNote` says why). */
  words: SpokenWord[] | null;
  trackId: string | null;
  wordsNote: React.ReactNode;
  /** Whether Tighten leaves this moment (clip time) out. */
  isRemoved: (t: number) => boolean;
  onSeek: (clipTime: number) => void;
}) {
  const messages = useMessages().editor;
  const t = messages.censor;
  const [query, setQuery] = useState("");
  const mine = useMemo(() => (state.trackId === trackId ? state.words : []), [state.trackId, state.words, trackId]);
  const chosen = useMemo(() => new Set(mine), [mine]);
  const shown = useMemo(() => {
    const target = fold(query);
    return words && target ? words.filter((w) => fold(w.text).includes(target)) : words;
  }, [words, query]);
  const otherTrack = state.words.length > 0 && state.trackId !== trackId;

  function everyTime() {
    if (!words || !trackId) return;
    const all = sameWords(words, query);
    const next = [...new Set([...mine, ...all])].sort((a, b) => a - b).slice(0, MAX_CENSORED_WORDS);
    onChange({ ...state, trackId, words: next });
  }

  return (
    <ControlGroup legend={t.legend} hint={words ? t.count(mine.length) : messages.words.needsTiming}>
      <p className="text-caption text-pretty text-subtle">{t.intro(maskWord(t.sampleWord))}</p>
      {words && trackId ? (
        <div className="space-y-3">
          <SegmentedControl
            label={t.sound}
            size="sm"
            options={SOUNDS.map((value) => ({ value, label: t.sounds[value] }))}
            value={state.sound}
            onChange={(sound) => onChange({ ...state, sound })}
          />
          <input
            type="search"
            className={inputClasses}
            placeholder={messages.words.find}
            aria-label={t.findLabel}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          {query && fold(query) && shown?.length ? (
            <Button variant="secondary" size="sm" onClick={everyTime}>
              {t.everyTime(query.trim(), sameWords(words, query).length)}
            </Button>
          ) : null}
          <div
            className="flex max-h-64 flex-wrap gap-1.5 overflow-y-auto rounded-control border border-border bg-surface-2 p-2"
            role="group"
            aria-label={t.clipWords}
            dir="auto"
          >
            {shown?.length ? (
              shown.map((word) => {
                const on = chosen.has(word.i);
                const cut = isRemoved((word.start + word.end) / 2);
                return (
                  <button
                    key={word.i}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${on ? `${maskWord(word.text)}, ` : ""}${word.text}${cut ? t.cutByTighten : ""}`}
                    onClick={() => {
                      onChange(toggleWord(state, word.i, trackId));
                      onSeek(word.start);
                    }}
                    className={`min-h-11 rounded-control px-2 text-small transition-colors pointer-fine:min-h-8 ${
                      on
                        ? "bg-danger/15 font-semibold text-danger ring-1 ring-danger/50"
                        : "text-muted hover:bg-surface-3 hover:text-foreground"
                    } ${cut ? "line-through opacity-50" : ""}`}
                  >
                    {on ? maskWord(word.text) : word.text}
                  </button>
                );
              })
            ) : (
              <p className="px-1 py-2 text-small text-subtle">{messages.words.noMatch(query.trim())}</p>
            )}
          </div>
          {mine.length ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-small text-muted" aria-live="polite">
                {state.sound === "bleep" ? t.bleeped(mine.length) : t.silenced(mine.length)}
              </p>
              <Button variant="ghost" size="sm" onClick={() => onChange({ ...NO_CENSOR, sound: state.sound })}>
                <Undo2 aria-hidden="true" />
                {t.uncensorAll}
              </Button>
            </div>
          ) : null}
          {otherTrack ? (
            <p className="text-caption text-subtle">{t.otherTrack}</p>
          ) : null}
        </div>
      ) : (
        <div className="text-small text-muted">{wordsNote}</div>
      )}
    </ControlGroup>
  );
}
