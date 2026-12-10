import Hero from "@/components/landing/hero";
import ProblemSolution from "@/components/landing/problem-solution";
import HowItWorks from "@/components/landing/how-it-works";
import FinalCta from "@/components/landing/final-cta";

export default function Home() {
  return (
    <>
      <Hero />
      <ProblemSolution />
      <HowItWorks />
      <FinalCta />
    </>
  );
}
