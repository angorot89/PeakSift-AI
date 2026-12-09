import type { Messages } from "../en/index.ts";

export const ui: Messages["ui"] = {
  switch: { on: "Activé", off: "Désactivé" },
  toast: { dismiss: "Fermer", notifications: "Notifications" },
  toolTabs: { on: " (utilisé)", attention: " (à vérifier)" },
  momentStrip: { illustration: "Un enregistrement de 45 minutes (illustration)" },
  shellSearch: "Rechercher ou demander à PeakSift…",
  errorView: {
    documentTitle: "Un problème est survenu — PeakSift AI",
    title: "Cette page a cessé de fonctionner",
    textHome:
      "Un problème est survenu pendant son affichage. Réessayez ; si cela se reproduit, revenez à l’Accueil et ouvrez-la depuis là.",
    textHomePage:
      "Un problème est survenu pendant son affichage. Réessayez ; si cela se reproduit, revenez à la page d’accueil et ouvrez-la depuis là.",
    home: "Accueil",
    homePage: "Page d’accueil",
    reference: (reference) => `Référence pour l’assistance : ${reference}`,
  },
  ago: {
    justNow: "à l’instant",
    minutes: (n) => `il y a ${n} min`,
    hours: (n) => `il y a ${n} h`,
    yesterday: "hier",
    days: (n) => `il y a ${n} jours`,
  },
  version: (number, count) => `version ${number} sur ${count}`,
};
