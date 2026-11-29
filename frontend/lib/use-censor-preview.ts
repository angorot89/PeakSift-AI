"use client";

import { useEffect, useRef } from "react";
import type { CensorSound } from "@/lib/censor";
import { setMediaMuted } from "@/lib/use-audio-preview";

const BLEEP_HZ = 1000;
const BLEEP_LEVEL = 0.12;

/**
 * Plays the censor in the editor's preview: while the video is inside a censored range (clip
 * time) the clip is muted and, for a bleep, a 1 kHz tone plays. The video is the clock (one
 * animation-frame loop while playing); the render is authoritative. Mutes only what it muted.
 */
export function useCensorPreview(video: HTMLVideoElement | null, ranges: [number, number][], sound: CensorSound) {
  const latest = useRef({ ranges, sound });
  useEffect(() => {
    latest.current = { ranges, sound };
  }, [ranges, sound]);
  const active = ranges.length > 0;

  useEffect(() => {
    if (!video || !active) return;
    let frame = 0;
    let muting = false;
    let context: AudioContext | null = null;
    let gain: GainNode | null = null;

    const tone = (on: boolean) => {
      if (on && !context && typeof AudioContext !== "undefined") {
        context = new AudioContext();
        const oscillator = context.createOscillator();
        oscillator.frequency.value = BLEEP_HZ;
        gain = context.createGain();
        gain.gain.value = 0;
        oscillator.connect(gain).connect(context.destination);
        oscillator.start();
      }
      if (context && gain) gain.gain.setTargetAtTime(on ? BLEEP_LEVEL : 0, context.currentTime, 0.005);
    };
    const apply = () => {
      const t = video.currentTime;
      const inside = !video.paused && latest.current.ranges.some(([s, e]) => t >= s && t < e);
      if (inside !== muting) {
        muting = inside;
        setMediaMuted(video, inside);
      }
      tone(inside && latest.current.sound === "bleep");
    };
    const loop = () => {
      apply();
      frame = requestAnimationFrame(loop);
    };
    const onPlay = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(loop);
    };
    const onPause = () => {
      cancelAnimationFrame(frame);
      apply();
    };
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    if (!video.paused) onPlay();
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      if (muting) setMediaMuted(video, false);
      void (context as AudioContext | null)?.close();
    };
  }, [video, active]);
}
