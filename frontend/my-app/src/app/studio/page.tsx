import type { Metadata } from "next";
import StudioView from "@/components/studio/studio-view";

export const metadata: Metadata = {
  title: "Translation Studio",
  description:
    "Record or upload a BISINDO gesture, review the recognized word, and compose your message.",
};

export default function StudioPage() {
  return <StudioView />;
}
