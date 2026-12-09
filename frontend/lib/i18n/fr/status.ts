import type { Messages } from "../en/index.ts";

export const status: Messages["status"] = {
  waiting: "En attente",
  processing: "En cours",
  preparingAudio: "Préparation de l’audio",
  transcribing: "Transcription",
  readingTranscript: "Lecture de la transcription",
  findingMoments: "Recherche des moments",
  checking: "Vérification",
  ranking: "Classement",
  rendering: "Rendu",
  updating: "Mise à jour",
  ready: "Prêt",
  needsAttention: "À vérifier",
};
