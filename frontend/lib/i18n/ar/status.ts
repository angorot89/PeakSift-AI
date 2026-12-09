import type { Messages } from "../en/index.ts";

export const status: Messages["status"] = {
  waiting: "في الانتظار",
  processing: "قيد المعالجة",
  preparingAudio: "جارٍ تجهيز الصوت",
  transcribing: "جارٍ تفريغ النص",
  readingTranscript: "جارٍ قراءة النص المفرَّغ",
  findingMoments: "جارٍ البحث عن اللحظات",
  checking: "جارٍ التحقق",
  ranking: "جارٍ الترتيب",
  rendering: "جارٍ الإخراج",
  updating: "جارٍ التحديث",
  ready: "جاهز",
  needsAttention: "يحتاج إلى مراجعة",
};
