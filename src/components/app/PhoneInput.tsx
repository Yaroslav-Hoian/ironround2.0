import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { formatNational, formatPhone, phoneDigits, typedNationalDigits } from "@/lib/phone";
import { cn } from "@/lib/utils";

type Props = Omit<ComponentProps<typeof Input>, "value" | "onChange"> & {
  /** Full number, "+380 (67) 123 45 67", or an empty string. */
  value: string;
  onValueChange: (value: string) => void;
};

const countDigits = (text: string) => text.replace(/\D/g, "").length;

/**
 * "+380" is a fixed label, so it can never be half-erased. The field itself
 * holds only the part the person types.
 */
export function PhoneInput({ value, onValueChange, className, placeholder, ...props }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const digits = phoneDigits(value);
  const shown = formatNational(digits);

  // Formatting moves characters around; put the cursor back after the same digit.
  useLayoutEffect(() => {
    const wanted = caret.current;
    caret.current = null;
    if (wanted === null || !input.current) return;
    let position = 0;
    for (let seen = 0; position < shown.length && seen < wanted; position += 1) {
      if (/\d/.test(shown[position] ?? "")) seen += 1;
    }
    if (wanted >= digits.length) position = shown.length;
    input.current.setSelectionRange(position, position);
  });

  const change = (next: string, digitsBeforeCaret: number) => {
    caret.current = Math.min(digitsBeforeCaret, next.length);
    onValueChange(next ? formatPhone(`+380${next}`) : "");
  };

  return (
    <div className={cn("relative", className)}>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-base text-muted-foreground md:text-sm"
      >
        +380
      </span>
      <Input
        {...props}
        ref={input}
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        className="pl-14"
        placeholder={placeholder?.replace(/^\+380\s*/, "")}
        value={shown}
        onChange={(event) => {
          const raw = event.target.value;
          const next = typedNationalDigits(raw);
          const before = countDigits(raw.slice(0, event.target.selectionStart ?? raw.length));
          // A pasted "+380…" or a leading 0 is dropped, so the cursor shifts with it.
          change(next, Math.max(0, before - Math.max(0, countDigits(raw) - next.length)));
        }}
        onKeyDown={(event) => {
          props.onKeyDown?.(event);
          const { selectionStart, selectionEnd } = event.currentTarget;
          if (event.key !== "Backspace" || selectionStart === null) return;
          if (selectionStart !== selectionEnd || selectionStart === 0) return;
          if (/\d/.test(shown[selectionStart - 1] ?? "")) return;
          // Backspace next to a bracket or a space removes the digit before it.
          event.preventDefault();
          const before = countDigits(shown.slice(0, selectionStart));
          if (before > 0) change(digits.slice(0, before - 1) + digits.slice(before), before - 1);
        }}
      />
    </div>
  );
}
