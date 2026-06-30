import { createFileRoute } from "@tanstack/react-router";
import { BranchesSection } from "@/components/HomeSections";

export const Route = createFileRoute("/branches")({
    head: () => ({
        meta: [
            { title: "الفروع — Haraaz Coffee Branches" },
            {
                name: "description",
                content:
                    "فروع حراز كوفي في صنعاء: المركز الرئيسي بحدة، شارع حدة، شميلة، شارع العدل، نقم، وجراند مول.",
            },
            { property: "og:title", content: "Haraaz Coffee — Branches" },
            {
                property: "og:description",
                content: "٦ فروع في صنعاء — أرقام التواصل والعناوين بنقرة واحدة.",
            },
        ],
    }),
    component: BranchesPage,
});

function BranchesPage() {
    return <BranchesSection />;
}
