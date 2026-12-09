"use client";

import { ArrowRight, Captions, Sparkles, UploadCloud, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState, type ChangeEvent, type DragEvent, type FormEvent } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { useMessages } from "@/components/i18n/i18n-provider";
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
  bare = false,
}: {
  market?: string;
  className?: string;
  /** Inside Home's creation box: no card of its own, the box carries the heading. */
  bare?: boolean;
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
      className={`scroll-mt-24 ${bare ? "" : "rounded-card border border-border bg-surface p-4 sm:p-5"} ${className}`}
    >
      <div className={bare ? "sr-only" : "flex items-start gap-3"}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-block bg-surface-3 text-foreground">
          <Sparkles aria-hidden="true" className="size-5" />
        </span>
        <div className="min-w-0">
          <h2 id={headingId} className="text-title">
            {words.title}
          </h2>
          <p className="mt-0.5 text-sm text-pretty text-muted">
            {words.description}
          </p>
        </div>
      </div>

      {!file ? (
        <label
          htmlFor={inputId}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          className={`${bare ? "min-h-36 bg-background/70" : "mt-4 min-h-28"} flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-block border border-dashed px-5 py-6 text-center transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent ${
            dragging ? "border-accent bg-accent/10" : `border-border-strong ${bare ? "" : "bg-background"} hover:border-accent/70`
          }`}
        >
          <input
            id={inputId}
            type="file"
            accept={ACCEPT_ATTRIBUTE}
            onChange={handleChange}
            className="sr-only"
            aria-describedby={`${inputId}-hint`}
          />
          <UploadCloud aria-hidden="true" className="size-7 text-accent-soft" />
          <span className="font-medium text-foreground">
            {words.drop} <span className="text-accent-soft underline decoration-2 underline-offset-4">{words.browse}</span>
          </span>
          <span id={`${inputId}-hint`} className="text-small text-muted">
            {upload.accepted}
          </span>
        </label>
      ) : (
        <form onSubmit={start} noValidate className={`${bare ? "" : "mt-4"} space-y-4`}>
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
    </section>
  );
}
