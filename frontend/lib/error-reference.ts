/** The reference the server logged an error under, when it has one (never the message). */
export function errorReference(error: unknown): string | null {
  if (error instanceof Error && "digest" in error && typeof error.digest === "string" && error.digest) return error.digest;
  return null;
}
