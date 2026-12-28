"use client";

import { ArrowRight, Captions, Sparkles, UploadCloud, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
import { PeakWave } from "@/components/app/peak-wave";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { WorkingState } from "@/components/ui/progress";
import { useToast } from "@/components/ui/toast";
import { ApiError, errorMessage } from "@/lib/api";
import { formatBytes } from "@/lib/format";
import { QUICK_START_NAME_MAX, nameFromFile, quickStartNotice } from "@/lib/quick-start";
import { ACCEPT_ATTRIBUTE, hasAcceptedExtension, quickStart } from "@/lib/videos";

type Phase = "idle" | "uploading" | "processing";

const AFTER: { icon: LucideIcon; key: "upload" | "transcribe" | "moments" }[] = [
  { icon: UploadCloud, key: "upload" },
  { icon: Captions, key: "transcribe" },
  { icon: Sparkles, key: "moments" },
];

/** What is wrong with a chosen file, if anything (worded from the `project.upload` catalog). */
export function fileProblem(file: File): "type" | "empty" | null {
  if (!hasAcceptedExtension(file.name)) return "type";
  if (file.size === 0) return "empty";
  return null;
}

/**
 * Home's one step: drop a long video and PeakSift does the rest — names the project,
 * transcribes it and finds the moments — so the creator's next click is reviewing them.
 * `market` is only passed where the page has already chosen one (Morocco Mode).
 */
export function QuickStart({
  market,
  className = "",
  greeting,
}: {
  market?: string;
  className?: string;
  greeting: string;
}) {
  const m = useMessages();
  const words = m.home.quickStart;
  const upload = m.project.upload;
  const router = useRouter();
  const toast = useToast();
  const { setUser } = useAuth();
  const inputId = useId();
  const headingId = useId();
  const [file, setFile] = useState<File | null>(null);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [progress, setProgress] = useState(0);
  const [dragging, setDragging] = useState(false);
  const busy = phase !== "idle";

  function choose(files: FileList | null) {
    const chosen = files?.[0] ?? null;
    if (!chosen) return;
    const kind = fileProblem(chosen);
    const problem = kind === "type" ? upload.chooseType : kind === "empty" ? upload.empty : null;
    setError(problem);
    setFile(problem ? null : chosen);
    if (!problem) setName(nameFromFile(chosen.name));
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    choose(event.target.files);
    event.target.value = ""; // allow re-selecting the same file after an error
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (!busy) choose(event.dataTransfer.files);
  }

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || busy) return;
    setError(null);
    setProgress(0);
    setPhase("uploading");
    try {
      const result = await quickStart(file, { name, market }, (percent) => {
        setProgress(percent);
        if (percent >= 100) setPhase("processing");
      });
      const notice = quickStartNotice({
        video_status: result.video.status,
        transcription_started: result.transcription_started,
      });
      if (notice) toast(words.notice[notice]);
      router.push(`/projects/${result.project.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setUser(null);
      setPhase("idle");
      setError(errorMessage(err));
    }
  }

  return (
    <section
      id="start"
      aria-labelledby={headingId}
      className={`studio-banner relative scroll-mt-24 overflow-hidden rounded-card border transition-colors ${dragging ? "border-sky-300 ring-2 ring-sky-300/25" : "border-[#364078]"} ${className}`}
    >
      <PeakWave />
      <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-[#161936] via-[#161936]/65 to-transparent sm:via-[#151936]/15 rtl:bg-linear-to-l" />
      <div className="relative px-5 py-6 sm:px-8 sm:py-8">
        <p className="mb-2 max-w-md truncate text-sm font-medium text-indigo-200">{greeting}</p>
        <h1 id={headingId} className="max-w-2xl text-[clamp(1.7rem,3.2vw,2.55rem)] leading-[1.13] font-bold tracking-tight text-balance text-white">
          {m.home.create.title}
        </h1>
        {!file ? (
          <label
            htmlFor={inputId}
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className="mt-6 flex w-fit cursor-pointer flex-wrap items-center gap-x-4 gap-y-3 text-sm text-indigo-100 after:absolute after:inset-0"
          >
            <input
              id={inputId}
              type="file"
              accept={ACCEPT_ATTRIBUTE}
              onChange={handleChange}
              className="peer sr-only"
              aria-describedby={`${inputId}-hint`}
            />
            <span className="inline-flex min-h-11 items-center gap-2 rounded-control bg-white px-5 font-semibold text-[#171933] shadow-lg transition-colors hover:bg-indigo-100 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-sky-300">
              <UploadCloud aria-hidden="true" className="size-5" />
              {words.uploadVideo}
            </span>
            <span className="hidden sm:inline">{words.dragHere}</span>
            <span id={`${inputId}-hint`} className="basis-full text-xs text-indigo-200">{upload.accepted}</span>
          </label>
        ) : (
          <form onSubmit={start} noValidate className="mt-5 max-w-xl space-y-4 rounded-card border border-border-strong bg-background p-4">
            <div className="rounded-block border border-border bg-surface px-4 py-3">
              <p className="font-medium break-all text-foreground">{file.name}</p>
              <p className="text-small text-muted">{formatBytes(file.size)}</p>
            </div>

            {!busy ? (
              <>
                <Field
                  id={`${inputId}-name`}
                  label={words.projectName}
                  dir="auto"
                  autoComplete="off"
                  maxLength={QUICK_START_NAME_MAX}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                />
                <ol className="grid gap-2 text-small text-muted sm:grid-cols-3">
                  {AFTER.map((step, index) => (
                    <li key={step.key} className="flex items-center gap-2">
                      <step.icon aria-hidden="true" className="size-4 shrink-0 text-accent-soft" />
                      <span>
                        <span className="tabular text-subtle">{index + 1}. </span>
                        {words.after[step.key]}
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setFile(null);
                      setError(null);
                    }}
                  >
                    {words.chooseAnother}
                  </Button>
                  <Button type="submit">
                    {words.start}
                    <ArrowRight aria-hidden="true" />
                  </Button>
                </div>
              </>
            ) : null}

            {phase === "uploading" ? (
              <WorkingState
                label={words.uploading}
                progress={progress}
                progressLabel={upload.progress}
                detail={words.keepOpen}
              />
            ) : null}
            {phase === "processing" ? (
              <WorkingState label={words.checking} detail={words.uploadComplete} />
            ) : null}
          </form>
        )}

        {error ? (
          <div className="mt-3">
            <FormError>{error}</FormError>
          </div>
        ) : null}
      </div>
    </section>
  );
}
