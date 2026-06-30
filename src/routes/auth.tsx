import * as React from "react";
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Loader2, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/auth")({
    ssr: false,
    head: () => ({ meta: [{ title: "تسجيل الدخول — لوحة الأدمن" }] }),
    component: AuthPage,
});

function AuthPage() {
    const navigate = useNavigate();
    const [mode, setMode] = React.useState<"signin" | "signup">("signin");
    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);
    const [info, setInfo] = React.useState<string | null>(null);

    React.useEffect(() => {
        supabase.auth.getSession().then(({ data }) => {
            if (data.session) navigate({ to: "/admin" });
        });
    }, [navigate]);

    const submit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setInfo(null);
        setLoading(true);
        try {
            if (mode === "signin") {
                const { error } = await supabase.auth.signInWithPassword({ email, password });
                if (error) throw error;
                navigate({ to: "/admin" });
            } else {
                const { error } = await supabase.auth.signUp({
                    email,
                    password,
                    options: { emailRedirectTo: `${window.location.origin}/admin` },
                });
                if (error) throw error;
                setInfo("تم إنشاء الحساب. تحقق من بريدك لتأكيد التسجيل (إن لزم).");
            }
        } catch (err: any) {
            setError(err?.message || "حدث خطأ");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div dir="rtl" className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4">
            <div className="w-full max-w-md rounded-2xl border bg-white p-8 shadow-sm">
                <div className="mb-6 flex items-center gap-2 text-emerald-800">
                    <ShieldCheck className="h-6 w-6" />
                    <h1 className="text-xl font-semibold">لوحة الأدمن</h1>
                </div>
                <form onSubmit={submit} className="space-y-4">
                    <div>
                        <label className="text-sm">البريد الإلكتروني</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                            autoComplete="email"
                        />
                    </div>
                    <div>
                        <label className="text-sm">كلمة المرور</label>
                        <input
                            type="password"
                            required
                            minLength={6}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="mt-1 w-full rounded-lg border px-3 py-2 text-sm"
                            autoComplete={mode === "signin" ? "current-password" : "new-password"}
                        />
                    </div>
                    {error && <p className="text-sm text-red-600">{error}</p>}
                    {info && <p className="text-sm text-emerald-700">{info}</p>}
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
                    >
                        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                        {mode === "signin" ? "تسجيل الدخول" : "إنشاء حساب"}
                    </button>
                </form>
                <div className="mt-4 text-center text-sm">
                    <button
                        type="button"
                        onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
                        className="text-emerald-700 hover:underline"
                    >
                        {mode === "signin" ? "إنشاء حساب جديد" : "لدي حساب — تسجيل الدخول"}
                    </button>
                </div>
                <div className="mt-6 text-center">
                    <Link to="/" className="text-xs text-gray-500 hover:underline">العودة للموقع</Link>
                </div>
            </div>
        </div>
    );
}
