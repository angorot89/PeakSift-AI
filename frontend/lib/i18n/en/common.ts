// Words used across the interface.
export const common = {
  loading: "Loading",
  tryAgain: "Try again",
  save: "Save",
  saving: "Saving…",
  saved: "Saved",
  cancel: "Cancel",
  somethingWentWrong: "Something went wrong",
  close: "Close",
  email: "Email",
  password: "Password",
  thatDidNotWork: "That did not work",
  minPasswordLength: (n: number) => `Use at least ${n} characters.`,
  // Said by the browser itself, when there is no answer from the server to show.
  network: {
    unreachable: "Could not reach the server. Check your connection and try again.",
    uploadCancelled: "Upload cancelled.",
    unexpectedSignIn: "Unexpected sign-in address.",
    failed: "Something went wrong.",
  },
};
