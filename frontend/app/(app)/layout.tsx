import { Inter } from "next/font/google";
import { AppShell } from "@/components/app/app-shell";
import { RequireAuth } from "@/components/app/require-auth";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { LanguageLoading } from "@/components/i18n/language-loading";
import { ToastProvider } from "@/components/ui/toast";

import "./gallery.css";

const gallerySans = Inter({ variable: "--font-gallery", subsets: ["latin", "latin-ext"] });

/** Everything under this group requires a signed-in user and shares the app shell, in the
 * creator's interface language. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className={`${gallerySans.variable} gallery flex min-h-dvh flex-1 flex-col`}>
      <I18nProvider loading={<LanguageLoading />}>
        <RequireAuth>
          <ToastProvider>
            <AppShell>{children}</AppShell>
          </ToastProvider>
        </RequireAuth>
      </I18nProvider>
    </div>
  );
}
