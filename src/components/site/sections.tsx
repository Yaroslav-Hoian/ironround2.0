import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CalendarCheck,
  Dumbbell,
  LineChart,
  MapPin,
  Quote,
  Star,
  Target,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { Reveal } from "@/components/site/Reveal";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PunchCounter } from "@/components/site/PunchCounter";
import heroImg from "@/assets/hero-boxer.png";
import cageImg from "@/assets/cage.jpeg";
import cage2Img from "@/assets/cage2.jpeg";
import individualImg from "@/assets/individual.jpeg";
import group1Img from "@/assets/group1.jpeg";
import group2Img from "@/assets/group-full.jpeg";
import ringImg from "@/assets/ring.jpeg";
import coachImg from "@/assets/coach-portrait.jpeg";
import gymImg from "@/assets/gym-interior.jpeg";
import glovesImg from "@/assets/gloves.jpeg";
import mittsImg from "@/assets/mitts.jpeg";

const heroStats = [
  { target: 10, suffix: "+", label: "років досвіду" },
  { target: 1000, suffix: "+", label: "тренувань" },
  { target: 100, suffix: "+", label: "клієнтів" },
];

export function Hero() {
  return (
    <section className="relative min-h-[92vh] overflow-hidden">
      <img
        src={heroImg}
        alt="Боксер під час тренування"
        width={1600}
        height={1200}
        className="absolute inset-0 size-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/60" />

      <div className="relative mx-auto flex min-h-[92vh] max-w-7xl flex-col justify-center px-5 pt-28 pb-16 lg:px-8">
        <div className="rise max-w-2xl">
          <div className="mb-6 flex items-center gap-3">
            <span className="h-px w-12 accent-line" />
            <span className="text-xs tracking-[0.3em] text-primary uppercase">
              Персональний боксерський коучинг
            </span>
          </div>
          <h1 className="text-display text-5xl sm:text-6xl lg:text-7xl">
            Бокс. Дисципліна.
            <br />
            <span className="text-primary">Результат.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Індивідуальні та групові тренування з боксу для тих, хто хоче реального прогресу: чиста
            техніка, продумана фізична підготовка та вимірювані результати кожного місяця.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Button size="lg" className="transition-all duration-300 hover:scale-105" asChild>
              <Link to="/auth" search={{ mode: "register" }}>
                Забронювати тренування <ArrowRight className="ml-1 size-4 " />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="transition-all duration-300 hover:scale-105"
              asChild
            >
              <Link to="/about">Дізнатися більше</Link>
            </Button>
          </div>

          <dl className="mt-14 grid max-w-lg grid-cols-3 gap-6">
            {heroStats.map((stat) => (
              <div key={stat.label}>
                <dt className="text-display text-3xl text-foreground">
                  <PunchCounter target={stat.target} suffix={stat.suffix} />
                </dt>
                <dd className="mt-1 text-xs tracking-wide text-muted-foreground uppercase">
                  {stat.label}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="max-w-2xl">
      <div className="mb-4 flex items-center gap-3">
        <span className="h-px w-10 accent-line" />
        <span className="text-xs tracking-[0.3em] text-primary uppercase">{eyebrow}</span>
      </div>
      <h2 className="text-display text-3xl sm:text-4xl lg:text-5xl">{title}</h2>
      {description && (
        <p className="mt-4 text-base leading-relaxed text-muted-foreground">{description}</p>
      )}
    </div>
  );
}

export function AboutSection() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 lg:px-8">
      <div className="grid items-center gap-12 lg:grid-cols-2">
        <Reveal>
          <div className="relative">
            <img
              src={coachImg}
              alt="Тренер з боксу Арсен Дмитрук"
              loading="lazy"
              width={1008}
              height={1264}
              className="w-full rounded-2xl object-cover"
            />
            <div className="glass absolute -right-2 bottom-6 rounded-xl px-5 py-4 sm:right-6">
              <div className="text-display text-2xl">
                <PunchCounter target={1000} suffix="+" />
              </div>
              <div className="text-xs tracking-wide text-muted-foreground uppercase">
                проведених тренувань
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal delay={120}>
          <SectionHeading
            eyebrow="Про тренера"
            title="Арсен Дмитрук"
            description="Майстер спорту з боксу. Понад 10 років
              працюю з людьми різного рівня — від тих, хто вперше бере рукавиці, до аматорських
              бійців перед стартами."
          />
          <ul className="mt-8 space-y-4">
            {[
              "Сертифікат тренера НФБУ, категорія B",
              "Спеціалізація: техніка удару, робота ніг, координація",
              "Індивідуальні програми з контролем прогресу",
              "Понад 100 клієнтів з різним рівнем підготовки",
            ].map((item) => (
              <li key={item} className="flex gap-3 text-sm text-muted-foreground">
                <Target className="mt-0.5 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

const services = [
  {
    icon: Target,
    title: "Індивідуальне тренування",
    image: mittsImg,
    points: [
      "Персональна програма",
      "Робота над технікою",
      "Фізична підготовка",
      "Контроль прогресу",
    ],
    price: "450 ₴ / заняття",
  },
  {
    icon: Users,
    title: "Групове тренування",
    image: group1Img,
    points: ["Робота в групі від 4-х осіб", "Школа боксу", "Кроссфіт", "Робота в парах"],
    price: "350 ₴ / заняття",
  },
  {
    icon: Dumbbell,
    title: "Онлайн тренування",
    image: cageImg,
    points: ["Відеозв'язок", "Програма для дому", "Розбір техніки за відео", "Скоро"],
    price: "у розробці",
  },
];

export function ServicesSection() {
  return (
    <section className="border-y border-border bg-card/30">
      <div className="mx-auto max-w-7xl px-5 py-24 lg:px-8">
        <Reveal>
          <SectionHeading
            eyebrow="Послуги"
            title="Формати роботи"
            description="Обери формат, який відповідає твоїй меті. Кожен формат можна забронювати онлайн за кілька кроків."
          />
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {services.map((service, i) => (
            <Reveal key={service.title} delay={i * 100}>
              <Card className="group h-full overflow-hidden pt-0 transition-all duration-300 hover:-translate-y-1 hover:shadow-elevated">
                <div className="relative h-44 overflow-hidden">
                  <img
                    src={service.image}
                    alt={service.title}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-card to-transparent" />
                </div>
                <CardContent className="pt-0">
                  <service.icon className="size-5 text-primary" />
                  <h3 className="mt-3 text-xl">{service.title}</h3>
                  <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {service.points.map((p) => (
                      <li key={p} className="flex gap-2">
                        <span className="mt-2 size-1 shrink-0 rounded-full bg-primary" />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 flex items-center justify-between">
                    <span className="text-sm text-foreground">{service.price}</span>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="transition-all duration-300 hover:scale-110 hover:bg-primary hover:text-black"
                      asChild
                    >
                      <Link to="/auth" search={{ mode: "register" }}>
                        Забронювати
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const steps = [
  { icon: CalendarCheck, title: "Обираєш дату", text: "Відкрий календар і подивись вільні слоти." },
  { icon: Target, title: "Бронюєш тренування", text: "Обери формат — індивідуальне чи групове." },
  {
    icon: Dumbbell,
    title: "Приходиш на заняття",
    text: "Тренер веде тебе за структурованою програмою.",
  },
  {
    icon: LineChart,
    title: "Відстежуєш прогрес",
    text: "Уся статистика зберігається у твоєму кабінеті.",
  },
];

export function ProcessSection() {
  return (
    <section className="mx-auto max-w-7xl px-5 py-24 lg:px-8">
      <Reveal>
        <SectionHeading eyebrow="Як це працює" title="Чотири кроки до першого тренування" />
      </Reveal>
      <div className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step, i) => (
          <Reveal key={step.title} delay={i * 90}>
            <div className="surface h-full p-6 transition-all duration-300 hover:scale-105">
              <div className="flex items-center justify-between">
                <step.icon className="size-5 text-primary" />
                <span className="text-display text-3xl text-muted-foreground/30">0{i + 1}</span>
              </div>
              <h3 className="mt-5 text-lg">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{step.text}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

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

function TestimonialCard({ t }: { t: (typeof testimonials)[number] }) {
  return (
    <div className="surface h-full p-6 transition-all duration-300 hover:scale-105">
      <Quote className="size-6 text-primary/60" />
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t.text}</p>
      <div className="mt-6 flex items-center gap-3">
        <div className="flex size-10 items-center justify-center rounded-full bg-secondary text-sm font-semibold">
          {t.name.charAt(0)}
        </div>
        <div>
          <div className="text-sm font-medium">{t.name}</div>
          <div className="flex gap-0.5">
            {Array.from({ length: t.rating }).map((_, i) => (
              <Star key={i} className="size-3 fill-primary text-primary" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TestimonialsSection() {
  return (
    <section className="border-y border-border bg-card/30">
      <div className="mx-auto max-w-7xl px-5 py-24 lg:px-8">
        <Reveal>
          <SectionHeading eyebrow="Відгуки" title="Що кажуть клієнти" />
        </Reveal>

        <div className="mt-12 hidden gap-5 md:grid md:grid-cols-2 lg:grid-cols-4">
          {testimonials.map((t, i) => (
            <Reveal key={t.name} delay={i * 80}>
              <TestimonialCard t={t} />
            </Reveal>
          ))}
        </div>

        <div className="mt-10 md:hidden">
          <Carousel opts={{ align: "start" }}>
            <CarouselContent>
              {testimonials.map((t) => (
                <CarouselItem key={t.name} className="basis-[85%]">
                  <TestimonialCard t={t} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <div className="mt-6 flex justify-center gap-3">
              <CarouselPrevious className="relative inset-auto translate-y-0" />
              <CarouselNext className="relative inset-auto translate-y-0" />
            </div>
          </Carousel>
        </div>
      </div>
    </section>
  );
}

// const galleryRowOne = [gymImg, glovesImg, ringImg, cageImg, individualImg, group2Img];
const galleryRowTwo = [ringImg, group1Img, mittsImg, gymImg, cageImg, glovesImg];
const galleryRowThree = [individualImg, cageImg, glovesImg, ringImg, group2Img, gymImg];

function MarqueeRow({
  images,
  direction,
  height = "h-48 sm:h-56 md:h-64",
  duration = "60s",
}: {
  images: string[];
  direction: "left" | "right";
  height?: string;
  duration?: string;
}) {
  return (
    <div
      aria-hidden
      className="marquee-row flex gap-(--marquee-gap) select-none [--marquee-gap:0.75rem] md:[--marquee-gap:1rem]"
      style={{ "--marquee-duration": duration } as React.CSSProperties}
    >
      {Array.from({ length: 4 }).map((_, copy) => (
        <div
          key={copy}
          className={`footer-marquee-content flex min-w-full shrink-0 items-center justify-around gap-(--marquee-gap) ${
            direction === "right" ? "is-reverse" : ""
          }`}
        >
          {images.map((src, i) => (
            <div
              key={i}
              className={`${height} w-72 shrink-0 overflow-hidden rounded-xl sm:w-80 md:w-96`}
            >
              <img
                src={src}
                alt=""
                loading="lazy"
                draggable={false}
                className="size-full object-cover"
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export function GallerySection() {
  return (
    <section className="py-24">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <Reveal>
          <SectionHeading eyebrow="Галерея" title="Атмосфера залу" />
        </Reveal>
      </div>
      <div className="mt-12 space-y-3 md:space-y-4">
        {/* <MarqueeRow
          images={galleryRowOne}
          direction="left"
          height="h-40 sm:h-44 md:h-52"
          duration="45s"
        /> */}
        <MarqueeRow
          images={galleryRowTwo}
          direction="right"
          height="h-40 sm:h-44 md:h-52"
          duration="55s"
        />
        <MarqueeRow images={galleryRowThree} direction="left" duration="70s" />
      </div>
    </section>
  );
}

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

function SweepText({ text }: { text: string }) {
  return (
    <span className="relative inline-block">
      <span className="text-foreground transition-colors duration-500 group-hover:text-background group-focus-visible:text-background">
        {text}
      </span>
      <span
        aria-hidden
        className="absolute inset-0 text-primary [clip-path:inset(0_100%_0_0)] transition-[clip-path] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:[clip-path:inset(0_0_0_0)] group-focus-visible:[clip-path:inset(0_0_0_0)]"
      >
        {text}
      </span>
    </span>
  );
}

export function FaqSection() {
  return (
    <section className="border-t border-border bg-card/30">
      <div className="mx-auto max-w-4xl px-5 py-24 lg:px-8">
        <Reveal>
          <SectionHeading eyebrow="FAQ" title="Часті запитання" />
        </Reveal>
        <Reveal delay={100}>
          <Accordion type="single" collapsible className="mt-10 border-t border-border">
            {faq.map(([question, answer], index) => (
              <AccordionItem key={question} value={`faq-${index}`}>
                <AccordionTrigger className="py-5 text-left text-base sm:text-lg">
                  <SweepText text={question} />
                </AccordionTrigger>
                <AccordionContent className="max-w-3xl pb-5 leading-relaxed text-muted-foreground">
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

export function CtaSection() {
  return (
    <section className="relative overflow-hidden border-t border-border">
      <img
        src={gymImg}
        alt=""
        aria-hidden
        loading="lazy"
        className="absolute inset-0 size-full object-cover opacity-25"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/80 to-background" />
      <div className="relative mx-auto max-w-3xl px-5 py-28 text-center lg:px-8">
        <Reveal>
          <h2 className="text-display text-4xl sm:text-5xl lg:text-6xl">Готовий почати?</h2>
          <p className="mt-5 text-base text-muted-foreground">
            Перше тренування — це діагностика рівня та побудова плану. Обирай зручний час просто
            зараз.
          </p>
          <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button size="lg" className="transition-all duration-300 hover:scale-105" asChild>
              <Link to="/auth" search={{ mode: "register" }}>
                Забронювати тренування <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <a
              href="https://www.google.com/maps/search/?api=1&query=вул.+Й.+Сліпого+4Б,+Коломия"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-muted-foreground transition-all duration-300 hover:scale-105 hover:text-primary"
            >
              <MapPin className="size-4 text-primary" /> вул. Й. Сліпого 4Б, Коломия <br />{" "}
              (фітнес-центр «Кляштор», 3 поверх)
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
