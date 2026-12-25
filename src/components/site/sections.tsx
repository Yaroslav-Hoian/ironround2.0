import { Link } from "@tanstack/react-router";
import { ArrowRight, Clock, Instagram, MapPin, Phone, Send, Star } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { WhatsAppIcon } from "@/components/icons/WhatsAppIcon";
import { PunchCounter } from "@/components/site/PunchCounter";
import { Reveal } from "@/components/site/Reveal";
import { Tilt } from "@/components/site/Tilt";
import { cn } from "@/lib/utils";
import cageImg from "@/assets/cage.webp";
import cage2Img from "@/assets/cage2.webp";
import coachImg from "@/assets/coach-portrait.webp";
import glovesImg from "@/assets/gloves.webp";
import group1Img from "@/assets/group1.webp";
import groupFullImg from "@/assets/group-full.webp";
import gymImg from "@/assets/gym-interior.webp";
import individualImg from "@/assets/individual.webp";
import mittsImg from "@/assets/mitts.webp";
import ringImg from "@/assets/ring.webp";
import ring2Img from "@/assets/ring2.webp";

const MAP_URL = "https://www.google.com/maps/search/?api=1&query=вул.+Й.+Сліпого+4Б,+Коломия";

function SectionTitle({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <h2 className={cn("text-display text-[clamp(3.25rem,10vw,7rem)]", className)}>{children}</h2>
  );
}

/* --------------------------------- coach --------------------------------- */

export function AboutSection() {
  return (
    <section id="about" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl items-end gap-10 px-5 lg:grid-cols-[5fr_6fr] lg:gap-16 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-xl">
            <img
              src={coachImg}
              alt="Тренер з боксу Арсен Дмитрук у залі"
              loading="lazy"
              width={896}
              height={1195}
              className="scroll-zoom-img aspect-[4/5] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-background to-transparent px-6 pt-24 pb-6">
              <div className="score text-7xl">
                <PunchCounter target={1000} suffix="+" />
              </div>
              <div className="mt-1 text-sm text-foreground/80">проведених тренувань</div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <SectionTitle>Арсен Дмитрук</SectionTitle>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-foreground/85">
            Майстер спорту з боксу. Понад 10 років працюю з людьми різного рівня — від тих, хто
            вперше бере рукавиці, до аматорських бійців перед стартами.
          </p>
          <ul className="mt-8 divide-y divide-border border-y border-border">
            {[
              "Сертифікат тренера НФБУ, категорія B",
              "Спеціалізація: техніка удару, робота ніг, координація",
              "Індивідуальні програми з контролем прогресу",
              "Понад 100 клієнтів з різним рівнем підготовки",
            ].map((item) => (
              <li key={item} className="py-4 text-base font-medium">
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------- services ------------------------------- */

const tickets = [
  {
    title: "Індивідуальне",
    image: mittsImg,
    alt: "Двоє боксерів відпрацьовують удари біля рингу",
    points: [
      "Персональна програма",
      "Робота над технікою",
      "Фізична підготовка",
      "Контроль прогресу",
    ],
    price: "450 ₴",
  },
  {
    title: "Групове",
    image: group1Img,
    alt: "Тренер показує групі роботу в шоломах",
    points: ["Група від 4 осіб", "Школа боксу", "Кросфіт", "Робота в парах"],
    price: "350 ₴",
  },
];

export function ServicesSection() {
  return (
    <section id="services" className="scroll-mt-20 bg-card/50 py-20 md:py-28">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <Reveal>
          <SectionTitle>Обери свій кут</SectionTitle>
          <p className="mt-5 max-w-xl text-muted-foreground sm:text-lg">
            Обери формат, який відповідає твоїй меті. Бронювання займає кілька кроків онлайн.
          </p>
        </Reveal>

        <div className="mt-12 grid grid-cols-1 gap-5 lg:grid-cols-2">
          {tickets.map((ticket, i) => (
            <Reveal key={ticket.title} delay={i * 100}>
              <Tilt>
                <article className="group relative isolate flex min-h-[34rem] flex-col justify-end overflow-hidden rounded-xl p-6 sm:p-8">
                  <img
                    src={ticket.image}
                    alt={ticket.alt}
                    loading="lazy"
                    className="absolute inset-0 -z-10 size-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/70 via-45% to-transparent" />
                  <h3 className="text-display text-[clamp(2.5rem,12.5vw,4.5rem)]">
                    {ticket.title}
                  </h3>
                  <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-2 text-sm text-foreground/85 sm:text-base">
                    {ticket.points.map((point) => (
                      <li key={point}>{point}</li>
                    ))}
                  </ul>
                  <div className="mt-7 flex flex-wrap items-end justify-between gap-4 border-t border-foreground/20 pt-5">
                    <div>
                      <span className="score text-6xl text-primary">{ticket.price}</span>
                      <span className="ml-2 text-sm text-foreground/75">/ заняття</span>
                    </div>
                    <Button size="lg" asChild>
                      <Link to="/auth" search={{ mode: "register" }}>
                        Забронювати
                      </Link>
                    </Button>
                  </div>
                </article>
              </Tilt>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-5">
          <div className="flex flex-col gap-5 rounded-xl border border-border p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-display text-4xl">Онлайн — скоро</h3>
              <p className="mt-3 max-w-xl text-sm text-muted-foreground sm:text-base">
                Відеозв'язок, програма для дому та розбір техніки за відео. Формат у розробці.
              </p>
            </div>
            <Button variant="outline" size="lg" asChild>
              <a href="https://t.me/dmsenya" target="_blank" rel="noopener noreferrer">
                <Send /> Запитати про запуск
              </a>
            </Button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* --------------------------------- steps --------------------------------- */

const steps = [
  { title: "Обираєш дату", text: "Відкрий календар і подивись вільні години." },
  { title: "Бронюєш тренування", text: "Обери формат — індивідуальне чи групове." },
  { title: "Приходиш на заняття", text: "Тренер веде тебе за структурованою програмою." },
  { title: "Відстежуєш прогрес", text: "Уся статистика зберігається у твоєму кабінеті." },
];

export function ProcessSection() {
  return (
    <section className="py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <Reveal className="lg:sticky lg:top-32 lg:self-start">
          <SectionTitle>Чотири кроки до першого тренування</SectionTitle>
        </Reveal>
        <ol className="relative pl-20 sm:pl-28">
          <span aria-hidden className="absolute top-2 bottom-2 left-6 w-1 bg-secondary sm:left-9" />
          <span
            aria-hidden
            className="draw-line absolute top-2 bottom-2 left-6 w-1 bg-primary sm:left-9"
          />
          {steps.map((step, i) => (
            <li key={step.title} className="relative py-8 first:pt-0 last:pb-0 md:py-12">
              <Reveal>
                <span className="score absolute top-1/2 -left-20 flex size-13 -translate-y-1/2 items-center justify-center rounded-md bg-background text-4xl text-primary ring-4 ring-primary sm:-left-28 sm:size-19 sm:text-6xl">
                  {i + 1}
                </span>
                <h3 className="text-display text-4xl sm:text-5xl">{step.title}</h3>
                <p className="mt-3 text-muted-foreground sm:text-lg">{step.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------------ testimonials ----------------------------- */

const testimonials = [
  {
    name: "Олександр М.",
    text: "За чотири місяці змінилася не тільки техніка, а й форма. Тренер тримає темп і не дає халтурити.",
    rating: 5,
  },
  {
    name: "Андрій К.",
    text: "Прийшов без жодного досвіду. Пояснює спокійно й детально, тепер бокс — моя головна розрядка.",
    rating: 5,
  },
  {
    name: "Дмитро В.",
    text: "Готувався до аматорського турніру. Програма була чітко під мою вагу й задачі. Виграв два бої.",
    rating: 5,
  },
  {
    name: "Володимир Л.",
    text: "Зручно, що всі тренування й прогрес видно в кабінеті. Бронюю заняття за пів хвилини.",
    rating: 5,
  },
];

export function TestimonialsSection() {
  return (
    <section className="bg-card/50 py-20 md:py-28">
      <div className="mx-auto max-w-7xl lg:px-8">
        <Reveal className="px-5 lg:px-0">
          <SectionTitle>Що кажуть клієнти</SectionTitle>
        </Reveal>
        <div className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 md:grid md:grid-cols-2 md:gap-x-14 md:gap-y-4 md:overflow-visible lg:px-0">
          {testimonials.map((t) => (
            <Reveal key={t.name} className="w-[84%] shrink-0 snap-center md:w-auto">
              <figure className="flex h-full flex-col justify-between rounded-xl bg-background p-6 md:rounded-none md:border-t md:border-border md:bg-transparent md:px-0 md:py-8">
                <blockquote className="text-lg leading-relaxed font-medium sm:text-xl">
                  {t.text}
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-4 text-sm text-muted-foreground">
                  {t.name}
                  <span className="flex gap-0.5" role="img" aria-label={`Оцінка ${t.rating} з 5`}>
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="size-3.5 fill-primary text-primary" />
                    ))}
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- photos -------------------------------- */

type Photo = [src: string, alt: string, ratio: string];
const photoRows: Photo[][] = [
  [
    [ringImg, "Ринг із білими канатами", "4/3"],
    [groupFullImg, "Тренер ставить захист учневі в шоломі", "3/4"],
    [cageImg, "Октагон у залі", "4/3"],
    [individualImg, "Робота один на один у ринзі", "3/4"],
    [gymImg, "Ряд боксерських мішків", "4/3"],
  ],
  [
    [glovesImg, "Двоє боксерів після спарингу", "3/4"],
    [ring2Img, "Кут рингу зблизька", "4/3"],
    [mittsImg, "Відпрацювання ударів у парі", "7/8"],
    [cage2Img, "Просторий зал з октагоном", "4/3"],
    [group1Img, "Групове заняття", "5/4"],
  ],
];

export function GallerySection() {
  return (
    <section className="overflow-hidden py-20 md:py-28">
      <Reveal className="mx-auto max-w-7xl px-5 lg:px-8">
        <SectionTitle>Атмосфера залу</SectionTitle>
      </Reveal>
      <div className="mt-12 space-y-4">
        {photoRows.map((row, i) => (
          <div
            key={i}
            className={cn("photo-strip no-scrollbar overflow-x-auto", i === 1 && "is-reverse")}
          >
            <div className="flex gap-4 px-5">
              {row.map(([src, alt, ratio]) => (
                <img
                  key={src}
                  src={src}
                  alt={alt}
                  loading="lazy"
                  style={{ aspectRatio: ratio }}
                  className="h-60 max-w-none shrink-0 rounded-lg object-cover sm:h-80 lg:h-[24rem]"
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ----------------------------------- faq --------------------------------- */

const faq = [
  [
    "Що взяти на перше тренування?",
    "Спортивну форму, кросівки та воду. Рукавиці та шолом на перші заняття надаємо в залі.",
  ],
  [
    "З якого віку можна займатися?",
    "Дітям — від 7 років (ОФП та техніка без жорстких спарингів). Дорослим — без обмежень.",
  ],
  [
    "Спаринги обов'язкові? Боюсь травмувати обличчя.",
    "Ні, спаринги тільки за бажанням. Можна тренуватися без контакту: на мішках, лапах та для фітнесу.",
  ],
  [
    "Чи підходить бокс для дівчат?",
    "Так! Це один із найкращих способів спалити калорії, покращити фізичну форму та зняти стрес.",
  ],
  [
    "Якщо я ніколи не займався спортом?",
    'Нічого страшного. Навантаження підбирається індивідуально, навчимо всього "з нуля".',
  ],
  [
    "Групові чи персональні тренування?",
    "Персональні — для швидкого прогресу та гнучкого графіка. Групові — для мотивації та доступнішої ціни.",
  ],
  [
    "Скільки разів на тиждень тренуватися?",
    "Оптимально — 2–3 рази на тиждень для стабільного прогресу та відновлення.",
  ],
] as const;

export function FaqSection() {
  return (
    <section className="bg-card/50 py-20 md:py-28">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 lg:grid-cols-[2fr_3fr] lg:gap-16 lg:px-8">
        <Reveal>
          <SectionTitle>Часті запитання</SectionTitle>
        </Reveal>
        <Reveal delay={100}>
          <Accordion type="single" collapsible className="border-t border-border">
            {faq.map(([question, answer], index) => (
              <AccordionItem key={question} value={`faq-${index}`}>
                <AccordionTrigger className="gap-4 py-5 text-base font-semibold transition-colors hover:text-primary data-[state=open]:text-primary sm:text-lg">
                  {question}
                </AccordionTrigger>
                <AccordionContent className="max-w-2xl pb-6 text-base leading-relaxed text-muted-foreground">
                  {answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------- contacts ------------------------------- */

const contacts = [
  { icon: Phone, label: "Телефон", value: "+380 (93) 233 62 42", href: "tel:+380932336242" },
  { icon: Send, label: "Telegram", value: "t.me/dmsenya", href: "https://t.me/dmsenya" },
  { icon: WhatsAppIcon, label: "WhatsApp", value: "Написати", href: "https://wa.me/380932336242" },
  {
    icon: Instagram,
    label: "Instagram",
    value: "@senya.dm",
    href: "https://instagram.com/senya.dm",
  },
];

export function ContactSection() {
  return (
    <section id="contacts" className="relative isolate scroll-mt-16 overflow-hidden py-24 md:py-32">
      <img
        src={gymImg}
        alt=""
        loading="lazy"
        className="absolute inset-0 -z-10 size-full object-cover opacity-30"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-background via-background/70 to-background" />
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <Reveal>
          <h2 className="text-display text-[clamp(4rem,15vw,11rem)]">Готовий почати?</h2>
          <p className="mt-6 max-w-xl text-lg text-foreground/85">
            Перше тренування — це діагностика рівня та побудова плану. Обирай зручний час просто
            зараз.
          </p>
          <Button size="lg" className="mt-8" asChild>
            <Link to="/auth" search={{ mode: "register" }}>
              Забронювати тренування <ArrowRight />
            </Link>
          </Button>
        </Reveal>

        <div className="mt-16 grid gap-5 lg:grid-cols-2">
          <Reveal>
            <a
              href={MAP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex h-full flex-col justify-between gap-8 rounded-xl bg-primary p-6 text-primary-foreground transition-colors hover:bg-primary/90 sm:p-8"
            >
              <MapPin className="size-8" />
              <span>
                <span className="text-display block text-4xl sm:text-5xl">вул. Й. Сліпого 4Б</span>
                <span className="mt-3 block font-medium">
                  Коломия, фітнес-центр «Кляштор», 3 поверх
                </span>
              </span>
              <span className="flex items-center gap-2 text-sm font-semibold">
                Прокласти маршрут <ArrowRight className="size-4" />
              </span>
            </a>
          </Reveal>
          <Reveal delay={100}>
            <div className="h-full rounded-xl bg-card/90 p-2 backdrop-blur">
              <div className="flex items-start gap-4 p-4">
                <Clock className="mt-1 size-5 shrink-0 text-primary" />
                <dl className="grid flex-1 grid-cols-2 gap-4">
                  <div>
                    <dt className="text-sm text-muted-foreground">Пн–Пт</dt>
                    <dd className="font-semibold">17:30–20:30</dd>
                  </div>
                  <div>
                    <dt className="text-sm text-muted-foreground">Сб–Нд</dt>
                    <dd className="font-semibold">09:30–13:00</dd>
                  </div>
                </dl>
              </div>
              {contacts.map((c) => (
                <a
                  key={c.label}
                  href={c.href}
                  {...(c.href.startsWith("http")
                    ? { target: "_blank", rel: "noopener noreferrer" }
                    : {})}
                  className="contact-card flex items-center gap-4 rounded-lg p-4 transition-colors hover:bg-secondary"
                >
                  <c.icon className="contact-icon size-5 shrink-0 text-primary" />
                  <span className="text-sm text-muted-foreground">{c.label}</span>
                  <span className="ml-auto font-semibold">{c.value}</span>
                </a>
              ))}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
