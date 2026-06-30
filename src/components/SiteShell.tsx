import * as React from "react";
import { Link, Outlet } from "@tanstack/react-router";
import { CartProvider, useCart } from "@/hooks/useCart";
import { CartDrawer } from "@/components/CartDrawer";
import { ShoppingBag } from "lucide-react";

const NAV: Array<{ to: "/" | "/menu" | "/story" | "/branches"; label: string; exact?: boolean }> = [
    { to: "/", label: "الرئيسية", exact: true },
    { to: "/menu", label: "القائمة" },
    { to: "/story", label: "الحكاية" },
    { to: "/branches", label: "الفروع" },
];

export function SiteShell() {
    return (
        <CartProvider>
            <div className="relative min-h-screen" style={{ background: "var(--paper)" }}>
                <Shell />
            </div>
        </CartProvider>
    );
}

function Shell() {
    const [cartOpen, setCartOpen] = React.useState(false);
    return (
        <>
            <SiteHeader onOpenCart={() => setCartOpen(true)} />
            <main className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-28 pt-10 sm:pt-16">
                <Outlet />
            </main>
            <SiteFooter />
            <FloatingCartButton onOpen={() => setCartOpen(true)} />
            <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
        </>
    );
}

function SiteHeader({ onOpenCart }: { onOpenCart: () => void }) {
    const { totalCount, totalPrice, hydrated } = useCart();
    return (
        <header
            className="sticky top-0 z-30 backdrop-blur-md"
            style={{
                background: "color-mix(in oklab, var(--paper) 88%, transparent)",
                borderBottom: "1px solid var(--hairline)",
            }}
        >
            <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-5 py-4">
                <Link to="/" className="group flex items-center gap-3">
                    <span
                        className="grid h-10 w-10 place-items-center rounded-full text-white"
                        style={{ background: "var(--jade)" }}
                    >
                        <span className="display-serif text-lg italic">H</span>
                    </span>
                    <div className="leading-tight">
                        <div className="display-serif text-xl text-[var(--jade)] sm:text-2xl">
                            Haraaz <span className="italic text-[var(--emerald-brand)]">Coffee</span>
                        </div>
                        <div className="eyebrow text-[9px] sm:text-[10px]">EST · يـمـن · 1437</div>
                    </div>
                </Link>

                <nav dir="rtl" className="hidden items-center gap-7 md:flex">
                    {NAV.map((n) => (
                        <Link
                            key={n.to}
                            to={n.to}
                            activeOptions={{ exact: n.exact ?? false }}
                            activeProps={{ className: "nav-link nav-link-active" }}
                            inactiveProps={{ className: "nav-link nav-link-hover" }}
                        >
                            {n.label}
                        </Link>
                    ))}
                </nav>

                <button
                    onClick={onOpenCart}
                    className="group inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-sm font-medium text-[var(--jade)] transition-all hover:bg-[var(--secondary)]"
                    style={{ border: "1px solid var(--hairline)" }}
                    aria-label="فتح السلة"
                >
                    <ShoppingBag className="h-4 w-4" />
                    <span className="hidden sm:inline">السلة</span>
                    <span
                        className="grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[10px] font-bold text-white"
                        style={{ background: "var(--emerald-brand)" }}
                    >
                        {hydrated ? totalCount : 0}
                    </span>
                    {hydrated && totalCount > 0 && (
                        <span className="hidden tabular-nums text-xs text-[var(--muted-foreground)] sm:inline">
                            {totalPrice.toLocaleString("en-US")}
                        </span>
                    )}
                </button>
            </div>

            {/* Mobile nav */}
            <nav
                dir="rtl"
                className="flex items-center gap-5 overflow-x-auto px-5 pb-3 md:hidden"
                style={{ borderTop: "1px solid var(--hairline)" }}
            >
                {NAV.map((n) => (
                    <Link
                        key={n.to}
                        to={n.to}
                        activeOptions={{ exact: n.exact ?? false }}
                        activeProps={{ className: "nav-link nav-link-active shrink-0 pt-3" }}
                        inactiveProps={{ className: "nav-link nav-link-hover shrink-0 pt-3" }}
                    >
                        {n.label}
                    </Link>
                ))}
            </nav>
        </header>
    );
}

function SiteFooter() {
    return (
        <footer
            className="relative z-10 mt-16"
            style={{ borderTop: "1px solid var(--hairline)" }}
        >
            <div className="mx-auto max-w-6xl px-5 py-10">
                <div className="flex flex-col items-center gap-3 text-center">
                    <div className="display-serif text-2xl text-[var(--jade)]">
                        Haraaz <span className="italic text-[var(--emerald-brand)]">Coffee</span>
                    </div>
                    <div className="eyebrow text-[10px]">من جبال حراز إلى كوبك</div>
                    <div
                        className="my-3 h-px w-24"
                        style={{ background: "var(--hairline)" }}
                    />
                    <div className="text-xs text-[var(--muted-foreground)]">
                        © {new Date().getFullYear()} Haraaz Coffee · صنعاء، اليمن
                    </div>
                </div>
            </div>
        </footer>
    );
}

function FloatingCartButton({ onOpen }: { onOpen: () => void }) {
    const { totalCount, totalPrice, hydrated } = useCart();
    if (!hydrated || totalCount === 0) return null;
    return (
        <button
            onClick={onOpen}
            className="fixed inset-x-5 bottom-5 z-30 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-full px-5 py-3.5 text-sm font-medium text-white transition-all hover:-translate-y-0.5 md:hidden"
            style={{
                background: "var(--jade)",
                boxShadow: "var(--shadow-lift)",
            }}
        >
            <span className="flex items-center gap-2.5">
                <span
                    className="grid h-7 w-7 place-items-center rounded-full text-xs font-bold text-[var(--jade)]"
                    style={{ background: "var(--lime-brand)" }}
                >
                    {totalCount}
                </span>
                عرض السلة
            </span>
            <span className="tabular-nums opacity-90">{totalPrice.toLocaleString("en-US")}</span>
        </button>
    );
}
