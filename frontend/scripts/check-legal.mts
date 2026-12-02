/** Refuses a production build of the site while the legal pages would still show placeholders.
 * Run by deploy/frontend.Dockerfile when LEGAL_REQUIRED=true (the production Compose file sets
 * it):  node --experimental-strip-types scripts/check-legal.mts
 * It names the missing settings only, never their values. */
import { legalFrom } from "../lib/legal.ts";

const legal = legalFrom(process.env);
if (legal.missing.length) {
  console.error(
    `The Terms of Service and the Privacy Policy need these settings before a production build: ${legal.missing.join(", ")}. ` +
      "Set them in deploy/.env (see docs/launch-readiness.md).",
  );
  process.exit(1);
}
console.log(legal.reviewed ? "Legal details complete; reviewed." : "Legal details complete; the pages still say they await legal review (LEGAL_REVIEWED).");
