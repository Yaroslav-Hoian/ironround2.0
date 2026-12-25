export const PHONE_PLACEHOLDER = "+380 (67) 123 45 67";
export const PHONE_HINT = "Формат: +380 (XX) XXX XX XX";

export const phoneDigits = (value: string) => {
  let d = value.replace(/\D/g, "");
  if (d.startsWith("380")) d = d.slice(3);
  else if (d.startsWith("80")) d = d.slice(2);
  else if (d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 9);
};

/** "671234567" → "(67) 123 45 67", also for unfinished numbers. */
export function formatNational(digits: string): string {
  if (digits.length === 0) return "";
  if (digits.length < 3) return `(${digits}`;
  const groups = [digits.slice(2, 5), digits.slice(5, 7), digits.slice(7, 9)].filter(Boolean);
  return `(${digits.slice(0, 2)}) ${groups.join(" ")}`;
}

/** Digits from a field that shows only the part after +380. Understands a pasted full number. */
export function typedNationalDigits(value: string): string {
  let d = value.replace(/\D/g, "");
  if (d.length > 9 && d.startsWith("380")) d = d.slice(3);
  else if (d.length > 9 && d.startsWith("80")) d = d.slice(2);
  // Ukrainian codes never start with 0, so "067…" means "67…".
  return d.replace(/^0+/, "").slice(0, 9);
}

export function formatPhone(value: string): string {
  const national = formatNational(phoneDigits(value));
  return national && `+380 ${national}`;
}

export const isValidPhone = (value: string) => phoneDigits(value).length === 9;

export const normalizePhone = (value: string) =>
  isValidPhone(value) ? `+380${phoneDigits(value)}` : "";

export const telHref = (value: string) => `tel:+380${phoneDigits(value)}`;
