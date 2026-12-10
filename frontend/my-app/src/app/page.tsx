import Hero from "@/components/landing/hero";
import LiveDemo from "@/components/landing/live-demo";
import ProblemSolution from "@/components/landing/problem-solution";
import HowItWorks from "@/components/landing/how-it-works";
import FinalCta from "@/components/landing/final-cta";

export default function Home() {
  return (
    <>
      <Hero />
      <LiveDemo />
      <ProblemSolution />
      <HowItWorks />
      <FinalCta />
    </>
  );
}
