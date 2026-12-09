"use client";

import { Check, Undo2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { ControlGroup } from "@/components/app/editor/controls";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { inputClasses } from "@/components/ui/input-styles";
import { fold, type SpokenWord } from "@/lib/censor";
import { cleanText, MAX_TEXT_CHARS, setCorrection, textProblem, type CorrectionsState } from "@/lib/corrections";

/**
 * Fix words: pick a word the recognizer got wrong and type how it should read. Only the captions
 * change — the transcript and the word timing stay as recognized.
 */
export function CorrectionsPanel({
  state,
  onChange,
  words,
  trackId,
  wordsNote,
  onSeek,
}: {
  state: CorrectionsState;
  onChange: (next: CorrectionsState) => void;
  words: SpokenWord[] | null;
  trackId: string | null;
  wordsNote: React.ReactNode;
  onSeek: (clipTime: number) => void;
}) {
  const id = useId();
  const messages = useMessages();
  const t = messages.editor.corrections;
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [draft, setDraft] = useState("");
  const mine = useMemo(() => (state.trackId === trackId ? state.words : {}), [state, trackId]);
  const count = Object.keys(mine).length;
  const shown = useMemo(() => {
    const target = fold(query);
    return words && target ? words.filter((w) => fold(w.text).includes(target) || fold(mine[w.i] ?? "").includes(target)) : words;
  }, [words, query, mine]);
  const word = editing !== null ? words?.find((w) => w.i === editing) : undefined;
  const problem = editing !== null ? textProblem(draft) : null;
  const otherTrack = Object.keys(state.words).length > 0 && state.trackId !== trackId;

  function open(w: SpokenWord) {
    setEditing(w.i);
    setDraft(mine[w.i] ?? w.text);
    onSeek(w.start);
  }
  function save() {
    if (editing === null || !trackId || problem) return;
    const original = words?.find((w) => w.i === editing)?.text ?? "";
    const text = cleanText(draft);
    onChange(setCorrection(state, editing, text === original ? null : text, trackId));
    setEditing(null);
  }

  return (
    <ControlGroup legend={t.legend} hint={words ? t.count(count) : messages.editor.words.needsTiming}>
      <p className="text-caption text-pretty text-subtle">{t.intro}</p>
      {words && trackId ? (
        <div className="space-y-3">
          <input
            type="search"
            className={inputClasses}
            placeholder={messages.editor.words.find}
            aria-label={t.findLabel}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <div
            className="flex max-h-56 flex-wrap gap-1.5 overflow-y-auto rounded-control border border-border bg-surface-2 p-2"
            role="group"
            aria-label={t.clipWords}
            dir="auto"
          >
            {shown?.length ? (
              shown.map((w) => {
                const fixed = mine[w.i];
                return (
                  <button
                    key={w.i}
                    type="button"
                    aria-pressed={editing === w.i}
                    aria-label={fixed !== undefined ? t.fixedTo(w.text, fixed) : w.text}
                    onClick={() => open(w)}
                    className={`min-h-11 rounded-control px-2 text-small transition-colors pointer-fine:min-h-8 ${
                      editing === w.i
                        ? "bg-accent-fill text-accent-ink"
                        : fixed !== undefined
                          ? "bg-info/15 font-semibold text-sky-100 ring-1 ring-info/50"
                          : "text-muted hover:bg-surface-3 hover:text-foreground"
                    }`}
                  >
                    {fixed ?? w.text}
                  </button>
                );
              })
            ) : (
              <p className="px-1 py-2 text-small text-subtle">{messages.editor.words.noMatch(query.trim())}</p>
            )}
          </div>
          {word ? (
            <form
              className="space-y-2 rounded-control border border-border bg-surface-2 p-3"
              onSubmit={(event) => {
                event.preventDefault();
                save();
              }}
            >
              <label htmlFor={`${id}-text`} className="block text-small text-muted">
                {t.shouldRead(word.text)}
              </label>
              <input
                id={`${id}-text`}
                className={inputClasses}
                value={draft}
                maxLength={MAX_TEXT_CHARS * 2}
                dir="auto"
                autoFocus
                aria-invalid={problem ? true : undefined}
                aria-describedby={problem ? `${id}-problem` : undefined}
                onChange={(event) => setDraft(event.target.value)}
              />
              {problem ? (
                <p id={`${id}-problem`} className="text-caption text-danger">
                  {problem === "tooLong" ? t.problems.tooLong(MAX_TEXT_CHARS) : t.problems.empty}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" size="sm" disabled={!!problem}>
                  <Check aria-hidden="true" />
                  {t.fix}
                </Button>
                {mine[word.i] !== undefined ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      onChange(setCorrection(state, word.i, null, trackId));
                      setEditing(null);
                    }}
                  >
                    <Undo2 aria-hidden="true" />
                    {t.useOriginal}
                  </Button>
                ) : null}
                <Button type="button" variant="ghost" size="sm" onClick={() => setEditing(null)}>
                  {messages.common.cancel}
                </Button>
              </div>
            </form>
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
