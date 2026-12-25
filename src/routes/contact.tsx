import { createFileRoute, Link } from "@tanstack/react-router";
import { Clock, Instagram, MapPin, Phone, Send } from "lucide-react";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/site/Reveal";
import gymImg from "@/assets/gym-interior.jpeg";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Контакти та адреса залу — IRON ROUND" },
      {
        name: "description",
        content:
          "Адреса боксерської студії IRON ROUND у Коломиї, графік роботи, телефон, Instagram і Telegram для запису.",
      },
      { property: "og:title", content: "Контакти — IRON ROUND" },
      {
        property: "og:description",
        content: "Як знайти зал, коли ми працюємо та як записатися на тренування.",
      },
    ],
  }),
  component: ContactPage,
});

const contacts = [
  {
    icon: MapPin,
    label: "Адреса",
    value: "вул. Й. Сліпого 4Б, Коломия (фітнес-центр «Кляштор», 3 поверх)",
    href: "https://www.google.com/maps/search/?api=1&query=вул.+Й.+Сліпого+4Б,+Коломия",
  },
  {
    icon: Phone,
    label: "Телефон",
    value: "+380 (93) 233 62 42",
    href: "tel:+380932336242",
  },
  {
    icon: Instagram,
    label: "Instagram",
    value: "@senya.dm",
    href: "https://instagram.com/senya.dm",
  },
  {
    icon: Send,
    label: "Telegram",
    value: "t.me/dmsenya",
    href: "https://t.me/dmsenya",
  },
  {
    icon: WhatsAppIcon,
    label: "WhatsApp",
    value: "+380 (93) 233 62 42",
    href: "https://wa.me/380932336242",
  },
  {
    icon: Clock,
    label: "Графік",
    value: "Пн–Пт 17:30–20:30 · Сб-Нд 09:30–13:00",
    href: null,
  },
];

function ContactPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="pt-24">
        <section className="mx-auto max-w-7xl px-5 py-16 lg:px-8">
          <h1 className="text-display text-4xl sm:text-5xl">Контакти</h1>
          <p className="mt-4 max-w-xl text-muted-foreground">
            Найшвидший спосіб почати — забронювати тренування онлайн. Якщо є питання, напиши в
            Telegram або зателефонуй.
          </p>

          <div className="mt-12 grid gap-10 lg:grid-cols-2">
            <div>
              <ul className="space-y-5">
                {contacts.map((c, i) =>
                  c.href ? (
                    <Reveal key={c.label} delay={i * 90}>
                      <li>
                        <a
                          href={c.href}
                          target={c.href.startsWith("http") ? "_blank" : undefined}
                          rel={c.href.startsWith("http") ? "noopener noreferrer" : undefined}
                          className="contact-card surface flex items-start gap-4 p-5 transition-colors hover:border-primary/50"
                        >
                          <c.icon className="contact-icon mt-0.5 size-5 shrink-0 text-primary" />
                          <div>
                            <div className="text-xs tracking-wide text-muted-foreground uppercase">
                              {c.label}
                            </div>
                            <div className="mt-1 text-base">{c.value}</div>
                          </div>
                        </a>
                      </li>
                    </Reveal>
                  ) : (
                    <Reveal key={c.label} delay={i * 90}>
                      <li className="contact-card surface flex items-start gap-4 p-5">
                        <c.icon className="contact-icon mt-0.5 size-5 shrink-0 text-primary" />
                        <div>
                          <div className="text-xs tracking-wide text-muted-foreground uppercase">
                            {c.label}
                          </div>
                          <div className="mt-1 text-base">{c.value}</div>
                        </div>
                      </li>
                    </Reveal>
                  ),
                )}
              </ul>
              <Reveal delay={contacts.length * 90}>
                <Button
                  size="lg"
                  className="mt-8 w-full sm:w-auto transition-all duration-300 hover:scale-110"
                  asChild
                >
                  <Link to="/auth" search={{ mode: "register" }}>
                    Забронювати тренування
                  </Link>
                </Button>
              </Reveal>
            </div>

            <Reveal delay={120}>
              <div className="h-full overflow-hidden rounded-2xl">
                <img
                  src={gymImg}
                  alt="Боксерський зал IRON ROUND"
                  loading="lazy"
                  width={1200}
                  height={900}
                  className="scroll-zoom-img h-full w-full object-cover"
                />
              </div>
            </Reveal>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
