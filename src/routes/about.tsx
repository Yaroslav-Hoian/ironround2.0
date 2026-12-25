import { createFileRoute } from "@tanstack/react-router";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { AboutSection, CtaSection, GallerySection } from "@/components/site/sections";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "Про тренера — IRON ROUND" },
      {
        name: "description",
        content:
          "Арсен Дмитрук: 10+ років досвіду, 1000+ проведених тренувань з боксу, сертифікований тренер з фізичної підготовки.",
      },
      { property: "og:title", content: "Про тренера — IRON ROUND" },
      {
        property: "og:description",
        content: "Досвід, сертифікати та підхід тренера боксерської студії IRON ROUND.",
      },
    ],
  }),
  component: AboutPage,
});

function AboutPage() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main className="pt-24">
        <div className="mx-auto max-w-7xl px-5 pt-10 lg:px-8">
          <h1 className="text-display text-4xl sm:text-5xl">Про тренера</h1>
        </div>
        <AboutSection />
        <GallerySection />
        <CtaSection />
      </main>
      <SiteFooter />
    </div>
  );
}
