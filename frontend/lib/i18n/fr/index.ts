// The French catalog (Morocco's interface language alongside Arabic). Written for review by a
// native speaker before launch; formal "vous".
import type { Messages } from "../en/index.ts";
import { analytics } from "./analytics.ts";
import { assets } from "./assets.ts";
import { auth } from "./auth.ts";
import { autoEdit } from "./autoEdit.ts";
import { brand } from "./brand.ts";
import { common } from "./common.ts";
import { copilot } from "./copilot.ts";
import { editor } from "./editor.ts";
import { home } from "./home.ts";
import { morocco } from "./morocco.ts";
import { project } from "./project.ts";
import { publishing } from "./publishing.ts";
import { schedule } from "./schedule.ts";
import { settings } from "./settings.ts";
import { shell } from "./shell.ts";
import { shorts } from "./shorts.ts";
import { status } from "./status.ts";
import { ui } from "./ui.ts";

export const fr: Messages = { common, shell, auth, settings, home, project, ui, status, editor, assets, autoEdit, shorts, publishing, schedule, brand, analytics, copilot, morocco };
