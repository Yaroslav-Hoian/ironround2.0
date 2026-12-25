import { useLayoutEffect, useRef, type ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { formatPhone, phoneDigits } from "@/lib/phone";

type Props = Omit<ComponentProps<typeof Input>, "value" | "onChange"> & {
  value: string;
  onValueChange: (value: string) => void;
};

export function PhoneInput({ value, onValueChange, onFocus, onBlur, ...props }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const caretDigits = useRef<number | null>(null);

  useLayoutEffect(() => {
    if (caretDigits.current === null || !inputRef.current) return;
    const digitsBefore = caretDigits.current;
    let nationalDigits = 0;
    let position = value.length;
    for (let i = 0; i < value.length; i += 1) {
      if (/\d/.test(value[i] ?? "") && i >= 4) nationalDigits += 1;
      if (nationalDigits >= digitsBefore) {
        position = i + 1;
        break;
      }
    }
    inputRef.current.setSelectionRange(position, position);
    caretDigits.current = null;
  }, [value]);

  return (
    <Input
      {...props}
      ref={inputRef}
      inputMode="tel"
      autoComplete="tel"
      value={value}
      onFocus={(event) => {
        if (!value) onValueChange("+380");
        onFocus?.(event);
      }}
      onBlur={(event) => {
        if (phoneDigits(value).length === 0) onValueChange("");
        onBlur?.(event);
      }}
      onChange={(event) => {
        const cursor = event.target.selectionStart ?? event.target.value.length;
        const nationalBefore = phoneDigits(event.target.value.slice(0, cursor)).length;
        caretDigits.current = nationalBefore;
        onValueChange(formatPhone(event.target.value));
      }}
      onKeyDown={(event) => {
        if (event.key !== "Backspace" || event.currentTarget.selectionStart !== event.currentTarget.selectionEnd) {
          props.onKeyDown?.(event);
          return;
        }
        const cursor = event.currentTarget.selectionStart ?? 0;
        const before = event.currentTarget.value.slice(0, cursor);
        if (cursor > 0 && /\D/.test(before.slice(-1))) {
          event.preventDefault();
          const nationalBefore = phoneDigits(before).length;
          const digits = phoneDigits(value);
          if (nationalBefore > 0) {
            const nextDigits = digits.slice(0, nationalBefore - 1) + digits.slice(nationalBefore);
            caretDigits.current = nationalBefore - 1;
            onValueChange(formatPhone(nextDigits));
          } else {
            onValueChange("");
          }
        }
        props.onKeyDown?.(event);
      }}
    />
  );
}
