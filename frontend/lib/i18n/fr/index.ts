// The French catalog (Morocco's interface language alongside Arabic). Written for review by a
// native speaker before launch; formal "vous".
import type { Messages } from "../en/index.ts";
import { auth } from "./auth.ts";
import { common } from "./common.ts";
import { settings } from "./settings.ts";
import { shell } from "./shell.ts";

export const fr: Messages = { common, shell, auth, settings };
