"use client";

import { useSearchParams } from "next/navigation";
import { InlineAlert } from "@/components/ui/inline-alert";

/** After Settings → Delete account: say it is done (nothing else is read from the address). */
export function AccountDeletedNotice() {
  const params = useSearchParams();
  if (params.get("account") !== "deleted") return null;
  return (
    <div className="mb-5">
      <InlineAlert tone="info" title="Your account was deleted">
        Your projects, files and connections are gone. You can create a new account at any time.
      </InlineAlert>
    </div>
  );
}
