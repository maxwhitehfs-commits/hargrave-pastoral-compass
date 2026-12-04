import { createFileRoute } from "@tanstack/react-router";
import { ClassesHub } from "@/components/classcharts/ClassesHub";

export const Route = createFileRoute("/_authenticated/classes/")({
  head: () => ({
    meta: [
      { title: "Classes · Hargrave Secondary School ClassCharts" },
      {
        name: "description",
        content: "Browse all 40 form groups and 80 random subject classes at Hargrave Secondary School.",
      },
      { property: "og:title", content: "Classes · Hargrave Secondary School ClassCharts" },
      {
        property: "og:description",
        content: "Browse all 40 form groups and 80 random subject classes at Hargrave Secondary School.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClassesIndexPage,
});

function ClassesIndexPage() {
  return <ClassesHub />;
}