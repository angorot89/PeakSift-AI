"use client";

import { useSearchParams } from "next/navigation";
import { InlineAlert } from "@/components/ui/inline-alert";
import { loginNotice } from "@/lib/reset-link";

/** The login page's notice after deleting the account or resetting the password (nothing else
 * is read from the address). */
export function LoginNotice() {
  const params = useSearchParams();
  const notice = loginNotice(new URLSearchParams(params.toString()));
  if (!notice) return null;
  return (
    <div className="mb-5">
      <InlineAlert tone="info" title={notice.title}>
        {notice.text}
      </InlineAlert>
    </div>
  );
}
