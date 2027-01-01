import { setRequestLocale } from "next-intl/server";
import Hero from "@/components/sections/Hero";
import About from "@/components/sections/About";
import Projects from "@/components/sections/Projects";
import Experience from "@/components/sections/Experience";
import Skills from "@/components/sections/Skills";
import Differentials from "@/components/sections/Differentials";
import ForYou from "@/components/sections/ForYou";
import Contact from "@/components/sections/Contact";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);

  return (
    <main id="top" className="relative">
      <Hero />
      <About />
      <Projects />
      <Experience />
      <Differentials />
      <Skills />
      <ForYou />
      <Contact />
    </main>
  );
}
