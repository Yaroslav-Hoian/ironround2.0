import { Instagram, Send } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";

export function FloatingContacts() {
  return (
    <div className="fixed right-5 top-1/2 z-50 flex -translate-y-1/2 flex-col gap-3">
      <a
        href="https://t.me/dmsenya"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Написати в Telegram"
        className="flex size-12 items-center justify-center rounded-full border border-primary bg-black/40 text-white backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-black/60"
      >
        <Send className="size-5" />
      </a>
      <a
        href="https://wa.me/380932336242"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Написати в WhatsApp"
        className="flex size-12 items-center justify-center rounded-full border border-primary bg-black/40 text-white backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-black/60"
      >
        <WhatsAppIcon className="size-5.5" />
      </a>
      <a
        href="https://instagram.com/senya.dm"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Написати в Instagram"
        className="flex size-12 items-center justify-center rounded-full border border-primary bg-black/40 text-white backdrop-blur-md transition-all duration-300 hover:scale-110 hover:bg-black/60"
      >
        <Instagram className="size-5" />
      </a>
    </div>
  );
}
