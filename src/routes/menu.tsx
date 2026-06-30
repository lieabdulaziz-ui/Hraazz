import { createFileRoute } from "@tanstack/react-router";
import { MainMenuContainer } from "@/components/MainMenuContainer";

export const Route = createFileRoute("/menu")({
    head: () => ({
        meta: [
            { title: "القائمة — Haraaz Coffee Menu" },
            {
                name: "description",
                content:
                    "تصفّح قائمة حراز كوفي: قهوة مختصة، قهوة عربية، حلويات، تشيمني، معجنات، قاتو وإضافات.",
            },
            { property: "og:title", content: "Haraaz Coffee — Menu" },
            {
                property: "og:description",
                content:
                    "٨ أقسام و+١٠٠ صنف. اطلب من حراز · العمادي · سكاي بوكس مع سلة محفوظة.",
            },
        ],
    }),
    component: MenuPage,
});

function MenuPage() {
    return (
        <div className="space-y-8">
            <header dir="rtl" className="text-center">
                <div className="text-[11px] font-bold uppercase tracking-[0.3em] text-[var(--ochre)]">
                    Haraaz Menu
                </div>
                <h1 className="mt-3 font-serif text-3xl font-bold tracking-tight text-[var(--jade)] sm:text-5xl">
                    قائمة حراز
                </h1>
                <div className="mx-auto mt-3 h-1 w-16 rounded-full bg-[var(--ochre)]" />
                <p className="mx-auto mt-4 max-w-xl text-sm text-[var(--muted-foreground)] sm:text-base">
                    ٨ أقسام · قهوة مختصة، قهوة عربية، حلويات وأكثر. اختر، خصّص، وأضف إلى السلة.
                </p>
            </header>
            <MainMenuContainer />
        </div>
    );
}
