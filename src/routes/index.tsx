import { createFileRoute, Link } from "@tanstack/react-router";
import { TOTAL_PRODUCT_COUNT } from "@/lib/product-registry";
import { ExperienceSection } from "@/components/HomeSections";
import { ArrowLeft, MapPin, BookOpen, Coffee } from "lucide-react";

export const Route = createFileRoute("/")({
    head: () => ({
        meta: [
            { title: "Haraaz Coffee — قهوة حراز · العمادي · سكاي بوكس" },
            {
                name: "description",
                content:
                    "حراز كوفي — منظومة تجمع حراز والعمادي وسكاي بوكس. اطلب القهوة والحلويات والمعجنات بثبات السلة بين الزيارات.",
            },
            { property: "og:title", content: "Haraaz Coffee" },
            {
                property: "og:description",
                content:
                    "قهوة بشغف من حراز إلى كوبك — قائمة موحّدة لحراز · العمادي · سكاي بوكس.",
            },
        ],
    }),
    component: HomePage,
});

function HomePage() {
    return (
        <div className="space-y-20 sm:space-y-28">
            <Hero />
            <ExperienceSection />
            <QuickLinks />
        </div>
    );
}

function Hero() {
    return (
        <section dir="rtl" className="relative">
            {/* Top meta row */}
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 text-[10px] sm:text-[11px]">
                    <span
                        className="inline-block h-1.5 w-1.5 rounded-full"
                        style={{ background: "var(--lime-brand)" }}
                    />
                    <span className="eyebrow">مفتوح اليوم · تحميص طازج كل صباح</span>
                </div>
                <div className="hidden text-[10px] tracking-[0.3em] text-[var(--muted-foreground)] sm:block">
                    N° 01 — صنعاء
                </div>
            </div>

            <div className="my-6 h-px" style={{ background: "var(--hairline)" }} />

            {/* Main editorial composition */}
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-12">
                {/* Headline column */}
                <div className="lg:col-span-8">
                    <h1 className="display-serif text-[2.75rem] leading-[0.95] text-[var(--jade)] sm:text-[4.5rem] lg:text-[5.5rem]">
                        قهوة
                        <span className="italic text-[var(--emerald-brand)]"> بشغف</span>،
                        <br />
                        من جبال
                        <span className="relative mx-2 inline-block">
                            <span
                                className="absolute inset-x-0 bottom-2 h-3 -z-0"
                                style={{ background: "var(--lime-brand)", opacity: 0.5 }}
                            />
                            <span className="relative">حراز</span>
                        </span>
                        <br />
                        إلى <span className="italic">كوبك</span>.
                    </h1>

                    <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-[1fr_auto] sm:items-end">
                        <p className="max-w-xl text-[15px] leading-[1.9] text-[var(--muted-foreground)] sm:text-base">
                            في <span className="font-semibold text-[var(--jade)]">حراز كوفي</span> نُكمل
                            رحلة بدأت قبل مئات السنين في مدرجات اليمن العالية، حيث يُقطف البن يدوياً
                            ويُحمَّص بعناية ليصل إليك بنكهته الأصيلة — منظومة تجمع
                            <em className="not-italic font-semibold text-[var(--jade)]"> حراز</em> و
                            <em className="not-italic font-semibold text-[var(--jade)]"> العمادي</em> و
                            <em className="not-italic font-semibold text-[var(--jade)]"> سكاي بوكس</em>.
                        </p>

                        <div className="flex flex-wrap items-center gap-3">
                            <Link to="/menu" className="btn-primary btn-primary-hover">
                                تصفّح القائمة
                                <ArrowLeft className="h-4 w-4" />
                            </Link>
                            <Link to="/story" className="btn-ghost btn-ghost-hover">
                                أصل الحكاية
                            </Link>
                        </div>
                    </div>
                </div>

                {/* Stats column */}
                <aside className="lg:col-span-4">
                    <div
                        className="relative h-full rounded-2xl p-7"
                        style={{
                            background: "var(--paper-warm)",
                            border: "1px solid var(--hairline)",
                        }}
                    >
                        <div className="eyebrow mb-6 text-[10px]">القائمة بالأرقام</div>
                        <Stat top="٨" label="أقسام رئيسية" />
                        <Divider />
                        <Stat top={`${TOTAL_PRODUCT_COUNT}+`} label="صنف موحَّد" />
                        <Divider />
                        <Stat top="٦" label="فروع في صنعاء" />
                        <Divider />
                        <Stat top="٦٠٠+" label="عام من التراث" />
                    </div>
                </aside>
            </div>
        </section>
    );
}

function Stat({ top, label }: { top: string; label: string }) {
    return (
        <div className="flex items-baseline justify-between gap-4 py-3">
            <div className="text-sm text-[var(--muted-foreground)]">{label}</div>
            <div className="display-serif text-3xl text-[var(--jade)]">{top}</div>
        </div>
    );
}

function Divider() {
    return <div className="h-px" style={{ background: "var(--hairline)" }} />;
}

function QuickLinks() {
    const cards = [
        {
            to: "/menu" as const,
            title: "القائمة الكاملة",
            desc: "٨ أقسام · قهوة، حلويات، معجنات وأكثر",
            Icon: Coffee,
            n: "I",
        },
        {
            to: "/story" as const,
            title: "حكاية البن",
            desc: "٦٠٠ عام من جبال حراز إلى موانئ العالم",
            Icon: BookOpen,
            n: "II",
        },
        {
            to: "/branches" as const,
            title: "فروعنا في صنعاء",
            desc: "٦ مواقع — اعثر على الأقرب إليك",
            Icon: MapPin,
            n: "III",
        },
    ];
    return (
        <section dir="rtl">
            <div className="mb-8 flex items-end justify-between">
                <h2 className="display-serif text-3xl text-[var(--jade)] sm:text-4xl">
                    استكشف <span className="italic text-[var(--emerald-brand)]">المنظومة</span>
                </h2>
                <div className="eyebrow hidden text-[10px] sm:block">دليل سريع</div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
                {cards.map(({ to, title, desc, Icon, n }) => (
                    <Link
                        key={to}
                        to={to}
                        className="paper-card paper-card-hover group block p-6"
                    >
                        <div className="flex items-start justify-between">
                            <div
                                className="grid h-11 w-11 place-items-center rounded-full"
                                style={{ background: "var(--secondary)", color: "var(--jade)" }}
                            >
                                <Icon className="h-5 w-5" />
                            </div>
                            <span className="display-serif text-sm italic text-[var(--muted-foreground)]">
                                {n}
                            </span>
                        </div>
                        <div className="mt-6">
                            <div className="display-serif text-xl text-[var(--jade)]">{title}</div>
                            <p className="mt-1.5 text-[13px] leading-6 text-[var(--muted-foreground)]">
                                {desc}
                            </p>
                        </div>
                        <div className="mt-6 flex items-center gap-2 text-xs font-medium text-[var(--emerald-brand)] opacity-0 transition-opacity group-hover:opacity-100">
                            عرض
                            <ArrowLeft className="h-3.5 w-3.5" />
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}
