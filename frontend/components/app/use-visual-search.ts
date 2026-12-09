"use client";

import { useEffect, useState } from "react";
import { errorMessage } from "@/lib/api";
import type { Messages } from "@/lib/i18n/messages";
import {
  SEARCH_DEBOUNCE_MS,
  sceneClock,
  searchStateKind,
  searchVisuals,
  type SearchNote,
  type VisualAsset,
  type VisualFilter,
  type VisualKind,
  type VisualSearchResults,
  type VisualSearchStatus,
} from "@/lib/visuals";

type Words = Messages["assets"];

/** The filter choices, in the interface language. */
export function visualFilters(words: Words): { value: VisualFilter; label: string }[] {
  return [
    { value: "all", label: words.filters.all },
    { value: "image", label: words.filters.images },
    { value: "video", label: words.filters.videos },
  ];
}

/** A quiet note under a search box, worded (null: nothing to say). */
export function searchNoteText(words: Words, note: SearchNote | null): string | null {
  if (!note) return null;
  return note.kind === "preparing" ? words.search.note.preparing(note.count) : words.search.note.metadataOnly;
}

/** An asset's visual-search state, worded (null: nothing to show). */
export function searchStateText(words: Words, status: Pick<VisualSearchStatus, "state" | "frames_done" | "frames_total"> | null | undefined): string | null {
  const state = searchStateKind(status);
  if (!state) return null;
  if (state.kind === "preparing")
    return state.total ? words.search.state.preparingFrames(state.done ?? 0, state.total) : words.search.state.preparing;
  return words.search.state[state.kind];
}

/** "Best at 0:08" for a video's matched scene (null when unknown). */
export function bestSceneText(words: Words, seconds: number | null | undefined): string | null {
  const clock = sceneClock(seconds);
  return clock ? words.search.bestAt(clock) : null;
}

/** Debounced server search; answers to an older query never replace a newer one's. */
export function useVisualSearch(projectId: string, text: string, kind: VisualKind | null, version: number) {
  const key = text ? `${kind ?? "all"}|${version}|${text}` : "";
  const [state, setState] = useState<{
    key: string;
    results: VisualSearchResults<VisualAsset> | null;
    error: string | null;
  }>({ key: "", results: null, error: null });
  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const results = await searchVisuals(projectId, text, { kind });
        if (!cancelled) setState({ key, results, error: null });
      } catch (failure) {
        if (!cancelled) setState({ key, results: null, error: errorMessage(failure) });
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [projectId, key, text, kind]);
  const current = state.key === key;
  return {
    searching: Boolean(key) && !current,
    // The last answer stays on screen while a newer query is on its way (no flicker).
    results: key ? state.results : null,
    error: current ? state.error : null,
  };
}
