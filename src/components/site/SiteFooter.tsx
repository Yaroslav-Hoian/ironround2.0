import { Link } from "@tanstack/react-router";
import { Clock, Instagram, MapPin, Phone, Send } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { FooterMarquee } from "@/components/ui/footerMarquee";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-card/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-14 md:grid-cols-4 lg:px-8">
        <div className="md:col-span-1">
          <div className="logo text-2xl">
            Iron<span className="text-primary">Round</span>
          </div>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
            Персональна боксерська студія. Техніка, фізична підготовка та вимірюваний прогрес для
            кожного клієнта.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Навігація</h3>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground ">
            <li>
              <Link to="/" hash="home" className="hover:text-foreground">
                Головна
              </Link>
            </li>
            <li>
              <Link to="/" hash="about" className="hover:text-foreground">
                Про тренера
              </Link>
            </li>
            <li>
              <Link to="/" hash="services" className="hover:text-foreground">
                Послуги
              </Link>
            </li>
            <li>
              <Link to="/" hash="contacts" className="hover:text-foreground">
                Контакти
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Контакти</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li>
              <a
                href="tel:+380932336242"
                className="flex items-center gap-2 transition-colors hover:text-primary"
              >
                <Phone className="size-4 text-primary" />
                +380 (93) 233 62 42
              </a>
            </li>

            <li>
              <a
                href="https://instagram.com/senya.dm"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 transition-colors hover:text-primary"
              >
                <Instagram className="size-4 text-primary" />
                @senya.dm
              </a>
            </li>

            <li>
              <a
                href="https://t.me/dmsenya"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 transition-colors hover:text-primary"
              >
                <Send className="size-4 text-primary" />
                t.me/dmsenya
              </a>
            </li>
            <li>
              <a
                href="https://wa.me/380932336242"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 transition-colors hover:text-primary"
              >
                <WhatsAppIcon className="size-4.5 text-primary" />
                WhatsApp
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Зал</h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li>
              <a
                href="https://www.google.com/maps/search/?api=1&query=вул.+Й.+Сліпого+4Б,+Коломия"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-2 transition-colors hover:text-primary"
              >
                <MapPin className="mt-0.5 size-4 text-primary" />
                <span>
                  вул. Й. Сліпого 4Б, Коломия <br />
                  (фітнес-центр «Кляштор», 3 поверх)
                </span>
              </a>
            </li>
            <li className="flex items-start gap-2">
              <Clock className="mt-0.5 size-4 text-primary" /> Пн–Пт 17:30–20:30
              <br />
              Сб-Нд 09:30–13:00
            </li>
          </ul>
        </div>
      </div>

      <FooterMarquee />

      <div className="border-t border-border">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-5 text-xs text-muted-foreground md:flex-row md:items-center md:justify-center lg:px-8">
          <span>© {new Date().getFullYear()} IRON ROUND. Усі права захищено.</span>
        </div>
      </div>
    </footer>
  );
}
