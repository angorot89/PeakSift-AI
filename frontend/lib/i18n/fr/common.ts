import type { Messages } from "../en/index.ts";

export const common: Messages["common"] = {
  loading: "Chargement",
  tryAgain: "Réessayer",
  save: "Enregistrer",
  saving: "Enregistrement…",
  saved: "Enregistré",
  cancel: "Annuler",
  somethingWentWrong: "Une erreur s’est produite",
  close: "Fermer",
  email: "E-mail",
  password: "Mot de passe",
  thatDidNotWork: "Cela n’a pas fonctionné",
  minPasswordLength: (n) => `Utilisez au moins ${n} caractères.`,
};
