import type { PointerEvent, ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Leans a card towards the mouse. Touch screens keep it flat. */
export function Tilt({ children, className }: { children: ReactNode; className?: string }) {
  const lean = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    event.currentTarget.style.setProperty("--ry", `${x * 7}deg`);
    event.currentTarget.style.setProperty("--rx", `${y * -7}deg`);
  };
  const rest = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.style.setProperty("--ry", "0deg");
    event.currentTarget.style.setProperty("--rx", "0deg");
  };
  return (
    <div className={cn("tilt", className)} onPointerMove={lean} onPointerLeave={rest}>
      {children}
    </div>
  );
}
