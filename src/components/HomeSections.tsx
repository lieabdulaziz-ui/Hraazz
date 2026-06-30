import * as React from "react";
import { Phone, MapPin, ArrowLeft } from "lucide-react";

export function ExperienceSection() {
    return (
        <section id="experience" dir="rtl" className="relative">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
                <div className="lg:col-span-4">
                    <div className="eyebrow mb-4">— مرحباً بكم</div>
                    <h2 className="display-serif text-4xl text-[var(--jade)] sm:text-5xl">
                        الخبرة
                        <br />
                        <span className="italic text-[var(--emerald-brand)]">حلوة</span>
                        <br />
                        والقهوة <em className="not-italic">طقس</em>.
                    </h2>
                    <div
                        className="mt-8 h-px w-16"
                        style={{ background: "var(--emerald-brand)" }}
                    />
                </div>

                <div className="lg:col-span-8">
                    <div className="space-y-5 text-[15px] leading-[2] text-[var(--muted-foreground)] sm:text-base sm:leading-[2.1]">
                        <p>
                            <span className="display-serif text-2xl text-[var(--jade)]">من زاوية ثقافية</span>،
                            القهوة في حراز ليست مجرد مشروب — هي مساحة للقاء والحديث، للقراءة والكتابة،
                            لاستراحة هادئة وحدك أو لجلسة دافئة مع الأصدقاء. نُصمّم فروعنا لتكون
                            امتداداً طبيعياً ليومك.
                        </p>
                        <p>
                            نبدأ بحبوب البن الخضراء، ونُحمّصها على الفحم الساخن وفق الطريقة اليمنية
                            الأصيلة. عند انتهاء التحميص، نمنح كل ضيف فرصة لاستنشاق الدخان العطري قبل
                            الطحن — لحظة صغيرة تختصر قروناً من الحرفة.
                        </p>
                        <p>
                            إلى جانب القهوة، نُقدّم قائمة يومية من{" "}
                            <span className="font-semibold text-[var(--jade)]">الحلويات</span> و
                            <span className="font-semibold text-[var(--jade)]"> المعجنات الطازجة</span> و
                            <span className="font-semibold text-[var(--jade)]"> الكيك بالكيلو</span> للمناسبات.
                        </p>
                    </div>
                    <div className="mt-8">
                        <a href="/menu" className="btn-primary btn-primary-hover">
                            قائمة منتجاتنا
                            <ArrowLeft className="h-4 w-4" />
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}

export function StorySection() {
    return (
        <section
            id="story"
            dir="rtl"
            className="relative overflow-hidden rounded-3xl px-7 py-12 sm:px-14 sm:py-20"
            style={{ background: "var(--jade)", color: "#fff" }}
        >
            <div
                className="absolute -right-32 -top-32 h-80 w-80 rounded-full opacity-10"
                style={{ background: "var(--lime-brand)", filter: "blur(60px)" }}
            />
            <div className="relative z-10 mx-auto max-w-4xl">
                <div className="flex items-center gap-3">
                    <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: "var(--lime-brand)" }}
                    />
                    <span
                        className="eyebrow"
                        style={{ color: "var(--lime-brand)" }}
                    >
                        أصـل الحكـاية
                    </span>
                </div>

                <h2 className="display-serif mt-6 text-5xl sm:text-7xl">
                    من <span className="italic" style={{ color: "var(--lime-brand)" }}>حراز</span>
                    <br />
                    إلى <em className="not-italic">العالم</em>
                </h2>

                <div
                    className="my-10 h-px w-24"
                    style={{ background: "rgba(255,255,255,0.2)" }}
                />

                <div className="space-y-5 text-[15px] leading-[2.1] text-white/85 sm:text-base sm:leading-[2.2]">
                    <p>
                        دعونا نروي لكم حكاية وطن البن. منذ ما يزيد عن{" "}
                        <span className="font-semibold" style={{ color: "var(--lime-brand)" }}>
                            ٦٠٠ عام
                        </span>
                        ، بدأت رحلة زراعة البن في جبالنا الحبيبة: في <span className="font-semibold">حراز</span>،
                        و<span className="font-semibold">بني حمادي</span>،
                        و<span className="font-semibold">بني مطر</span>،
                        و<span className="font-semibold">يافع</span>،
                        و<span className="font-semibold">خولان</span>. ومن هذه الجبال خرجت أصناف يمنية
                        فريدة — كـ<em className="not-italic font-semibold">الدوائري</em>، و
                        <em className="not-italic font-semibold">الجعدي</em>، و
                        <em className="not-italic font-semibold">الجفيني</em>، و
                        <em className="not-italic font-semibold">التفاحي</em>.
                    </p>
                    <p>
                        ثم جاء العثمانيون فحافظوا على هذه النبتة العظيمة، وساهموا في نقلها وانتشارها
                        خارج اليمن. في تلك الحقبة، عُرف البن باسم{" "}
                        <span
                            className="display-serif text-2xl italic"
                            style={{ color: "var(--lime-brand)" }}
                        >
                            «Mocha»
                        </span>{" "}
                        نسبةً إلى ميناء <span className="font-semibold">المخاء</span> اليمني — الميناء
                        الذي حمل سمعة البن إلى موانئ البندقية، وأمستردام، ولندن.
                    </p>
                    <p>
                        نحن في{" "}
                        <span className="font-semibold" style={{ color: "var(--lime-brand)" }}>
                            حراز كوفي
                        </span>{" "}
                        نُكمل هذه الحكاية. نختار حبوبنا مباشرة من المزارعين في الجبال، ونُحمِّصها
                        محلياً، ونُقدّمها لكم بكل تفاصيلها — لأن لكل كوب قصة.
                    </p>
                </div>
            </div>
        </section>
    );
}

type Branch = {
    name: string;
    address: string[];
    phones: string[];
    lat: number;
    lng: number;
    highlight?: boolean;
};

const BRANCHES: Branch[] = [
    {
        name: "المركز الرئيسي",
        address: ["شارع بيروت — جوار نادي وحدة صنعاء", "حدة المدينة — صنعاء، اليمن"],
        phones: ["+967 1 425553", "+967 770 511 177"],
        lat: 15.3357,
        lng: 44.2058,
        highlight: true,
    },
    {
        name: "فرع شارع حدة",
        address: ["أمام عمارة الغراسي — شارع حدة", "جوار بنك الكريمي — صنعاء، اليمن"],
        phones: ["+967 1 510888"],
        lat: 15.3389,
        lng: 44.2095,
    },
    {
        name: "فرع شميلة",
        address: ["حي شميلة — برافو سنتر", "شارع تعز — صنعاء، اليمن"],
        phones: ["+967 1 615263"],
        lat: 15.352,
        lng: 44.21,
    },
    {
        name: "فرع شارع العدل",
        address: ["جوار المعهد الوطني — شارع العدل", "صنعاء، اليمن"],
        phones: ["+967 776 601 100"],
        lat: 15.348,
        lng: 44.198,
    },
    {
        name: "فرع نقم",
        address: ["شارع الرماح — بجوار قسم أزال", "حي نقم — صنعاء، اليمن"],
        phones: ["+967 1 511177"],
        lat: 15.37,
        lng: 44.23,
    },
    {
        name: "فرع حدة — جراند مول",
        address: ["الديرة جراند مول — الدور الثالث", "حدة — صنعاء، اليمن"],
        phones: ["+967 1 465041"],
        lat: 15.332,
        lng: 44.203,
    },
];

function mapOpenUrl(lat: number, lng: number) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
}

const BranchesMap = React.lazy(() => import("./BranchesMap"));

export function BranchesSection() {
    const [selected, setSelected] = React.useState(0);
    const [mounted, setMounted] = React.useState(false);
    React.useEffect(() => setMounted(true), []);
    const b = BRANCHES[selected];

    return (
        <section id="branches" dir="rtl" className="space-y-10">
            <header className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                    <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ background: "var(--lime-brand)" }}
                    />
                    <span className="eyebrow">— تواصل معنا</span>
                </div>
                <h2 className="display-serif text-4xl text-[var(--jade)] sm:text-6xl">
                    فــروعنــا
                </h2>
                <p className="max-w-2xl text-sm text-[var(--muted-foreground)] sm:text-base">
                    اضغط على أي دبوس في الخريطة لعرض تفاصيل الفرع.
                </p>
            </header>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
                <div
                    className="overflow-hidden rounded-2xl lg:col-span-3"
                    style={{ border: "1px solid var(--hairline)", boxShadow: "var(--shadow-soft)" }}
                >
                    {mounted ? (
                        <React.Suspense
                            fallback={
                                <div className="grid h-[460px] place-items-center text-sm text-[var(--muted-foreground)]">
                                    … تحميل الخريطة
                                </div>
                            }
                        >
                            <BranchesMap branches={BRANCHES} selectedIndex={selected} onSelect={setSelected} />
                        </React.Suspense>
                    ) : (
                        <div className="grid h-[460px] place-items-center text-sm text-[var(--muted-foreground)]">
                            … تحميل الخريطة
                        </div>
                    )}
                </div>

                <article className="paper-card relative p-6 lg:col-span-2">
                    {b.highlight && (
                        <span
                            className="absolute -top-2.5 right-5 rounded-full px-3 py-1 text-[10px] font-semibold tracking-widest text-[var(--jade)]"
                            style={{ background: "var(--lime-brand)" }}
                        >
                            MAIN
                        </span>
                    )}

                    <div className="eyebrow text-[10px]">
                        فرع رقم {String(selected + 1).padStart(2, "0")}
                    </div>
                    <h3 className="display-serif mt-2 text-2xl text-[var(--jade)]">{b.name}</h3>

                    <div className="mt-3 space-y-1 text-[13px] leading-7 text-[var(--muted-foreground)]">
                        {b.address.map((line, i) => (
                            <div key={i}>{line}</div>
                        ))}
                    </div>

                    <div
                        className="my-5 h-px"
                        style={{ background: "var(--hairline)" }}
                    />

                    <div className="flex flex-wrap gap-2">
                        {b.phones.map((p) => (
                            <a
                                key={p}
                                href={`tel:${p.replace(/\s|\+/g, "")}`}
                                dir="ltr"
                                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium tabular-nums text-[var(--jade)] transition-all hover:bg-[var(--secondary)]"
                                style={{ border: "1px solid var(--hairline)" }}
                            >
                                <Phone className="h-3 w-3" />
                                {p}
                            </a>
                        ))}
                        <a
                            href={mapOpenUrl(b.lat, b.lng)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-white transition-all hover:opacity-90"
                            style={{ background: "var(--emerald-brand)" }}
                        >
                            <MapPin className="h-3 w-3" />
                            الاتجاهات
                        </a>
                    </div>

                    <div className="mt-6 pt-5" style={{ borderTop: "1px solid var(--hairline)" }}>
                        <div className="eyebrow mb-3 text-[10px]">كل الفروع</div>
                        <ul className="space-y-1">
                            {BRANCHES.map((br, i) => {
                                const active = i === selected;
                                return (
                                    <li key={br.name}>
                                        <button
                                            type="button"
                                            onClick={() => setSelected(i)}
                                            className={
                                                "flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-right text-[13px] transition-all " +
                                                (active
                                                    ? "bg-[var(--secondary)] font-semibold text-[var(--jade)]"
                                                    : "text-[var(--muted-foreground)] hover:bg-[var(--secondary)]/60 hover:text-[var(--jade)]")
                                            }
                                        >
                                            <span className="display-serif text-xs italic opacity-60">
                                                {String(i + 1).padStart(2, "0")}
                                            </span>
                                            <span className="flex-1 text-right">{br.name}</span>
                                            <span
                                                className={
                                                    "h-1.5 w-1.5 rounded-full transition-colors " +
                                                    (active ? "bg-[var(--emerald-brand)]" : "bg-[var(--hairline)]")
                                                }
                                            />
                                        </button>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </article>
            </div>
        </section>
    );
}
