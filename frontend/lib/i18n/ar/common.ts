import type { Messages } from "../en/index.ts";
import { plural } from "./plural.ts";

export const common: Messages["common"] = {
  loading: "جارٍ التحميل",
  tryAgain: "إعادة المحاولة",
  save: "حفظ",
  saving: "جارٍ الحفظ…",
  saved: "تم الحفظ",
  cancel: "إلغاء",
  somethingWentWrong: "حدث خطأ ما",
  close: "إغلاق",
  email: "البريد الإلكتروني",
  password: "كلمة المرور",
  thatDidNotWork: "لم ينجح ذلك",
  minPasswordLength: (n) =>
    plural(n, {
      zero: "استخدم {n} حرف على الأقل.",
      one: "استخدم حرفًا واحدًا على الأقل.",
      two: "استخدم حرفين على الأقل.",
      few: "استخدم {n} أحرف على الأقل.",
      many: "استخدم {n} حرفًا على الأقل.",
      other: "استخدم {n} حرف على الأقل.",
    }),
  network: {
    unreachable: "تعذّر الوصول إلى الخادم. تحقّق من اتصالك وأعد المحاولة.",
    uploadCancelled: "أُلغي الرفع.",
    unexpectedSignIn: "عنوان تسجيل دخول غير متوقع.",
    failed: "حدث خطأ ما.",
  },
};
