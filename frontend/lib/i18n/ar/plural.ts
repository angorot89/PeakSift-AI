// Arabic counts have six forms (CLDR): zero (0), one (1), two (2), few (3–10), many (11–99) and
// other (100, 101, 102…; the hundreds). Each form is a template where {n} is the number.
export type ArabicForms = { zero: string; one: string; two: string; few: string; many: string; other: string };

export function arabicForm(n: number): keyof ArabicForms {
  if (!Number.isInteger(n)) return "other";
  if (n === 0) return "zero";
  if (n === 1) return "one";
  if (n === 2) return "two";
  const tail = Math.abs(n) % 100;
  if (tail >= 3 && tail <= 10) return "few";
  if (tail >= 11 && tail <= 99) return "many";
  return "other";
}

/** "3 لحظات", "11 لحظة", "لحظة واحدة"… from the six forms. */
export function plural(n: number, forms: ArabicForms): string {
  return forms[arabicForm(n)].replaceAll("{n}", String(n));
}
