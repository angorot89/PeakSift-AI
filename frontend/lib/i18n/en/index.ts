// The English catalog: the source every other language is checked against (same keys, same
// parameters). Product names (PeakSift, YouTube, TikTok, Instagram, Shorts) are not translated.
import { auth } from "./auth.ts";
import { common } from "./common.ts";
import { settings } from "./settings.ts";
import { shell } from "./shell.ts";

export const en = { common, shell, auth, settings };

export type Messages = typeof en;
