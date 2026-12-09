"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { I18nProvider, useMessages } from "@/components/i18n/i18n-provider";
import { LanguageLoading } from "@/components/i18n/language-loading";
import { LanguagePicker } from "@/components/i18n/language-picker";
import { MomentStrip } from "@/components/ui/moment-strip";

export type AuthPage = "login" | "register" | "forgot" | "reset" | "verify";

const LINK = "font-medium text-foreground underline-offset-4 hover:underline";

/**
 * The sign-in pages: the form on one side, and on large screens a panel on PeakSift blue that
 * shows what the product does (a long recording with its moments marked). Shown in the language
 * chosen on this browser, which the picker changes.
 */
export function AuthCard({ page, children }: { page: AuthPage; children: ReactNode }) {
  return (
    <I18nProvider loading={<LanguageLoading />}>
      <Card page={page}>{children}</Card>
    </I18nProvider>
  );
}

function Card({ page, children }: { page: AuthPage; children: ReactNode }) {
  const m = useMessages();
  const a = m.auth;
  const words = { login: a.login, register: a.register, forgot: a.forgot, reset: a.reset, verify: a.verify }[page];
  const footer = {
    login: (
      <>
        {a.login.newHere}{" "}
        <Link href="/register" className={LINK}>
          {a.login.createAccount}
        </Link>
      </>
    ),
    register: (
      <>
        {a.register.haveAccount}{" "}
        <Link href="/login" className={LINK}>
          {a.register.logIn}
        </Link>
      </>
    ),
    forgot: (
      <>
        {a.forgot.remembered}{" "}
        <Link href="/login" className={LINK}>
          {a.forgot.logIn}
        </Link>
      </>
    ),
    reset: (
      <>
        {a.reset.backTo}{" "}
        <Link href="/login" className={LINK}>
          {a.reset.logIn}
        </Link>
      </>
    ),
    verify: (
      <>
        {a.verify.questions}{" "}
        <Link href="/privacy" className={LINK}>
          {a.verify.dataLink}
        </Link>
      </>
    ),
  }[page];

  return (
    <main className="flex flex-1 bg-chrome lg:p-2">
      <div className="flex w-full flex-col px-6 py-8 sm:px-10 lg:w-[34rem] lg:shrink-0 lg:px-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Logo />
          <LanguagePicker compact />
        </div>
        <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-12">
          <h1 className="text-page">{words.title}</h1>
          <p className="mt-2 text-muted">{words.description}</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-sm text-muted">{footer}</p>
        </div>
      </div>

      <section
        aria-label={a.panel.label}
        className="create-band relative hidden flex-1 flex-col justify-between overflow-hidden rounded-canvas border border-border p-12 lg:flex xl:p-16"
      >
        <div className="max-w-lg">
          <p className="font-display text-5xl leading-[1.02] font-extrabold tracking-tight text-balance xl:text-6xl">
            {a.panel.tagline}
          </p>
          <p className="mt-5 max-w-md text-lg text-pretty text-foreground/80">{a.panel.lead}</p>
        </div>
        <MomentStrip compact className="mt-12" />
      </section>
    </main>
  );
}
