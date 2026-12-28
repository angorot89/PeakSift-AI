"use client";

import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Captions,
  Check,
  Clapperboard,
  Crop,
  Feather,
  ImageIcon,
  Info,
  Languages,
  Music,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Shuffle,
  Sparkles,
  Type,
  Wand2,
  Zap,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useState } from "react";
import { SourceClip } from "@/components/app/create/source-clip";
import { CreateHeader } from "@/components/app/create/create-steps";
import { InlineCheck, OptionCard } from "@/components/app/editor/controls";
import { DraftControls, DraftProgress } from "@/components/app/draft-options";
import { activePreparation, defaultOptions, timelineChanges, type Preparation } from "@/lib/preparation-rules";
import { prepare, preparations } from "@/lib/preparations";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState, ErrorState } from "@/components/app/states";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { InlineAlert } from "@/components/ui/inline-alert";
import { Spinner } from "@/components/ui/progress";
import { listTemplates, type Template } from "@/lib/brand";
import { summary } from "@/lib/template-rules";
import { selectClasses } from "@/components/ui/select-styles";
import { Skeleton } from "@/components/ui/skeleton";
import { StatusPill, type StatusTone } from "@/components/ui/status-pill";
import { ApiError, errorMessage } from "@/lib/api";
import { listAudio, type AudioAsset } from "@/lib/audio";
import {
  PLAN_STAGES,
  applyPlan,
  autoEditHref,
  basedOn,
  createPlan,
  formatSpan,
  getPerformanceContext,
  getPlan,
  isPlanActive,
  listPlans,
  listRecipes,
  missingInputs,
  planSections,
  planEditorLink,
  planSteps,
  plannerNote,
  regeneratePlan,
  retryPlan,
  type AutoEditPlan,
  type BasedOnFact,
  type PerformanceContext,
  type Recipe,
  type RecipeName,
  type SectionKey,
} from "@/lib/auto-edit";
import type { GeneratedClip } from "@/lib/clips";
import { createHref, editorHref } from "@/lib/edits";
import { currentFormatLocale } from "@/lib/format";
import type { Messages } from "@/lib/i18n/messages";
import { loadProjectClip } from "@/lib/project-clip";
import { isProjectId, type Project } from "@/lib/projects";
import { mergeJobs, newer } from "@/lib/status-sync";
import { useApi } from "@/lib/use-api";
import { usePolling } from "@/lib/use-polling";

const RECIPE_ICONS: Record<RecipeName, typeof Zap> = {
  clean: Sparkles,
  punchy: Zap,
  story: BookOpen,
  minimal: Feather,
};

const STATUS_TONES: Record<AutoEditPlan["status"], StatusTone> = {
  queued: "processing",
  analyzing: "processing",
  planning: "processing",
  validating: "processing",
  ready: "success",
  applied: "accent",
  failed: "danger",
};
type Words = Messages["autoEdit"];

function factText(words: Words, fact: BasedOnFact): string {
  return "count" in fact ? words.facts[fact.kind](fact.count) : words.facts[fact.kind];
}

/** A miniature of each recipe's caption look, so the cards read at a glance. */
function RecipeMotif({ recipe }: { recipe: RecipeName }) {
  const words = useMessages().autoEdit.motif;
  const caption = {
    clean: <span className="rounded-[3px] bg-black/70 px-1 py-px text-[9px] font-semibold text-white">{words.clean}</span>,
    punchy: (
      <span className="text-[10px] leading-none font-black tracking-tight text-white uppercase [text-shadow:0_1px_0_#000]">
        {words.punchy} <span className="text-amber-300">{words.punchyWord}</span>
      </span>
    ),
    story: <span className="text-[9px] font-medium text-white/90 italic">{words.story}</span>,
    minimal: <span className="text-[8px] text-white/80">{words.minimal}</span>,
  }[recipe];
  return (
    <span
      aria-hidden="true"
      className="relative flex aspect-[9/16] w-14 shrink-0 flex-col items-center justify-end overflow-hidden rounded-control border border-white/10 bg-[linear-gradient(170deg,#3a3f4b,#16181d_70%)] pb-3"
    >
      <span className="absolute top-[24%] left-1/2 size-4 -translate-x-1/2 rounded-full bg-white/20" />
      <span className="absolute top-[40%] left-1/2 h-5 w-8 -translate-x-1/2 rounded-t-full bg-white/10" />
      {recipe === "punchy" ? (
        <span className="absolute top-2 inset-x-1.5 rounded-[3px] bg-accent/90 px-0.5 text-center text-[7px] font-bold text-background">
          {words.hook}
        </span>
      ) : null}
      {recipe === "story" || recipe === "punchy" ? (
        <span className="absolute top-[22%] end-1 h-4 w-3 rounded-sm border border-white/30 bg-sky-300/30" />
      ) : null}
      <span className="relative px-1 text-center leading-tight">{caption}</span>
    </span>
  );
}

function RecipePicker({
  recipes,
  value,
  onChange,
  name,
}: {
  recipes: Recipe[];
  value: RecipeName;
  onChange: (recipe: RecipeName) => void;
  name: string;
}) {
  const words = useMessages().autoEdit;
  return (
    <fieldset className="space-y-3">
      <legend className="text-section">{words.chooseStyle}</legend>
      <p className="-mt-1 text-sm text-muted">{words.styleHint}</p>
      <div className="grid gap-3 @[34rem]/choices:grid-cols-2">
        {recipes.map((recipe) => {
          const Icon = RECIPE_ICONS[recipe.name];
          const checked = value === recipe.name;
          return (
            <OptionCard
              key={recipe.name}
              name={name}
              value={recipe.name}
              label={`${recipe.label}: ${recipe.description}`}
              checked={checked}
              onChange={() => onChange(recipe.name)}
              badge={false}
            >
              <span className="flex items-start gap-4 p-4">
                <RecipeMotif recipe={recipe.name} />
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-title text-foreground">
                    <Icon aria-hidden="true" className={`size-4 ${checked ? "text-accent" : "text-muted"}`} />
                    {recipe.label}
                    <InlineCheck on={checked} />
                  </span>
                  <span className="mt-1 block text-small leading-snug text-pretty text-muted">{recipe.description}</span>
                  <span className="mt-2.5 flex flex-wrap gap-1.5">
                    {words.traits[recipe.name].map((trait) => (
                      <span key={trait} className="rounded-full bg-surface-3 px-2 py-0.5 text-caption text-muted">
                        {trait}
                      </span>
                    ))}
                  </span>
                </span>
              </span>
            </OptionCard>
          );
        })}
      </div>
    </fieldset>
  );
}

function PlanningState({ plan }: { plan: AutoEditPlan }) {
  const words = useMessages().autoEdit;
  const steps = planSteps(plan.status);
  const current = steps.find((s) => s.state === "current");
  return (
    <div className="space-y-5">
      <p className="sr-only" role="status" aria-live="polite">
        {current ? `${words.steps[current.step]}…` : ""}
      </p>
      <ol className="space-y-3" aria-label={words.progress}>
        {steps.map((step) => (
          <li key={step.step} className="flex items-center gap-3 text-sm">
            <span aria-hidden="true" className="flex size-6 shrink-0 items-center justify-center">
              {step.state === "done" ? (
                <span className="flex size-5 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
                  <Check className="size-3" strokeWidth={3} />
                </span>
              ) : step.state === "current" ? (
                <Spinner />
              ) : (
                <span className="size-2 rounded-full bg-foreground/15" />
              )}
            </span>
            <span className={step.state === "todo" ? "text-subtle" : "text-foreground"}>
              {words.steps[step.step]}
              <span className="sr-only">
                {step.state === "done" ? words.stepDone : step.state === "current" ? words.stepInProgress : ""}
              </span>
            </span>
          </li>
        ))}
      </ol>
      <p className="text-small text-pretty text-subtle">{words.planningText(plan.recipe_label)}</p>
    </div>
  );
}

const SECTION_ICONS: Record<SectionKey, LucideIcon> = {
  layout: Crop,
  captions: Captions,
  hook: Type,
  visuals: ImageIcon,
  audio: Music,
};

function PlanReview({ plan, editorLink }: { plan: AutoEditPlan; editorLink: string }) {
  const words = useMessages().autoEdit;
  const sections = planSections(plan);
  const changes = timelineChanges(plan.configuration);
  const facts = basedOn(plan.confidence).map((fact) => factText(words, fact));
  const missing = missingInputs(plan.confidence).filter((input) =>
    !plan.explanations?.full_frame || input === "wordTiming"
  );
  const notes = plan.explanations?.notes ?? [];
  const noteKind = plannerNote(plan.confidence);
  const note = noteKind ? words.planner[noteKind] : null;
  const template = plan.explanations?.template;
  const market = plan.explanations?.market;
  return (
    <div className="space-y-5">
      {plan.explanations?.pauses_unchanged ? (
        <p className="text-sm text-muted">{words.drafts.noPauses}</p>
      ) : null}
      {changes.cuts || changes.zoom ? (
        <div className="flex flex-wrap gap-2 text-xs font-medium text-accent-soft">
          {changes.cuts ? <span className="rounded-control bg-accent/10 px-3 py-2">{words.drafts.cuts} · {changes.cuts}</span> : null}
          {changes.zoom ? <span className="rounded-control bg-accent/10 px-3 py-2">{words.drafts.zoomed}</span> : null}
        </div>
      ) : null}
      {market && market.code !== "global" ? (
        <p className="flex items-start gap-2 text-sm text-muted">
          <Languages aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-soft" />
          <span>
            {words.madeFor(market.name)}
          </span>
        </p>
      ) : null}
      {template ? (
        <p className="flex items-start gap-2 rounded-block border border-accent/30 bg-accent/[0.05] px-3.5 py-2.5 text-sm text-foreground">
          <Palette aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-soft" />
          <span>{template.summary}</span>
        </p>
      ) : null}
      {note ? (
        <p className="flex items-start gap-2 text-sm text-muted">
          <Wand2 aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent" />
          <span>
            {note}
            {facts.length ? <span className="block text-xs text-subtle">{words.basedOn(facts.join(", "))}</span> : null}
          </span>
        </p>
      ) : null}
      <ul className="space-y-2.5" aria-label={words.plannedChoices}>
        {sections.map(({ key, section }) => {
          const Icon = SECTION_ICONS[key];
          const title = words.sections[key];
          return (
          <li key={key} className="flex gap-3.5 rounded-block border border-border bg-surface-2 px-4 py-3.5">
            <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-control bg-surface-3 text-accent-soft">
              <Icon className="size-[18px]" />
            </span>
            <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="text-small font-medium text-subtle">{title}</h3>
                <p className="mt-0.5 text-sm font-medium break-words text-foreground">{section.choice}</p>
              </div>
              <Link
                href={planEditorLink(editorLink, plan, key)}
                className="-my-1 inline-flex min-h-9 shrink-0 items-center gap-1 rounded-md px-2 text-small text-muted transition-colors hover:bg-surface-3 hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent pointer-coarse:min-h-11"
              >
                <Pencil aria-hidden="true" className="size-3.5" />
                {words.edit}<span className="sr-only"> {title.toLocaleLowerCase()}</span>
              </Link>
            </div>
            <p className="mt-0.5 text-small text-pretty text-muted">{section.reason}</p>
            {section.items?.length ? (
              <ul className="mt-2.5 space-y-1.5">
                {section.items.map((item) => (
                  <li key={`${item.start}-${item.asset_name}`} className="flex flex-wrap items-baseline gap-x-2 text-xs">
                    <span className="tabular text-subtle">{formatSpan(item.start, item.end)}</span>
                    <span className="text-foreground">{item.mode === "pip" ? words.modes.pip : words.modes.cutaway}</span>
                    <span className="min-w-0 break-all text-muted">{item.asset_name}</span>
                    <span className="text-subtle">{words.forQuery(item.query)}</span>
                  </li>
                ))}
              </ul>
            ) : null}
            </div>
          </li>
          );
        })}
      </ul>
      {plan.performance_hints?.length ? (
        <section aria-labelledby={`patterns-${plan.id}`} className="rounded-block border border-border px-4 py-3.5">
          <h3 id={`patterns-${plan.id}`} className="flex items-center gap-2 text-sm font-medium text-foreground">
            <BarChart3 aria-hidden="true" className="size-4 text-muted" />
            {words.patternsTitle}
          </h3>
          <ul className="mt-2 space-y-1 text-small text-pretty text-muted">
            {plan.performance_hints.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-subtle">{words.patternsNote}</p>
        </section>
      ) : null}
      {notes.length ? (
        <section aria-labelledby={`notes-${plan.id}`} className="rounded-block border border-border px-4 py-3.5">
          <h3 id={`notes-${plan.id}`} className="flex items-center gap-2 text-sm font-medium text-foreground">
            <Info aria-hidden="true" className="size-4 text-muted" />
            {words.notesTitle}
          </h3>
          <ul className="mt-2 space-y-1 text-small text-pretty text-muted">
            {notes.map((text) => (
              <li key={text} className="flex gap-2">
                <span aria-hidden="true" className="mt-2 size-1 shrink-0 rounded-full bg-foreground/30" />
                <span>{text}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {missing.length ? (
        <div className="space-y-2">
          <p className="text-xs text-pretty text-subtle">{words.missing(missing.map((step) => words.missingSteps[step]).join("; "))}</p>
          <ButtonLink href={editorLink} variant="ghost" size="sm">
            {words.openEditor}
          </ButtonLink>
        </div>
      ) : null}
    </div>
  );
}

/** The panel's one-line description follows the plan's state (never "review" while planning). */
function headerNote(words: Words, composing: boolean, plan: AutoEditPlan | null): string {
  if (composing || !plan) return words.header.composing;
  if (plan.status === "failed" || plan.is_stale) return words.header.failed;
  if (isPlanActive(plan.status)) return words.header.active;
  if (plan.status === "applied") return plan.clip_edit_id ? words.header.applied : words.header.appliedDeleted;
  return words.header.review;
}

function PlanHistory({
  plans,
  selectedId,
  onSelect,
}: {
  plans: AutoEditPlan[];
  selectedId: string | null;
  onSelect: (plan: AutoEditPlan) => void;
}) {
  const words = useMessages().autoEdit;
  return (
    <ul className="space-y-2" aria-label={words.draftsList}>
      {plans.map((plan) => {
        const selected = plan.id === selectedId;
        return (
          <li key={plan.id}>
            <button
              type="button"
              onClick={() => onSelect(plan)}
              aria-current={selected ? "true" : undefined}
              className={`flex w-full items-center justify-between gap-3 rounded-control border px-3 py-2.5 text-start transition-colors focus-visible:outline-2 focus-visible:outline-accent ${
                selected ? "border-accent/60 bg-accent/[0.06]" : "border-border bg-surface-2 hover:border-border-strong"
              }`}
            >
              <span className="min-w-0">
                <span className="block text-sm font-medium text-foreground">
                  {plan.recipe_label}
                  {plan.generation > 1 ? <span className="text-subtle"> · {words.take(plan.generation)}</span> : null}
                </span>
                <span className="tabular block text-xs text-subtle">
                  {new Date(plan.created_at).toLocaleString(currentFormatLocale(), { dateStyle: "medium", timeStyle: "short" })}
                </span>
              </span>
              <StatusPill tone={STATUS_TONES[plan.status]}>{words.status[plan.status]}</StatusPill>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function AutoEdit({ project, clip }: { project: Project; clip: GeneratedClip }) {
  const m = useMessages();
  const words = m.autoEdit;
  const { setUser } = useAuth();
  const router = useRouter();
  // Arriving from "Create a Short" always starts a new draft; otherwise the latest one opens.
  const params = useSearchParams();
  const startNew = params.get("new") === "1";
  const planParam = params.get("plan");
  const [options, setOptions] = useState(defaultOptions);
  const [job, setJob] = useState<Preparation | null>(null);
  const id = useId();
  const [recipes, setRecipes] = useState<Recipe[] | null>(null);
  const [music, setMusic] = useState<AudioAsset[]>([]);
  const [plans, setPlans] = useState<AutoEditPlan[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [composing, setComposing] = useState(false);
  const [recipe, setRecipe] = useState<RecipeName>("punchy");
  // V1.7: the template this plan starts from — the one chosen in "Create a Short", else the
  // creator's default; "none" plans with a recipe only.
  const templateParam = useSearchParams().get("template");
  const [templates, setTemplates] = useState<Template[]>([]);
  const [templateId, setTemplateId] = useState<string>("none");
  const [musicId, setMusicId] = useState<string>("");
  const [patterns, setPatterns] = useState<PerformanceContext | null>(null);
  const [usePatterns, setUsePatterns] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const handleError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) setUser(null);
      return errorMessage(err);
    },
    [setUser],
  );

  const load = useCallback(
    () =>
      Promise.all([
        listRecipes(),
        preparations(project.id, clip.video_id, { candidate_id: clip.candidate_id }),
        planParam ? getPlan(project.id, clip.video_id, clip.id, encodeURIComponent(planParam)) : null,
        listPlans(project.id, clip.video_id, clip.id),
        listAudio(project.id).catch(() => [] as AudioAsset[]),
        getPerformanceContext().catch(() => null), // optional: Auto Edit works without it
        listTemplates().catch(() => [] as Template[]), // optional: Auto Edit works without templates
      ])
        .then(([recipeList, jobs, requested, page, audio, context, templateList]) => {
          setRecipes(recipeList);
          setTemplates(templateList);
          const wanted = templateParam === "none" ? null : templateList.find((t) => t.id === templateParam);
          const chosen = templateParam === "none" ? null : (wanted ?? templateList.find((t) => t.is_default) ?? null);
          setTemplateId(chosen?.id ?? "none");
          setPatterns(context);
          setMusic(audio.filter((a) => a.kind === "music"));
          const active = !requested && jobs.find(activePreparation);
          setJob(active || null);
          setPlans(requested ? mergeJobs(page.plans, [requested], PLAN_STAGES) : page.plans);
          setSelectedId(requested?.id ?? null);
          setComposing(!!active || (!requested && (startNew || page.plans.length === 0)));
          setLoadError(null);
        })
        .catch((err: unknown) => setLoadError(handleError(err))),
    [project.id, clip.video_id, clip.id, clip.candidate_id, handleError, startNew, templateParam, planParam],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const plan = useMemo(
    () => (plans ? (plans.find((p) => p.id === selectedId) ?? plans[0] ?? null) : null),
    [plans, selectedId],
  );
  const accept = useCallback(
    (next: AutoEditPlan) =>
      setPlans((current) => {
        const merged = mergeJobs(current, [next], PLAN_STAGES);
        return merged.map((p) => (p.id === next.id ? newer(p, next, PLAN_STAGES) : p));
      }),
    [],
  );

  const preparing = !!job && activePreparation(job);
  usePolling(preparing, async () => {
    if (!job) return;
    try {
      const jobs = await preparations(project.id, clip.video_id, { batch_id: job.batch_id });
      const next = jobs.find((item) => item.candidate_id === clip.candidate_id);
      if (!next) {
        setJob(null);
        setError(words.drafts.retry);
        return;
      }
      if (next.stage === "ready" && next.plan_id) {
        const finished = await getPlan(project.id, clip.video_id, clip.id, next.plan_id);
        accept(finished);
        setSelectedId(finished.id);
        setComposing(false);
        router.replace(`${autoEditHref(project.id, clip.id)}?plan=${finished.id}`, { scroll: false });
      }
      setJob(next);
      setError(null);
    } catch (err) {
      setError(handleError(err));
    }
  }, job?.batch_id ?? null);

  const running = !!plan && isPlanActive(plan.status) && !plan.is_stale;
  usePolling(
    running && !composing,
    async () => {
      if (!plan) return;
      try {
        accept(await getPlan(project.id, clip.video_id, clip.id, plan.id));
      } catch (err) {
        setError(handleError(err));
      }
    },
    plan?.id ?? null,
  );

  async function act(name: string, work: () => Promise<void>) {
    if (busy) return;
    setBusy(name);
    setError(null);
    try {
      await work();
    } catch (err) {
      setError(handleError(err));
    } finally {
      setBusy(null);
    }
  }

  const start = () =>
    act("create", async () => {
      const template = templates.find((t) => t.id === templateId) ?? null;
      if (Object.values(options).some(Boolean)) {
        const [next] = await prepare(project.id, clip.video_id, {
          ...options,
          batch_id: crypto.randomUUID(),
          candidate_ids: [clip.candidate_id],
          recipe: template ? null : recipe,
          template_id: template?.id ?? null,
          music_asset_id: musicId || null,
          use_performance_context: usePatterns && !!patterns?.available,
        });
        setJob(next);
        router.replace(autoEditHref(project.id, clip.id), { scroll: false });
        return;
      }
      const created = await createPlan(
        project.id,
        clip.video_id,
        clip.id,
        template ? null : recipe, // a template brings its own starting style
        musicId || null,
        usePatterns && !!patterns?.available,
        template?.id ?? null,
      );
      accept(created);
      setSelectedId(created.id);
      setComposing(false);
    });
  const retry = (target: AutoEditPlan) =>
    act("retry", async () => accept(await retryPlan(project.id, clip.video_id, clip.id, target.id)));
  const another = (target: AutoEditPlan) =>
    act("regenerate", async () => {
      const next = await regeneratePlan(project.id, clip.video_id, clip.id, target.id);
      accept(next);
      setSelectedId(next.id);
    });
  const apply = (target: AutoEditPlan) =>
    act("apply", async () => {
      const result = await applyPlan(project.id, clip.video_id, clip.id, target.id);
      accept(result.plan);
      router.push(`${editorHref(project.id, clip.id)}?edit=${result.edit.id}`);
    });

  const editorLink = editorHref(project.id, clip.id);
  const step = preparing || composing || !plan ? 1 : plan.status === "ready" ? 2 : plan.status === "applied" ? 3 : 1;
  const header = (
    <CreateHeader title={words.title} step={step}>
      <ButtonLink href={createHref(project.id, clip.id)} size="sm" variant="ghost" className="-ms-3">
        <ArrowLeft aria-hidden="true" className="rtl:rotate-180" />
        {words.backToStart}
      </ButtonLink>
      <ButtonLink href={editorLink} variant="ghost" size="sm" className="-me-3">
        <Pencil aria-hidden="true" />
        {words.editManually}
      </ButtonLink>
    </CreateHeader>
  );

  if (loadError) {
    return (
      <>
        {header}
        <ErrorState title={words.loadError} message={loadError} onRetry={() => void load()} />
      </>
    );
  }
  if (!recipes || !plans) {
    return (
      <>
        {header}
        <div role="status" aria-label={words.loading} className="space-y-3">
          <Skeleton className="h-32 rounded-card" />
          <Skeleton className="h-64 rounded-card" />
        </div>
      </>
    );
  }

  let body;
  if (preparing && job) {
    body = (
      <div className="space-y-4">
        <DraftProgress job={job} />
        <p className="text-sm text-muted">{words.drafts.running}</p>
      </div>
    );
  } else if (composing || !plan) {
    body = (
      <div className="@container/choices space-y-6">
        {job?.stage === "failed" ? (
          <InlineAlert title={words.failedTitle}>{words.drafts.retry}</InlineAlert>
        ) : null}
        {templates.length ? (
          <div className="space-y-1.5">
            <label htmlFor={`${id}-template`} className="block text-sm font-medium text-foreground">
              {words.template}
            </label>
            <select
              id={`${id}-template`}
              value={templateId}
              onChange={(e) => {
                setTemplateId(e.target.value);
                if (options.full_frame) setOptions({ ...options, full_frame: false });
              }}
              className={`${selectClasses} w-full sm:max-w-sm`}
              aria-describedby={`${id}-template-hint`}
            >
              {templates.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.is_default ? ` ${words.defaultTemplate}` : ""}
                </option>
              ))}
              <option value="none">{words.noTemplate}</option>
            </select>
            <p id={`${id}-template-hint`} className="text-xs text-subtle">
              {templateId !== "none"
                ? words.templateHint(
                    summary(templates.find((t) => t.id === templateId)!.config, Boolean(templates.find((t) => t.id === templateId)!.brand?.has_logo), m.brand),
                  )
                : words.recipeHint}
            </p>
          </div>
        ) : null}
        {templateId === "none" ? <RecipePicker recipes={recipes} value={recipe} onChange={setRecipe} name={`${id}-recipe`} /> : null}
        <DraftControls value={options} onChange={setOptions} onSetup={templateId === "none" ? setRecipe : undefined} />
        <div className="space-y-1.5">
          <label htmlFor={`${id}-music`} className="block text-sm font-medium text-foreground">
            {words.music}
          </label>
          <select
            id={`${id}-music`}
            value={musicId}
            onChange={(e) => setMusicId(e.target.value)}
            className={`${selectClasses} w-full sm:max-w-sm`}
            aria-describedby={`${id}-music-hint`}
          >
            <option value="">{words.noMusic}</option>
            {music.map((track) => (
              <option key={track.id} value={track.id}>
                {track.display_name}
              </option>
            ))}
          </select>
          <p id={`${id}-music-hint`} className="text-xs text-subtle">
            {words.musicHint}
          </p>
        </div>
        {patterns?.available ? (
          <div className="space-y-2 rounded-block border border-border px-4 py-3.5">
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                checked={usePatterns}
                onChange={(e) => setUsePatterns(e.target.checked)}
                className="mt-1 size-4 accent-[var(--accent)]"
              />
              <span>
                <span className="font-medium text-foreground">{words.patterns}</span>
                <span className="block text-xs text-subtle">
                  {words.patternsHint(patterns.sample_size, patterns.simulated ? words.simulated : "")}
                </span>
              </span>
            </label>
            {usePatterns ? (
              <ul className="space-y-1 ps-7 text-xs text-muted">
                {patterns.hints.map((text) => (
                  <li key={text}>{text}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        <div className="flex flex-col flex-wrap gap-2 sm:flex-row">
          <Button size="lg" onClick={() => void start()} disabled={busy !== null}>
            <Wand2 aria-hidden="true" />
            {busy === "create" ? words.starting : words.prepare}
          </Button>
          {plans.length ? (
            <Button size="lg" variant="ghost" onClick={() => setComposing(false)}>
              {words.earlierDrafts}
            </Button>
          ) : null}
        </div>
      </div>
    );
  } else if (isPlanActive(plan.status) && !plan.is_stale) {
    body = <PlanningState plan={plan} />;
  } else if (plan.status === "failed" || plan.is_stale) {
    body = (
      <InlineAlert
        title={plan.status === "failed" ? words.failedTitle : words.staleTitle}
        action={
          <Button size="sm" onClick={() => void retry(plan)} disabled={busy !== null}>
            <RotateCcw aria-hidden="true" />
            {busy === "retry" ? words.tryingAgain : m.common.tryAgain}
          </Button>
        }
      >
        {plan.error_message ?? words.staleText}
      </InlineAlert>
    );
  } else {
    body = <PlanReview plan={plan} editorLink={editorLink} />;
  }

  const reviewing = !preparing && !composing && plan && (plan.status === "ready" || plan.status === "applied");
  return (
    <>
      {header}
      <div className="@container">
        <div className="grid items-start gap-5 @min-[53rem]:grid-cols-[minmax(0,1fr)_minmax(19rem,36%)]">
          <section aria-labelledby={`${id}-main`} className="min-w-0 rounded-card border border-border bg-surface">
            <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-6">
              <div className="min-w-0 flex-[1_1_16rem]">
                <h2 id={`${id}-main`} className="text-title text-foreground">
                  {composing || !plan ? words.autoEdit : words.draftTitle(plan.recipe_label)}
                </h2>
                <p className="mt-0.5 text-sm text-muted">{headerNote(words, composing, plan)}</p>
              </div>
              {!composing && plan ? (
                <StatusPill tone={STATUS_TONES[plan.status]}>{words.status[plan.status]}</StatusPill>
              ) : null}
            </header>
            <div className="px-4 py-5 sm:px-6">{body}</div>
            {error && !reviewing ? (
              <div className="px-4 pb-4 sm:px-6">
                <InlineAlert title={m.common.thatDidNotWork}>{error}</InlineAlert>
              </div>
            ) : null}
          </section>
          <aside aria-label={m.project.create.theClip} className="contents @min-[53rem]:sticky @min-[53rem]:top-5 @min-[53rem]:row-span-2 @min-[53rem]:flex @min-[53rem]:min-w-0 @min-[53rem]:flex-col @min-[53rem]:gap-4">
            <div className="order-first min-w-0">
              <SourceClip key={clip.id} clip={clip} />
            </div>
            {reviewing && plan ? (
              <div className="flex flex-col gap-2">
                {plan.status === "applied" && plan.clip_edit_id ? (
                  <ButtonLink href={planEditorLink(editorLink, plan)} size="md">
                    <Clapperboard aria-hidden="true" />
                    {words.openInEditor}
                  </ButtonLink>
                ) : plan.status === "applied" ? null : (
                  <Button size="md" onClick={() => void apply(plan)} disabled={busy !== null}>
                    <Check aria-hidden="true" />
                    {busy === "apply" ? words.rendering : words.useEdit}
                  </Button>
                )}
                {plan.status === "ready" || !plan.clip_edit_id ? (
                  <ButtonLink href={`${editorLink}?plan=${plan.id}`} variant="secondary" size="md">
                    <Pencil aria-hidden="true" />
                    {words.continueToEditor}
                  </ButtonLink>
                ) : null}
                <Button size="md" variant="ghost" onClick={() => void another(plan)} disabled={busy !== null}>
                  <Shuffle aria-hidden="true" />
                  {busy === "regenerate" ? words.starting : words.tryAnother}
                </Button>
              </div>
            ) : null}
            {reviewing && plan?.status === "ready" ? (
              <p className="text-xs leading-relaxed text-muted">
                {words.useNote}
              </p>
            ) : null}
            {reviewing && error ? <InlineAlert title={m.common.thatDidNotWork}>{error}</InlineAlert> : null}
          </aside>
          {plans.length && !preparing ? (
            <details className="group min-w-0 rounded-card border border-border bg-surface">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-card px-4 py-3 text-sm text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-accent sm:px-6 [&::-webkit-details-marker]:hidden">
                <span>
                  {words.allDrafts} <span className="tabular text-subtle">· {plans.length}</span>
                </span>
                <span aria-hidden="true" className="text-subtle transition-transform group-open:rotate-180">
                  ▾
                </span>
              </summary>
              <div className="space-y-3 border-t border-border px-4 py-4 sm:px-6">
                <PlanHistory
                  plans={plans}
                  selectedId={composing ? null : (plan?.id ?? null)}
                  onSelect={(p) => {
                    setSelectedId(p.id);
                    setComposing(false);
                  }}
                />
                {!composing ? (
                  <Button size="sm" variant="ghost" onClick={() => setComposing(true)}>
                    <Plus aria-hidden="true" />
                    {words.newDraft}
                  </Button>
                ) : null}
              </div>
            </details>
          ) : null}
        </div>
      </div>
    </>
  );
}

/**
 * /projects/[id]/clips/[clipId]/auto-edit — the Style and Review steps of creating a Short:
 * choose a recipe, watch the draft being prepared, review each choice, then use or adjust it.
 */
export function AutoEditView() {
  const m = useMessages();
  const words = m.autoEdit;
  const { id, clipId } = useParams<{ id: string; clipId: string }>();
  const load = useCallback(() => loadProjectClip(id, clipId), [id, clipId]);
  const { data, error, status, loading, reload } = useApi(load);

  if (loading) {
    return (
      <div role="status" aria-label={words.loading}>
        <Skeleton className="mb-3 h-4 w-32" />
        <Skeleton className="mb-8 h-8 w-56" />
        <Skeleton className="h-96 rounded-card" />
      </div>
    );
  }
  if (error || !data) {
    const notFound = status === 404;
    return (
      <>
        <PageHeader back={{ href: isProjectId(id) ? `/projects/${id}/clips` : "/projects", label: words.backToMoments }} title={words.title} />
        {notFound ? (
          <EmptyState
            icon={Clapperboard}
            title={words.clipNotFound}
            description={words.clipNotFoundText}
            action={<ButtonLink href="/projects" variant="secondary">{words.backToProjects}</ButtonLink>}
          />
        ) : (
          <ErrorState title={words.clipLoadError} message={error ?? `${m.common.tryAgain}.`} onRetry={reload} />
        )}
      </>
    );
  }
  if (data.clip.status !== "ready") {
    return (
      <>
        <PageHeader back={{ href: `/projects/${id}/clips`, label: words.backToMoments }} title={words.title} />
        <EmptyState
          icon={Clapperboard}
          title={words.clipNotReady}
          description={words.clipNotReadyText}
          action={<ButtonLink href={createHref(id, clipId)} variant="secondary">{words.seeProgress}</ButtonLink>}
        />
      </>
    );
  }
  return <AutoEdit project={data.project} clip={data.clip} />;
}
