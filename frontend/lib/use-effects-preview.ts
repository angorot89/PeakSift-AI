"use client";

import { useEffect, useRef } from "react";
import { pictureAt, pictureTransform, type EffectItem } from "@/lib/effects";

/** DOM writes, kept out of the hook body: the elements are the preview's own layers. */
function setTransform(element: HTMLElement, value: string) {
  element.style.transform = value;
}
function setOpacity(element: HTMLElement | null, value: string) {
  if (element) element.style.opacity = value;
}

/**
 * Plays zooms, flashes and shakes in the editor's preview: the picture layer (the video, under
 * visuals and text) is transformed, and a white layer shows the flash. The video is the clock,
 * read once per animation frame and mapped onto the Short's timeline; nothing re-renders React
 * per frame. The render is authoritative.
 */
export function useEffectsPreview(
  video: HTMLVideoElement | null,
  picture: HTMLElement | null,
  flash: HTMLElement | null,
  effects: readonly EffectItem[],
  toShort?: (clipTime: number) => number,
) {
  const latest = useRef({ effects, toShort });
  useEffect(() => {
    latest.current = { effects, toShort };
  }, [effects, toShort]);
  const active = effects.length > 0;

  useEffect(() => {
    if (!picture) return;
    if (!video || !active) {
      setTransform(picture, "");
      setOpacity(flash, "0");
      return;
    }
    let frame = 0;
    let last = "";
    let lastFlash = "";
    const apply = () => {
      const { effects: now, toShort: map } = latest.current;
      const t = map ? map(video.currentTime) : video.currentTime;
      const p = pictureAt(now, t);
      const transform = pictureTransform(p);
      if (transform !== last) {
        setTransform(picture, transform);
        last = transform;
      }
      const opacity = p.flash.toFixed(3);
      if (opacity !== lastFlash) {
        setOpacity(flash, opacity);
        lastFlash = opacity;
      }
    };
    const loop = () => {
      apply();
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    video.addEventListener("seeked", apply);
    return () => {
      cancelAnimationFrame(frame);
      video.removeEventListener("seeked", apply);
      setTransform(picture, "");
      setOpacity(flash, "0");
    };
  }, [video, picture, flash, active]);
}
