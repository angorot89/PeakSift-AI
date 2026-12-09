"use client";

import {
  Bookmark,
  Ellipsis,
  Heart,
  Home,
  Inbox,
  MessageCircle,
  Music2,
  Plus,
  Repeat2,
  Search,
  Send,
  Share2,
  ThumbsDown,
  ThumbsUp,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { CSSProperties } from "react";
import { useMessages } from "@/components/i18n/i18n-provider";
import { PLATFORMS, PLATFORM_CHOICES, type Platform, type PlatformChoice, type Zone } from "@/lib/platform-preview";

const RAIL: Record<Platform, LucideIcon[]> = {
  tiktok: [Heart, MessageCircle, Bookmark, Share2],
  shorts: [ThumbsUp, ThumbsDown, MessageCircle, Share2, Repeat2],
  reels: [Heart, MessageCircle, Send, Ellipsis],
};
const NAV: Record<Platform, LucideIcon[]> = {
  tiktok: [Home, Users, Plus, Inbox, User],
  shorts: [],
  reels: [Home, Search, Plus, Heart, User],
};

const box = (z: Zone): CSSProperties => ({
  left: `${z.x0 * 100}%`,
  top: `${z.y0 * 100}%`,
  width: `${(z.x1 - z.x0) * 100}%`,
  height: `${(z.y1 - z.y0) * 100}%`,
});

/**
 * An app's own buttons and text drawn over the preview, in neutral icons (never a platform's
 * logo), with no invented counts or names. Decorative: it is hidden from screen readers, and the
 * coverage note beside the preview says the same thing in words.
 */
export function PlatformOverlay({ platform }: { platform: Platform }) {
  const layout = PLATFORMS[platform];
  const nav = NAV[platform];
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 text-white" style={{ containerType: "size" }}>
      {/* A soft shade where the app darkens the video under its text. */}
      <div className="absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-black/55 to-transparent" />
      <div className="absolute inset-x-0 top-0 h-[10%] bg-gradient-to-b from-black/40 to-transparent" />
      <div className="absolute flex items-center justify-center gap-[6cqw] text-[3.6cqw] font-semibold drop-shadow" style={box(layout.top)}>
        {platform === "tiktok" ? (
          <>
            <span className="opacity-70">Following</span>
            <span className="border-b-2 border-white pb-[0.6cqw]">For You</span>
          </>
        ) : (
          <span className="absolute left-[4cqw]">{platform === "shorts" ? "Shorts" : "Reels"}</span>
        )}
        <Search className="absolute right-[4cqw] size-[5cqw]" />
      </div>
      <div className="absolute flex flex-col items-center justify-end gap-[4.5cqw] pb-[1cqw]" style={box(layout.rail)}>
        {platform === "tiktok" ? <span className="size-[9cqw] rounded-full border-2 border-white bg-white/25" /> : null}
        {RAIL[platform].map((Icon, i) => (
          <Icon key={i} className="size-[7.5cqw] drop-shadow" strokeWidth={2.2} />
        ))}
        {platform !== "shorts" ? <span className="size-[7cqw] rounded-[1.5cqw] border-2 border-white/80 bg-white/20" /> : null}
      </div>
      <div className="absolute flex flex-col justify-end gap-[1.4cqw] px-[3.5cqw] pb-[1.5cqw]" style={box(layout.text)}>
        <span className="flex items-center gap-[2cqw] text-[3.6cqw] font-semibold drop-shadow">
          {platform !== "tiktok" ? <span className="size-[6cqw] rounded-full bg-white/30" /> : null}
          @you
        </span>
        <span className="h-[2.4cqw] w-[85%] rounded-full bg-white/45" />
        <span className="h-[2.4cqw] w-[60%] rounded-full bg-white/35" />
        {platform === "tiktok" ? (
          <span className="flex items-center gap-[1.5cqw] text-[3cqw] opacity-90">
            <Music2 className="size-[3.4cqw]" /> Original sound
          </span>
        ) : null}
      </div>
      {layout.nav && nav.length ? (
        <div className="absolute flex items-center justify-around bg-black/85" style={box(layout.nav)}>
          {nav.map((Icon, i) => (
            <Icon key={i} className={`size-[6cqw] ${i === 0 ? "" : "opacity-70"}`} strokeWidth={2} />
          ))}
        </div>
      ) : null}
    </div>
  );
}

/** "See it in: Off · TikTok · Shorts · Reels" beside the preview. */
export function PlatformPicker({ value, onChange }: { value: PlatformChoice; onChange: (value: PlatformChoice) => void }) {
  const words = useMessages().editor.platform;
  return (
    <label className="inline-flex h-8 items-center gap-2 rounded-control border border-border bg-surface-2 ps-2.5 text-small font-medium text-muted pointer-coarse:h-11 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
      <span aria-hidden="true" className="hidden sm:inline">
        {words.seeItIn}
      </span>
      <select
        aria-label={words.seeItInApp}
        value={value}
        onChange={(event) => onChange(event.target.value as PlatformChoice)}
        className="h-full cursor-pointer rounded-e-control bg-transparent pe-2 text-foreground focus:outline-none"
      >
        {PLATFORM_CHOICES.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {choice.value === "off" ? words.off : choice.label}
          </option>
        ))}
      </select>
    </label>
  );
}
