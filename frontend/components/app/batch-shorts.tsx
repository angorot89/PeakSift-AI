"use client";

import { ChevronDown, Layers, Wand2 } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { DraftControls, DraftProgress } from "@/components/app/draft-options";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { selectClasses } from "@/components/ui/select-styles";
import { VideoFrame } from "@/components/ui/video-frame";
import { errorMessage } from "@/lib/api";
import { autoEditHref, listRecipes, type Recipe } from "@/lib/auto-edit";
import { listTemplates, type Template } from "@/lib/brand";
import type { ClipCandidate } from "@/lib/clip-detection";
import { getClip, type GeneratedClip } from "@/lib/clips";
import { formatDuration, formatTimestamp } from "@/lib/format";
import { activePreparation, BATCH_LIMIT, defaultOptions, eligibleMoments, selection, type Preparation } from "@/lib/preparation-rules";
import { preparations, prepare } from "@/lib/preparations";
import { usePolling } from "@/lib/use-polling";
import { videoContentUrl } from "@/lib/videos";

type Props = {
  projectId: string;
  videoId: string;
  runId: string;
  candidates: ClipCandidate[];
  onClipChange: (clip: GeneratedClip) => void;
};

export function BatchShorts({projectId, videoId, runId, candidates, onClipChange}: Props) {
  const m = useMessages();
  const t = m.autoEdit.drafts;
  const id = useId();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState(defaultOptions);
  const [style, setStyle] = useState("punchy");
  const [templates, setTemplates] = useState<Template[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [jobs, setJobs] = useState<Preparation[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const version = useRef(0);
  const visible = candidates.filter((item) => item.decision !== "dismissed");
  const byMoment = new Map(jobs.map((job) => [job.candidate_id,job]));
  const eligible = eligibleMoments(visible, jobs);
  const selected = selection(chosen, eligible);
  const running = jobs.some(activePreparation);
  const ready = visible.filter((c) => byMoment.get(c.id)?.stage === "ready").length;
  const recipe = recipes.find((r) => r.name === style);
  const template = templates.find((item) => item.id === style);

  const refresh = useCallback((initial: boolean, cancelled: () => boolean = () => false) => {
    const request = ++version.current;
    return preparations(projectId, videoId, {run_id: runId}).then((latest) => {
      if (cancelled() || version.current !== request) return;
      setJobs(latest);
      if (initial && latest.some(activePreparation)) setOpen(true);
      setSyncError(null);
      return latest;
    }).catch((err: unknown) => {
      if (!cancelled() && version.current === request) setSyncError(errorMessage(err));
    });
  }, [projectId, videoId, runId]);

  useEffect(() => {
    let cancelled = false;
    void refresh(true, () => cancelled);
    return () => { cancelled = true; };
  }, [refresh]);

  const loadStyles = useCallback(() =>
    Promise.all([listRecipes(), listTemplates().catch(() => [])])
      .then(([styles, saved]) => {
        setRecipes(styles);
        setTemplates(saved);
        setError(null);
      })
      .catch((err: unknown) => setError(errorMessage(err))), []);
  useEffect(() => {
    if (open && !recipes.length) void loadStyles();
  }, [open, recipes.length, loadStyles]);

  usePolling(running, async () => {
    const latest = await refresh(false);
    for (const job of latest ?? []) {
      const previous = byMoment.get(job.candidate_id);
      if (previous?.stage !== "clip" || job.stage === "clip") continue;
      // Keep the normal clip cards and library in sync with background rendering.
      const clip = await getClip(projectId,videoId,runId,job.candidate_id).catch(() => null);
      if (clip) onClipChange(clip);
    }
  }, runId);

  async function submit() {
    if (busy || !selected.length || (!template && !recipe)) return;
    setBusy(true);
    setError(null);
    try {
      const next = await prepare(projectId,videoId,{
        ...options, batch_id: crypto.randomUUID(), candidate_ids:selected,
        recipe: recipe?.name ?? null, template_id: template?.id ?? null,
      });
      version.current++;
      setJobs((old) => [...old.filter((item) => !selected.includes(item.candidate_id)), ...next]);
      setChosen([]);
    } catch (err) {
      setError(errorMessage(err));
      await refresh(false);
    } finally {
      setBusy(false);
    }
  }

  if (!visible.length) return null;
  return (
    <section className="min-w-0 overflow-hidden rounded-card border border-accent/30 bg-surface">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls={id}
        className="flex w-full items-center gap-3 bg-accent/[0.04] p-4 text-start transition-colors hover:bg-accent/[0.08]">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-block bg-accent/10 text-accent-soft">
          <Layers aria-hidden="true" className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold text-foreground">{t.batch}</span>
          <span className="block text-sm text-muted">{running ? t.running : t.intro}</span>
        </span>
        {ready ? <span className="text-xs font-medium text-accent-soft">{t.stage.ready} · {ready}</span> : null}
        <ChevronDown aria-hidden="true" className={`size-4 shrink-0 text-muted ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={id} hidden={!open}>
        {open ? (
          <div className="space-y-5 border-t border-border p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="tabular text-sm font-medium">{selected.length} / {BATCH_LIMIT}</span>
              <Button variant="secondary" size="sm" disabled={busy || !eligible.length}
                onClick={() => setChosen(selected.length ? [] : eligible.slice(0,BATCH_LIMIT).map((c) => c.id))}>
                {selected.length ? t.clear : t.select}
              </Button>
            </div>
            <ul className="space-y-2">
              {visible.map((item) => {
                const job = byMoment.get(item.id);
                const checked = selected.includes(item.id);
                const active = !!job && activePreparation(job);
                return (
                  <li key={item.id} className={`rounded-block border p-3 ${checked ? "border-accent/50 bg-accent/[0.05]" : "border-border"}`}>
                    <label className="flex cursor-pointer items-center gap-3">
                      <input type="checkbox" checked={checked} disabled={busy || active || (!checked && selected.length >= BATCH_LIMIT)}
                        className="size-4 shrink-0 accent-[var(--accent)]"
                        onChange={() => setChosen(checked ? selected.filter((i) => i !== item.id) : [...selected, item.id])} />
                      <VideoFrame src={videoContentUrl(videoId)} at={item.start + 0.1} until={item.end} hoverPlay className="w-20 shrink-0 sm:w-28" />
                      <span className="min-w-0">
                        <span className="line-clamp-2 text-sm font-medium text-foreground">{item.title}</span>
                        <span className="tabular text-xs text-subtle">{formatTimestamp(item.start)} · {formatDuration(item.duration)}</span>
                      </span>
                    </label>
                    {job ? (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
                        <DraftProgress job={job} />
                        {job.stage === "ready" && job.clip_id && job.plan_id ? (
                          <ButtonLink size="sm" href={`${autoEditHref(projectId,job.clip_id)}?plan=${job.plan_id}`}>{t.review}</ButtonLink>
                        ) : null}
                        {job.stage === "failed" ? <p className="text-xs text-muted">{t.retry}</p> : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {eligible.length ? (
              <>
                <label className="block space-y-2 text-sm font-medium">
                  <span className="block">{t.style}</span>
                  <select className={selectClasses} value={style} disabled={!recipes.length || busy} onChange={(e) => {
                    setStyle(e.target.value);
                    if (options.full_frame && templates.some((item) => item.id === e.target.value)) {
                      setOptions({ ...options, full_frame: false });
                    }
                  }}>
                    {recipes.map((r) => <option value={r.name} key={r.name}>{r.label}</option>)}
                    {templates.length ? (
                      <optgroup label={m.autoEdit.template}>
                        {templates.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                      </optgroup>
                    ) : null}
                  </select>
                  {recipe ? <span className="block text-xs font-normal text-muted">{recipe.description}</span> : null}
                </label>
                <DraftControls value={options} onChange={setOptions} onSetup={template ? undefined : setStyle} />
                <Button disabled={busy || !selected.length || (!recipe && !template)} onClick={() => void submit()}>
                  <Wand2 aria-hidden="true" />{busy ? m.autoEdit.starting : t.start} · {selected.length}
                </Button>
              </>
            ) : null}
            {error || syncError ? (
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted" role="alert">
                {error ?? syncError}
                <Button variant="secondary" size="sm" onClick={() => { void refresh(false); void loadStyles(); }}>{m.common.tryAgain}</Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
