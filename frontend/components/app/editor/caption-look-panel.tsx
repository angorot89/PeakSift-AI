"use client";

import { useId, useMemo, useState } from "react";
import { ControlGroup } from "@/components/app/editor/controls";
import { useMessages } from "@/components/i18n/i18n-provider";
import { inputClasses } from "@/components/ui/input-styles";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { bigWordsOf, CAPTION_SIZES, MAX_BIG_WORDS, toggleBigWord, type LookState } from "@/lib/caption-look";
import { fold, type SpokenWord } from "@/lib/censor";

/**
 * Captions → Size and words: the caption size, hiding punctuation, and big words — words the
 * creator taps to show larger. Big words are words of the word timing, so they need word-synced
 * captions; nothing is picked automatically.
 */
export function CaptionLookPanel({
  state,
  onChange,
  words,
  trackId,
  wordSynced,
  wordsNote,
  onSeek,
}: {
  state: LookState;
  onChange: (next: LookState) => void;
  /** The word timing's words (null until there is one). */
  words: SpokenWord[] | null;
  trackId: string | null;
  /** Whether the captions are word synced (big words need it). */
  wordSynced: boolean;
  wordsNote: React.ReactNode;
  onSeek: (clipTime: number) => void;
}) {
  const id = useId();
  const messages = useMessages().editor;
  const look = messages.look;
  const [query, setQuery] = useState("");
  const big = useMemo(() => new Set(bigWordsOf(state, trackId)), [state, trackId]);
  const shown = useMemo(() => {
    const target = fold(query);
    return words && target ? words.filter((w) => fold(w.text).includes(target)) : words;
  }, [words, query]);
  const full = big.size >= MAX_BIG_WORDS;

  return (
    <ControlGroup legend={look.legend} hint={big.size ? look.bigCount(big.size) : undefined}>
      <SegmentedControl
        label={look.size}
        size="sm"
        options={CAPTION_SIZES.map((value) => ({ value, label: look.sizes[value] }))}
        value={state.size}
        onChange={(size) => onChange({ ...state, size })}
      />
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span id={`${id}-punctuation`} className="text-small text-muted">
          {look.hidePunctuation}
        </span>
        <Switch
          checked={state.hidePunctuation}
          onChange={(hidePunctuation) => onChange({ ...state, hidePunctuation })}
          labelledBy={`${id}-punctuation`}
        />
      </div>
      <div className="space-y-2">
        <p id={`${id}-big`} className="text-small text-muted">
          {look.bigWords}
        </p>
        <p className="text-caption text-pretty text-subtle">{look.tapHint}</p>
        {!wordSynced ? (
          <p className="text-small text-muted">{look.needsSync}</p>
        ) : words && trackId ? (
          <>
            <input
              type="search"
              className={inputClasses}
              placeholder={messages.words.find}
              aria-label={look.findLabel}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            <div
              className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto rounded-control border border-border bg-surface-2 p-2"
              role="group"
              aria-labelledby={`${id}-big`}
              dir="auto"
            >
              {shown?.length ? (
                shown.map((w) => {
                  const on = big.has(w.i);
                  return (
                    <button
                      key={w.i}
                      type="button"
                      aria-pressed={on}
                      disabled={!on && full}
                      onClick={() => {
                        onChange(toggleBigWord(state, w.i, trackId));
                        if (!on) onSeek(w.start);
                      }}
                      className={`min-h-11 rounded-control px-2 text-small transition-colors disabled:opacity-50 pointer-fine:min-h-8 ${
                        on ? "bg-accent-fill font-semibold text-accent-ink" : "text-muted hover:bg-surface-3 hover:text-foreground"
                      }`}
                    >
                      {w.text}
                    </button>
                  );
                })
              ) : (
                <p className="px-1 py-2 text-small text-subtle">{messages.words.noMatch(query.trim())}</p>
              )}
            </div>
            {full ? <p className="text-caption text-subtle">{look.max(MAX_BIG_WORDS)}</p> : null}
          </>
        ) : (
          <div className="text-small text-muted">{wordsNote}</div>
        )}
      </div>
    </ControlGroup>
  );
}
