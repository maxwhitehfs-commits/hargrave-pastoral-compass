import { createFileRoute } from "@tanstack/react-router";
import { AuthPage } from "@/components/classcharts/AuthPage";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Staff Sign In · Hargrave Secondary School" },
      { name: "description", content: "Secure staff access to Hargrave Secondary School classes, behaviour records and pastoral tools." },
      { property: "og:title", content: "Staff Sign In · Hargrave Secondary School" },
      { property: "og:description", content: "Secure staff access to Hargrave Secondary School classes, behaviour records and pastoral tools." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});
