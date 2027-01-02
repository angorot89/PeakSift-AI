import type { ReactNode } from "react";

type PanelProps = {
  id?: string;
  /** Let a collection of cards provide their own surfaces. */
  flush?: boolean;
  /** Small step marker shown before the title (e.g. "1"), for workflow sections. */
  step?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  status?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
};

/** The standard section surface: one border, one radius, a clear header row. */
export function Panel({ id, flush = false, step, title, description, status, actions, children, className = "" }: PanelProps) {
  const headingId = id ? `${id}-heading` : undefined;
  return (
    <section
      id={id}
      aria-labelledby={headingId}
      className={`scroll-mt-24 ${flush ? "" : "rounded-card border border-border bg-surface shadow-card"} ${className}`}
    >
      <header className={flush ? "mb-3 flex flex-wrap items-center justify-between gap-2" : "flex flex-col gap-3 border-b border-border px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"}>
        <div className="flex min-w-0 items-start gap-3">
          {step ? (
            <span
              aria-hidden="true"
              className="tabular mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-surface-3 text-xs font-semibold text-muted"
            >
              {step}
            </span>
          ) : null}
          <div className={flush ? "flex min-w-0 flex-wrap items-baseline gap-x-3" : "min-w-0"}>
            <h2 id={headingId} className="text-title text-foreground">
              {title}
            </h2>
            {description ? <p className={flush ? "text-xs text-subtle" : "mt-0.5 text-sm text-muted"}>{description}</p> : null}
          </div>
        </div>
        {status || actions ? (
          <div className={`flex shrink-0 flex-wrap items-center gap-2 ${step ? "ps-9 sm:ps-0" : ""}`}>
            {status}
            {actions}
          </div>
        ) : null}
      </header>
      {flush ? children : <div className="px-4 py-5 sm:px-6">{children}</div>}
    </section>
  );
}
