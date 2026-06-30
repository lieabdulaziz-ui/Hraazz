import * as React from "react";
import { createFileRoute, Link, Outlet, useNavigate, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { getMyAdminInfo, claimFirstAdmin } from "@/lib/admin.functions";
import { LogOut, LayoutDashboard, Settings, ShieldCheck, Loader2, Mail } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
    head: () => ({ meta: [{ title: "لوحة الأدمن" }] }),
    component: AdminLayout,
});

function AdminLayout() {
    const navigate = useNavigate();
    const router = useRouter();
    const getInfo = useServerFn(getMyAdminInfo);
    const claim = useServerFn(claimFirstAdmin);
    const { data, isLoading, error, refetch } = useQuery({
        queryKey: ["admin-info"],
        queryFn: () => getInfo(),
    });

    const [claiming, setClaiming] = React.useState(false);
    const [setupSecret, setSetupSecret] = React.useState("");
    const [claimError, setClaimError] = React.useState<string | null>(null);

    const signOut = async () => {
        await supabase.auth.signOut();
        navigate({ to: "/auth" });
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
            </div>
        );
    }

    if (error) {
        return <div className="p-8 text-red-600">{(error as Error).message}</div>;
    }

    const canAccess = data?.isAdmin || data?.isStaff;

    if (!canAccess) {
        return (
            <div dir="rtl" className="min-h-screen flex items-center justify-center px-4">
                <div className="max-w-md w-full rounded-2xl border bg-white p-8 text-center shadow-sm">
                    <ShieldCheck className="mx-auto h-10 w-10 text-emerald-700" />
                    <h2 className="mt-4 text-lg font-semibold">لا تملك صلاحيات الأدمن</h2>
                    <p className="mt-2 text-sm text-gray-600">
                        إن كنت المدير الأول للنظام، أدخل سر الإعداد (INITIAL_ADMIN_SECRET) لتفعيل حسابك كأدمن.
                    </p>
                    <input
                        type="password"
                        value={setupSecret}
                        onChange={(e) => setSetupSecret(e.target.value)}
                        placeholder="سر الإعداد"
                        className="mt-4 w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                    {claimError && <p className="mt-2 text-sm text-red-600">{claimError}</p>}
                    <button
                        disabled={claiming || !setupSecret}
                        onClick={async () => {
                            setClaiming(true);
                            setClaimError(null);
                            try {
                                await claim({ data: { secret: setupSecret } });
                                await refetch();
                                router.invalidate();
                            } catch (e: any) {
                                setClaimError(e?.message || "خطأ");
                            } finally {
                                setClaiming(false);
                            }
                        }}
                        className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-white text-sm hover:bg-emerald-800 disabled:opacity-60"
                    >
                        {claiming && <Loader2 className="h-4 w-4 animate-spin" />}
                        تفعيلي كأدمن أول
                    </button>
                    <button onClick={signOut} className="mt-3 block w-full text-sm text-gray-500 hover:underline">
                        تسجيل الخروج
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div dir="rtl" className="min-h-screen bg-[var(--background)]">
            <header className="border-b bg-white">
                <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-emerald-800">
                        <ShieldCheck className="h-5 w-5" />
                        <span className="font-semibold">لوحة الأدمن</span>
                        {data?.isAdmin ? (
                            <span className="text-[11px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full">Admin</span>
                        ) : (
                            <span className="text-[11px] bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full">Staff</span>
                        )}
                    </div>
                    <nav className="flex items-center gap-1 text-sm">
                        <Link
                            to="/admin"
                            activeOptions={{ exact: true }}
                            activeProps={{ className: "bg-emerald-700 text-white" }}
                            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 hover:bg-gray-100"
                        >
                            <LayoutDashboard className="h-4 w-4" /> الإيصالات
                        </Link>
                        {data?.isAdmin && (
                            <>
                                <Link
                                    to="/admin/templates"
                                    activeProps={{ className: "bg-emerald-700 text-white" }}
                                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 hover:bg-gray-100"
                                >
                                    <Mail className="h-4 w-4" /> القوالب
                                </Link>
                                <Link
                                    to="/admin/settings"
                                    activeProps={{ className: "bg-emerald-700 text-white" }}
                                    className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 hover:bg-gray-100"
                                >
                                    <Settings className="h-4 w-4" /> الإعدادات
                                </Link>
                            </>
                        )}
                        <button
                            onClick={signOut}
                            className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 hover:bg-gray-100 text-gray-700"
                        >
                            <LogOut className="h-4 w-4" /> خروج
                        </button>
                    </nav>
                </div>
            </header>
            <main className="max-w-6xl mx-auto px-4 py-6">
                <Outlet />
            </main>
        </div>
    );
}
