"use client";

import { useIsMac } from "@/components/app/shell-search";
import { useMessages } from "@/components/i18n/i18n-provider";
import { Dialog } from "@/components/ui/dialog";
import { shortcutList } from "@/lib/editor-shortcuts";

/** The editor's keyboard shortcuts ("?"), with ⌘ on a Mac and Ctrl elsewhere. */
export function ShortcutsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const mac = useIsMac();
  const words = useMessages().editor.shortcuts;
  const groups = shortcutList(mac === false ? "Ctrl" : "⌘", words.keys);
  return (
    <Dialog open={open} onClose={onClose} title={words.title} description={words.description} width="30rem">
      <div className="space-y-5">
        {groups.map((group) => (
          <section key={group.group} aria-label={words.groups[group.group]}>
            <h3 className="mb-2 text-small font-medium text-muted">{words.groups[group.group]}</h3>
            <dl className="divide-y divide-border rounded-block border border-border">
              {group.items.map((item) => (
                <div key={item.label + item.keys.join()} className="flex items-center justify-between gap-4 px-3 py-2">
                  <dt className="text-sm text-foreground">{words.labels[item.label]}</dt>
                  <dd className="flex shrink-0 items-center gap-1.5">
                    {item.keys.map((key, i) => (
                      <span key={key} className="flex items-center gap-1.5">
                        {i > 0 ? <span className="text-caption text-subtle">{words.or}</span> : null}
                        <kbd className="min-w-7 rounded-md border border-border-strong bg-surface-2 px-1.5 py-0.5 text-center font-sans text-caption font-medium text-foreground shadow-[inset_0_-1px_0_var(--border-strong)]">
                          {key}
                        </kbd>
                      </span>
                    ))}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
    </Dialog>
  );
}
