import { AppShell } from "@/components/app/app-shell";
import { RequireAuth } from "@/components/app/require-auth";
import { I18nProvider } from "@/components/i18n/i18n-provider";
import { LanguageLoading } from "@/components/i18n/language-loading";
import { ToastProvider } from "@/components/ui/toast";

/** Everything under this group requires a signed-in user and shares the app shell, in the
 * creator's interface language. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <I18nProvider loading={<LanguageLoading />}>
      <RequireAuth>
        <ToastProvider>
          <AppShell>{children}</AppShell>
        </ToastProvider>
      </RequireAuth>
    </I18nProvider>
  );
}
