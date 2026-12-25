import { createFileRoute } from "@tanstack/react-router";
import { RingFilm } from "@/components/film/RingFilm";
import { Arena } from "@/components/game/Arena";
import { FloatingContacts } from "@/components/site/FloatingContacts";
import { ScrollToTop } from "@/components/site/ScrollToTop";
import { RopeDivider } from "@/components/site/RopeDivider";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import {
  AboutSection,
  ContactSection,
  FaqSection,
  GallerySection,
  ProcessSection,
  ServicesSection,
  TestimonialsSection,
} from "@/components/site/sections";
import { Snowfall } from "@/components/site/Snowfall";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "IRON ROUND — персональні тренування з боксу в Коломиї" },
      {
        name: "description",
        content:
          "Індивідуальні та групові тренування з боксу: техніка, фізична підготовка, онлайн-бронювання і контроль прогресу в особистому кабінеті.",
      },
      { property: "og:title", content: "IRON ROUND — персональні тренування з боксу" },
      {
        property: "og:description",
        content: "Бокс. Дисципліна. Результат. Забронюй тренування онлайн за кілька кроків.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen">
      <Snowfall />
      <SiteHeader />
      <main>
        <RingFilm />
        <RopeDivider />
        <AboutSection />
        <ServicesSection />
        <ProcessSection />
        <TestimonialsSection />
        <GallerySection />
        <RopeDivider />
        <Arena />
        <FaqSection />
        <ContactSection />
      </main>
      <SiteFooter />
      <ScrollToTop />
      <FloatingContacts />
    </div>
  );
}
