// Shared interface pieces (dialogs, menus, toasts, empty states, status pills).
export const ui = {
  switch: { on: "On", off: "Off" },
  toast: { dismiss: "Dismiss", notifications: "Notifications" },
  toolTabs: { on: " (in use)", attention: " (needs attention)" },
  momentStrip: { illustration: "A 45-minute recording (illustration)" },
  shellSearch: "Search or ask PeakSift…",
  errorView: {
    documentTitle: "Something went wrong — PeakSift AI",
    title: "This page stopped working",
    textHome: "Something went wrong while showing it. Try again; if it keeps happening, go back Home and open it from there.",
    textHomePage:
      "Something went wrong while showing it. Try again; if it keeps happening, go back to the home page and open it from there.",
    home: "Home",
    homePage: "Home page",
    reference: (reference: string) => `Reference for support: ${reference}`,
  },
  ago: {
    justNow: "just now",
    minutes: (n: number) => `${n} min ago`,
    hours: (n: number) => `${n} h ago`,
    yesterday: "yesterday",
    days: (n: number) => `${n} days ago`,
  },
  /** For screen readers, beside "v11" on a tile. */
  version: (number: number, count: number) => `version ${number} of ${count}`,
};
