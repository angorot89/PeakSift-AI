"use client";

import { useId, useMemo, useState } from "react";
import { ControlGroup } from "@/components/app/editor/controls";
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
  const [query, setQuery] = useState("");
  const big = useMemo(() => new Set(bigWordsOf(state, trackId)), [state, trackId]);
  const shown = useMemo(() => {
    const target = fold(query);
    return words && target ? words.filter((w) => fold(w.text).includes(target)) : words;
  }, [words, query]);
  const full = big.size >= MAX_BIG_WORDS;

  return (
    <ControlGroup legend="Size and words" hint={big.size ? `${big.size} big ${big.size === 1 ? "word" : "words"}` : undefined}>
      <SegmentedControl
        label="Caption size"
        size="sm"
        options={CAPTION_SIZES}
        value={state.size}
        onChange={(size) => onChange({ ...state, size })}
      />
      <div className="flex min-h-11 items-center justify-between gap-3">
        <span id={`${id}-punctuation`} className="text-small text-muted">
          Hide punctuation
        </span>
        <Switch
          checked={state.hidePunctuation}
          onChange={(hidePunctuation) => onChange({ ...state, hidePunctuation })}
          labelledBy={`${id}-punctuation`}
        />
      </div>
      <div className="space-y-2">
        <p id={`${id}-big`} className="text-small text-muted">
          Big words
        </p>
        <p className="text-caption text-pretty text-subtle">Tap the words that matter most to show them larger.</p>
        {!wordSynced ? (
          <p className="text-small text-muted">Big words need word-synced captions (Advanced → Timing).</p>
        ) : words && trackId ? (
          <>
            <input
              type="search"
              className={inputClasses}
              placeholder="Find a word"
              aria-label="Find a word to show bigger"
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
                <p className="px-1 py-2 text-small text-subtle">No word matches “{query.trim()}”.</p>
              )}
            </div>
            {full ? <p className="text-caption text-subtle">A Short can have up to {MAX_BIG_WORDS} big words.</p> : null}
          </>
        ) : (
          <div className="text-small text-muted">{wordsNote}</div>
        )}
      </div>
    </ControlGroup>
  );
}
