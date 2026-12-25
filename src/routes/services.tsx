import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { CtaSection, ProcessSection, ServicesSection } from "@/components/site/sections";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "Послуги та ціни — IRON ROUND" },
      {
        name: "description",
        content:
          "Індивідуальні, групові та онлайн тренування з боксу. Формати, що входить у заняття та вартість.",
      },
      { property: "og:title", content: "Послуги та ціни — IRON ROUND" },
      {
        property: "og:description",
        content: "Формати тренувань з боксу: індивідуальні, групові та онлайн.",
      },
    ],
  }),
  component: ServicesPage,
});

function ServicesPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="pt-24">
        <div className="mx-auto max-w-7xl px-5 pt-10 pb-4 lg:px-8">
          <h1 className="text-display text-4xl sm:text-5xl">Послуги</h1>
        </div>
        <ServicesSection />
        <ProcessSection />
        <CtaSection />
      </main>
      <SiteFooter />
    </div>
  );
}
