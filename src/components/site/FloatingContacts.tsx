import { useState } from "react";
import { Instagram, MessageCircle, Send, X } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { cn } from "@/lib/utils";

const links = [
  { href: "https://t.me/dmsenya", label: "Написати в Telegram", icon: Send },
  { href: "https://wa.me/380932336242", label: "Написати в WhatsApp", icon: WhatsAppIcon },
  { href: "https://instagram.com/senya.dm", label: "Написати в Instagram", icon: Instagram },
];

/** One round button in the corner; it unfolds into the messengers. */
export function FloatingContacts() {
  const [open, setOpen] = useState(false);
  return (
    <div className="fixed right-4 bottom-5 z-40 flex flex-col items-center gap-3 sm:right-5">
      {open &&
        links.map((link, i) => (
          <a
            key={link.href}
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={link.label}
            style={{ animationDelay: `${(links.length - i) * 40}ms` }}
            className="pop-in flex size-12 items-center justify-center rounded-full border border-primary bg-background text-foreground transition-colors hover:bg-primary hover:text-primary-foreground"
          >
            <link.icon className="size-5" />
          </a>
        ))}
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? "Сховати месенджери" : "Написати тренеру"}
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "flex size-13 cursor-pointer items-center justify-center rounded-full shadow-elevated transition-colors",
          open ? "bg-secondary text-foreground" : "bg-primary text-primary-foreground",
        )}
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
      </button>
    </div>
  );
}
