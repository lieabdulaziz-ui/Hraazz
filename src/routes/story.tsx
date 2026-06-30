import { createFileRoute } from "@tanstack/react-router";
import { StorySection } from "@/components/HomeSections";

export const Route = createFileRoute("/story")({
    head: () => ({
        meta: [
            { title: "الحكاية — Haraaz Coffee Story" },
            {
                name: "description",
                content:
                    "حكاية البن اليمني من حراز إلى العالم — ٦٠٠ عام من الزراعة وميناء المخاء وأصل اسم Mocha.",
            },
            { property: "og:title", content: "Haraaz Coffee — Our Story" },
            {
                property: "og:description",
                content:
                    "من حراز وبني مطر وخولان إلى ميناء المخاء — أصل البن اليمني وانتشاره عالمياً.",
            },
        ],
    }),
    component: StoryPage,
});

function StoryPage() {
    return <StorySection />;
}
