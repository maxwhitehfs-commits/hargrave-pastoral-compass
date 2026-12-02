import { createFileRoute } from "@tanstack/react-router";
import { ClassesHub } from "@/components/classcharts/ClassesHub";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Classes & Forms · Hargrave Secondary School ClassCharts" },
      {
        name: "description",
        content: "Pastoral Lead dashboard for Hargrave Secondary School: 1,200 pupils across 40 forms and 80 random subject classes.",
      },
      { property: "og:title", content: "Classes & Forms · Hargrave Secondary School ClassCharts" },
      {
        property: "og:description",
        content: "Pastoral Lead dashboard for Hargrave Secondary School: 1,200 pupils across 40 forms and 80 random subject classes.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return <ClassesHub />;
}
