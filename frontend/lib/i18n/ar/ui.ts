import type { Messages } from "../en/index.ts";
import { plural } from "./plural.ts";

export const ui: Messages["ui"] = {
  switch: { on: "مفعّل", off: "متوقف" },
  toast: { dismiss: "إغلاق", notifications: "الإشعارات" },
  toolTabs: { on: " (مستخدَم)", attention: " (يحتاج إلى مراجعة)" },
  momentStrip: { illustration: "تسجيل مدته 45 دقيقة (رسم توضيحي)" },
  shellSearch: "ابحث أو اسأل PeakSift…",
  errorView: {
    documentTitle: "حدث خطأ ما — PeakSift AI",
    title: "توقفت هذه الصفحة عن العمل",
    textHome:
      "حدث خطأ ما أثناء عرضها. أعد المحاولة؛ وإذا تكرر ذلك، فارجع إلى الرئيسية وافتحها من هناك.",
    textHomePage:
      "حدث خطأ ما أثناء عرضها. أعد المحاولة؛ وإذا تكرر ذلك، فارجع إلى الصفحة الرئيسية وافتحها من هناك.",
    home: "الرئيسية",
    homePage: "الصفحة الرئيسية",
    reference: (reference) => `المرجع لدى الدعم: ${reference}`,
  },
  ago: {
    justNow: "الآن",
    minutes: (n) =>
      plural(n, {
        zero: "منذ {n} دقيقة",
        one: "منذ دقيقة",
        two: "منذ دقيقتين",
        few: "منذ {n} دقائق",
        many: "منذ {n} دقيقة",
        other: "منذ {n} دقيقة",
      }),
    hours: (n) =>
      plural(n, {
        zero: "منذ {n} ساعة",
        one: "منذ ساعة",
        two: "منذ ساعتين",
        few: "منذ {n} ساعات",
        many: "منذ {n} ساعة",
        other: "منذ {n} ساعة",
      }),
    yesterday: "أمس",
    days: (n) =>
      plural(n, {
        zero: "منذ {n} يوم",
        one: "منذ يوم",
        two: "منذ يومين",
        few: "منذ {n} أيام",
        many: "منذ {n} يومًا",
        other: "منذ {n} يوم",
      }),
  },
  version: (number, count) => `النسخة ${number} من ${count}`,
};
