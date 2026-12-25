export const PHONE_PLACEHOLDER = "+380 (67) 123 45 67";
export const PHONE_HINT = "Формат: +380 (XX) XXX XX XX";

export const phoneDigits = (value: string) => {
  let d = value.replace(/\D/g, "");
  if (d.startsWith("380")) d = d.slice(3);
  else if (d.startsWith("80")) d = d.slice(2);
  else if (d.startsWith("0")) d = d.slice(1);
  return d.slice(0, 9);
};

export function formatPhone(value: string): string {
  const d = phoneDigits(value);
  if (value === "" || (d.length === 0 && !value.includes("380"))) return "";
  if (d.length === 0) return "+380";
  let out = "+380 (" + d.slice(0, 2);
  if (d.length < 2) return out;
  out += ")";
  if (d.length > 2) out += " " + d.slice(2, 5);
  if (d.length > 5) out += " " + d.slice(5, 7);
  if (d.length > 7) out += " " + d.slice(7, 9);
  return out;
}

export const isValidPhone = (value: string) => phoneDigits(value).length === 9;

export const normalizePhone = (value: string) =>
  isValidPhone(value) ? `+380${phoneDigits(value)}` : "";

export const telHref = (value: string) => `tel:+380${phoneDigits(value)}`;
