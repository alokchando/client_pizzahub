import { CategoriesSection } from "@/components/home/categories-section";
import { FeaturedMenuSection } from "@/components/home/featured-menu-section";
import { HeroSection } from "@/components/home/hero-section";
import { HowItWorksSection } from "@/components/home/how-it-works-section";
import { WhyChooseSection } from "@/components/home/why-choose-section";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <HeroSection />
      <CategoriesSection />
      <FeaturedMenuSection />
      <WhyChooseSection />
      <HowItWorksSection />
    </main>
  );
}
