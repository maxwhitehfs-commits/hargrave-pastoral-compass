import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/classcharts/AuthPage";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hargrave Secondary School Staff Portal" },
      { name: "description", content: "Sign in to Hargrave Secondary School's ClassCharts-style staff portal for classes, seating, behaviour and pastoral support." },
      { property: "og:title", content: "Hargrave Secondary School Staff Portal" },
      { property: "og:description", content: "Sign in to Hargrave Secondary School's ClassCharts-style staff portal for classes, seating, behaviour and pastoral support." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});
