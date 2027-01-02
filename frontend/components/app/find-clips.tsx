"use client";

import { Bookmark, Check, ChevronLeft, ChevronRight, Clock3, Search, Sparkles, Wand2, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { FoundMoment } from "@/components/app/found-moment";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { FormError } from "@/components/ui/form-error";
import { Spinner } from "@/components/ui/progress";
import { useToast } from "@/components/ui/toast";
import { FrameTag, VideoFrame } from "@/components/ui/video-frame";
import { errorMessage } from "@/lib/api";
import { generateClip } from "@/lib/clips";
import { createHref } from "@/lib/edits";
import { findClips, keepFoundClip, type FindClipsResponse, type FoundClip, type SearchPage } from "@/lib/find-clips";
import { FIND_CLIPS_QUERY_MAX, canSearch, emptySearch, resultPages } from "@/lib/find-clips-rules";
import { formatTimestamp, joinList } from "@/lib/format";
import { videoContentUrl } from "@/lib/videos";

type Props = {
  projectId: string;
  videoId: string;
  /** A found span became a saved moment: the moments below should reload. */
  onKept?: () => void;
  /** The workspace finder pairs the form with a preview and the video's own words. */
  shortcuts?: string[];
  children?: ReactNode;
};

const spanKey = (found: FoundClip) => `${found.start}-${found.end}`;

/**
 * Find Clips: describe a moment in plain language and PeakSift shows where it was said — real
 * lines of the creator's own transcript, never a guess. Keeping a result makes it a saved
 * moment, so it flows into clips, Auto Edit and the editor like any other.
 */
export function FindClips({ projectId, videoId, onKept, shortcuts, children }: Props) {
  const messages = useMessages();
  const m = messages.project;
  const words = m.findClips;
  const router = useRouter();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);
  const toast = useToast();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [paging, setPaging] = useState(false);
  const [response, setResponse] = useState<FindClipsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [related, setRelated] = useState(true);
  const [selected, setSelected] = useState(0);
  const [action, setAction] = useState<"keep" | "create" | null>(null);
  const [keptNow, setKeptNow] = useState<Set<string>>(new Set());

  const found = response?.results[selected];
  const kept = found && (found.candidate_id !== null || keptNow.has(spanKey(found)));
  const pages = response && resultPages(response);
  const busy = paging || searching || !!action;
  const showPreview = !!children && !response && !searching;
  const examples = shortcuts ?? words.examples;

  useEffect(() => () => request.current?.abort(), []);

  function editQuery(value: string) {
    setQuery(value);
    if (value.trim() === query.trim()) return;
    // An old search or page must not put a preview back after the creator clears it.
    request.current?.abort();
    setSearching(false);
    setPaging(false);
    setResponse(null);
    setError(null);
  }

  async function run(text: string, page?: SearchPage) {
    const asked = text.trim();
    if (!canSearch(asked) || busy) return;
    const controller = new AbortController();
    request.current = controller;
    setError(null);
    if (page) {
      setPaging(true);
    } else {
      setSearching(true);
      setResponse(null);
    }
    try {
      const next = await findClips(projectId, videoId, asked, related, page, controller.signal);
      if (controller.signal.aborted) return;
      setResponse(next);
      setSelected(0);
      if (!page) setKeptNow(new Set());
    } catch (err) {
      if (!controller.signal.aborted) setError(errorMessage(err));
    } finally {
      if (request.current === controller) {
        request.current = null;
        setSearching(false);
        setPaging(false);
      }
    }
  }

  function changePage(offset: number | null, chronological: boolean) {
    if (!response || offset === null) return;
    return run(response.query, { offset, chronological, terms: response.related });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(query);
  }

  async function applyMoment(intent: "keep" | "create") {
    if (!response || !found || busy) return;
    const key = spanKey(found);
    setAction(intent);
    setError(null);
    try {
      // Both endpoints are idempotent. Keep succeeds independently if the renderer is offline.
      const candidate = await keepFoundClip(projectId, videoId, response.query, found);
      setKeptNow((previous) => new Set(previous).add(key));
      if (!kept) onKept?.();
      if (intent === "keep") {
        toast(words.keptToast);
      } else {
        const clip = await generateClip(projectId, videoId, candidate.run_id, candidate.id);
        router.push(createHref(projectId, clip.id));
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAction(null);
    }
  }

  const empty = response && response.results.length === 0 ? emptySearch(response.terms, response.related) : null;

  return (
    <section
      id="find-clips"
      aria-labelledby="find-clips-heading"
      className={shortcuts ? "scroll-mt-24 border-t border-border pt-5" : "scroll-mt-24 rounded-card border border-accent/25 bg-linear-to-br from-accent/10 via-surface to-surface p-3 shadow-card sm:p-4"}
    >
      <div className={showPreview ? "grid min-w-0 items-center gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-8" : ""}>
        <div className="min-w-0">
          <h2 id="find-clips-heading" className={showPreview ? "mb-4 text-3xl font-extrabold tracking-tight sm:text-4xl" : "sr-only"}>{words.title}</h2>
          <p id="find-clips-description" className="sr-only">{words.description}</p>
          <form onSubmit={submit} role="search" className="@container flex items-center gap-2">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 rounded-control border border-border-strong bg-surface ps-3 pe-1 focus-within:border-accent/60 focus-within:ring-2 focus-within:ring-accent/40">
              <Sparkles aria-hidden="true" className="size-4 shrink-0 text-accent-soft" />
              <label htmlFor={inputId} className="sr-only">{words.label}</label>
              <input
                ref={input}
                id={inputId}
                readOnly={!!action}
                type="search"
                dir="auto"
                autoComplete="off"
                enterKeyHint="search"
                maxLength={FIND_CLIPS_QUERY_MAX}
                placeholder={words.placeholder}
                aria-describedby="find-clips-description"
                value={query}
                onChange={(event) => editQuery(event.target.value)}
                className="h-10 min-w-0 flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-subtle pointer-coarse:h-11 [&::-webkit-search-cancel-button]:hidden"
              />
              {query ? (
                <IconButton
                  size="sm"
                  disabled={!!action}
                  aria-label={messages.home.projects.clear}
                  onClick={() => { editQuery(""); input.current?.focus(); }}
                >
                  <X aria-hidden="true" />
                </IconButton>
              ) : null}
            </div>
            <Button type="submit" className="min-w-11 @max-[26rem]:px-3" disabled={!canSearch(query) || busy}>
              {searching ? <Spinner /> : <Search aria-hidden="true" />}
              <span className="@max-[26rem]:sr-only">{searching ? words.searching : words.title}</span>
            </Button>
          </form>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <label className="inline-flex min-h-8 shrink-0 cursor-pointer items-center gap-2 text-xs text-muted pointer-coarse:min-h-11">
              <input
                type="checkbox"
                checked={related}
                disabled={busy}
                onChange={(event) => {
                  setRelated(event.target.checked);
                  setResponse(null);
                  setError(null);
                }}
                className="size-4 accent-[var(--accent)]"
              />
              {words.includeRelated}
            </label>
            {!response && !searching && examples.length > 0 ? (
              <div className={shortcuts ? "mt-3 flex w-full flex-wrap items-center gap-2" : "hidden min-w-0 flex-1 items-center gap-1.5 overflow-x-auto p-1 [scrollbar-width:none] sm:order-first sm:flex"}>
                <span className={shortcuts ? "w-full text-sm font-semibold" : "me-1 shrink-0 text-xs text-subtle"}>
                  {shortcuts ? messages.home.finder.spoken : words.try}
                </span>
                {examples.map((example) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => {
                      setQuery(example);
                      void run(example);
                    }}
                    dir="auto"
                    className="min-h-8 max-w-full shrink-0 truncate rounded-full border border-border-strong bg-surface px-3 text-small text-muted transition-colors hover:border-accent/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:min-h-11"
                  >
                    {example}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        </div>
        {showPreview ? <div className="min-w-0 lg:order-first">{children}</div> : null}
      </div>

      {error ? (
        <div className="mt-3">
          <FormError>{error}</FormError>
        </div>
      ) : null}

      <div role="status">
        {empty ? (
          <div className="mt-4 rounded-block border border-dashed border-border-strong px-4 py-5 text-center">
            <p className="text-title">{empty.kind === "noTerms" ? words.noTermsTitle : words.noMatchTitle}</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-pretty text-muted">
              {empty.kind === "noTerms" ? words.noTermsText : words.noMatchText(joinList(empty.words.map(words.quoted)))}
            </p>
          </div>
        ) : null}

      </div>
      {response && found && pages ? (
        <div className="mt-3 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-small text-muted">
            <p className="min-w-0 break-words" role="status">
              {words.placesFound(response.total)}{" "}
              <bdi className="text-foreground">{words.quoted(response.query)}</bdi>
            </p>
            {response.total > 1 ? (
              <div className="flex flex-wrap items-center gap-1">
                <Button
                  variant="ghost" size="sm" disabled={busy} aria-pressed={response.chronological}
                  className="aria-pressed:bg-accent/15 aria-pressed:text-accent"
                  onClick={() => void changePage(0, !response.chronological)}
                >
                  {paging ? <Spinner /> : <Clock3 aria-hidden="true" />}
                  {words.timeOrder}
                </Button>
                {response.total > response.limit ? (
                  <>
                    <Button variant="ghost" size="sm" disabled={busy || pages.previous === null}
                      aria-label={words.previous} onClick={() => void changePage(pages.previous, response.chronological)}>
                      <ChevronLeft aria-hidden="true" className="rtl:rotate-180" />
                    </Button>
                    <span className="tabular" dir="ltr" aria-live="polite">{pages.first}–{pages.last} / {response.total}</span>
                    <Button variant="ghost" size="sm" disabled={busy || pages.next === null}
                      aria-label={words.next} onClick={() => void changePage(pages.next, response.chronological)}>
                      <ChevronRight aria-hidden="true" className="rtl:rotate-180" />
                    </Button>
                  </>
                ) : null}
              </div>
            ) : null}
          </div>
          {response.results.length > 1 ? (
            <div key={`${response.offset}-${response.chronological}`} className="flex gap-2 overflow-x-auto pb-1">
              {response.results.map((result, index) => (
                <button
                  key={spanKey(result)}
                  type="button"
                  disabled={busy}
                  aria-pressed={index === selected}
                  aria-label={m.moments.previewRange(response.query, formatTimestamp(result.start), formatTimestamp(result.end))}
                  onClick={() => {
                    setError(null);
                    setSelected(index);
                  }}
                  className="w-28 shrink-0 rounded-control border-2 border-transparent p-0.5 hover:border-border-strong focus-visible:outline-2 focus-visible:outline-accent aria-pressed:border-accent"
                >
                  <VideoFrame src={videoContentUrl(videoId)} at={result.start} className="rounded-md">
                    <FrameTag className="start-1 bottom-1">{formatTimestamp(result.start)}</FrameTag>
                  </VideoFrame>
                </button>
              ))}
            </div>
          ) : null}
          <FoundMoment key={spanKey(found)} found={found} videoId={videoId} />
          <div className="flex flex-wrap items-center justify-end gap-2">
            {kept ? (
              <span className="inline-flex items-center gap-1.5 px-2 text-small text-emerald-200">
                <Check aria-hidden="true" className="size-4" />
                {words.inMoments}
              </span>
            ) : (
              <Button variant="secondary" disabled={busy} onClick={() => void applyMoment("keep")}>
                {action === "keep" ? <Spinner /> : <Bookmark aria-hidden="true" />}
                {words.keep}
              </Button>
            )}
            <Button disabled={busy} onClick={() => void applyMoment("create")}>
              {action === "create" ? <Spinner /> : <Wand2 aria-hidden="true" />}
              {action === "create" ? m.clipRender.starting : m.clipRender.createShort}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
