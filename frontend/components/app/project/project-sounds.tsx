"use client";

import { Music } from "lucide-react";
import { useCallback, useState } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { AssetLabelsForm } from "@/components/app/asset-labels-form";
import { SectionHeader } from "@/components/ui/section-header";
import { listAudio, updateAudio, type AudioAsset } from "@/lib/audio";
import { currentFormatLocale } from "@/lib/format";
import { useApi } from "@/lib/use-api";

/** The project's sounds and their labels (where they come from, local market, category). Sounds
 * are uploaded in the editor's Sound tool; PeakSift never adds music or sounds itself. */
export function ProjectSounds({ projectId }: { projectId: string }) {
  const words = useMessages().morocco;
  const load = useCallback(() => listAudio(projectId), [projectId]);
  const { data } = useApi(load);
  const [updated, setUpdated] = useState<Record<string, AudioAsset>>({});
  if (!data?.length) return null;
  return (
    <section aria-labelledby="project-sounds-heading" className="space-y-3">
      <SectionHeader id="project-sounds-heading" title={words.projectSounds.title} description={words.projectSounds.description} />
      <ul className="space-y-2">
        {data.map((sound) => {
          const current = updated[sound.id] ?? sound;
          return (
            <li key={sound.id}>
              <details className="rounded-block border border-border bg-surface px-4 py-2">
                <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
                  <Music aria-hidden="true" className="size-4 text-subtle" />
                  <span dir="auto" className="truncate font-medium text-foreground">{current.display_name}</span>
                  <span className="text-caption text-subtle">
                    {current.kind === "music" ? words.projectSounds.music : words.projectSounds.effect} ·{" "}
                    {words.seconds(current.duration_seconds.toLocaleString(currentFormatLocale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }))}
                    {current.market && current.market !== "global" ? words.projectSounds.moroccan : ""}
                  </span>
                </summary>
                <div className="pt-2 pb-2">
                  <AssetLabelsForm
                    family="audio"
                    asset={current}
                    onSave={async (changes) => {
                      const saved = await updateAudio(projectId, sound.id, changes);
                      setUpdated((map) => ({ ...map, [sound.id]: saved }));
                    }}
                  />
                </div>
              </details>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
