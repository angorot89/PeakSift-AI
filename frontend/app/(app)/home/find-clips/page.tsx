import type { Metadata } from "next";
import { Suspense } from "react";
import { ClipFinder } from "@/components/app/clip-finder";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Find clips" };

export default function FindClipsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-48 w-full" />}>
      <ClipFinder />
    </Suspense>
  );
}
