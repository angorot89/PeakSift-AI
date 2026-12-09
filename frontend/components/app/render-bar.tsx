"use client";

import { AlertTriangle, CheckCircle2, Play, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { ProgressBar, Spinner } from "@/components/ui/progress";
import {
  announcement,
  barItems,
  barTitle,
  editorClip,
  POLL_ACTIVE_MS,
  POLL_IDLE_MS,
  RENDER_STARTED_EVENT,
  renderHref,
  renderLine,
  type RenderItem,
  type Renders,
} from "@/lib/render-bar";
import { getRenders } from "@/lib/workspace";

const MAX_ROWS = 3;

/**
 * The render bar: Shorts rendering now, on every page, with their real stage — and "Play it"
 * once one the bar saw rendering is ready. It asks every few seconds while something renders
 * and rarely otherwise (never while the tab is hidden); the editor tells it when a render starts.
 */
export function RenderBar() {
  const words = useMessages().project.renderBar;
  const pathname = usePathname();
  const here = editorClip(pathname);
  const [renders, setRenders] = useState<Renders | null>(null);
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set());
  const [message, setMessage] = useState<{ ready: boolean; title: string } | null>(null);

  useEffect(() => {
    let timer: number | undefined;
    let stopped = false;
    let known = new Set<string>();
    const ask = async () => {
      window.clearTimeout(timer);
      let next: Renders | null = null;
      if (!document.hidden) {
        try {
          next = await getRenders();
        } catch {
          next = null; // offline or signed out: try again later, show nothing new
        }
      }
      if (stopped) return;
      if (next) {
        const said = announcement(known, next);
        if (said) setMessage(said);
        known = new Set([...known, ...next.active.map((item) => item.edit_id)]);
        setSeen(known);
        setRenders(next);
      }
      timer = window.setTimeout(ask, next && next.active.length ? POLL_ACTIVE_MS : POLL_IDLE_MS);
    };
    const now = () => void ask();
    void ask();
    window.addEventListener(RENDER_STARTED_EVENT, now);
    document.addEventListener("visibilitychange", now);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.removeEventListener(RENDER_STARTED_EVENT, now);
      document.removeEventListener("visibilitychange", now);
    };
  }, []);

  const items = barItems(renders, seen, dismissed, here);
  const dismiss = (item: RenderItem) => setDismissed((current) => new Set([...current, item.edit_id]));

  return (
    <>
      <p className="sr-only" role="status">
        {message ? (message.ready ? words.announceReady(message.title) : words.announceFailed(message.title)) : ""}
      </p>
      {items.length ? (
        <section
          aria-label={words.label}
          className={`fixed end-4 z-40 w-[min(22rem,calc(100vw-2rem))] animate-fade-in rounded-card border border-border-strong bg-surface/95 p-3 shadow-card backdrop-blur sm:end-6 ${
            here ? "bottom-24 lg:bottom-6" : "bottom-4 sm:bottom-6"
          }`}
        >
          <h2 className="mb-2 px-1 text-small font-semibold text-foreground">{words.titles[barTitle(items).kind](barTitle(items).count)}</h2>
          <ul className="space-y-1.5">
            {items.slice(0, MAX_ROWS).map((item) => {
              const line = renderLine(item);
              return (
                <li key={item.edit_id} className="flex items-center gap-2.5 rounded-control bg-surface-2/70 px-2.5 py-2">
                  {line.tone === "working" ? (
                    <Spinner className="size-3.5" />
                  ) : line.tone === "done" ? (
                    <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-success" />
                  ) : (
                    <AlertTriangle aria-hidden="true" className="size-4 shrink-0 text-warning" />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-foreground">{item.clip_title}</p>
                    <p className="truncate text-caption text-muted">
                      {line.kind === "rendering" && line.percent !== null ? words.renderingPercent(line.percent) : words.lines[line.kind]} · {item.project_name}
                    </p>
                    {item.status === "rendering" && !item.stalled && item.progress_percent > 0 ? (
                      <div className="mt-1.5">
                        <ProgressBar value={item.progress_percent} label={words.renderingTitle(item.clip_title)} />
                      </div>
                    ) : null}
                  </div>
                  {line.tone === "done" ? (
                    <Link
                      href={renderHref(item)}
                      onClick={() => dismiss(item)}
                      className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-control bg-accent-fill px-2.5 text-small font-medium text-accent-ink transition-colors hover:bg-accent-fill-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent pointer-coarse:min-h-11"
                    >
                      <Play aria-hidden="true" className="size-3.5" />
                      {words.play}
                    </Link>
                  ) : line.tone === "problem" ? (
                    <Link
                      href={renderHref(item)}
                      className="inline-flex min-h-9 shrink-0 items-center rounded-control px-2 text-small font-medium text-accent-soft underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:min-h-11"
                    >
                      {words.open}
                    </Link>
                  ) : null}
                  {line.tone !== "working" ? (
                    <button
                      type="button"
                      onClick={() => dismiss(item)}
                      aria-label={words.dismiss(item.clip_title)}
                      className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-subtle transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:size-11"
                    >
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  ) : null}
                </li>
              );
            })}
          </ul>
          {items.length > MAX_ROWS ? (
            <Link href="/shorts" className="mt-2 block px-1 text-caption text-accent-soft underline-offset-2 hover:underline">
              {words.more(items.length - MAX_ROWS)}
            </Link>
          ) : null}
        </section>
      ) : null}
    </>
  );
}
