import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { listReceipts } from "@/lib/admin.functions";
import { Loader2, Eye, Search, ChevronRight, ChevronLeft } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/")({
    component: ReceiptsList,
});

const STATUSES = [
    { id: "pending", label: "بانتظار المراجعة", color: "bg-amber-100 text-amber-800" },
    { id: "approved", label: "مقبول", color: "bg-emerald-100 text-emerald-800" },
    { id: "rejected", label: "مرفوض", color: "bg-red-100 text-red-800" },
    { id: "reupload_requested", label: "إعادة رفع", color: "bg-blue-100 text-blue-800" },
    { id: "all", label: "الكل", color: "bg-gray-100 text-gray-800" },
] as const;

const STATUS_STYLE: Record<string, string> = {
    pending: "bg-amber-100 text-amber-800",
    approved: "bg-emerald-100 text-emerald-800",
    rejected: "bg-red-100 text-red-800",
    reupload_requested: "bg-blue-100 text-blue-800",
};

const PAGE_SIZE = 20;

function ReceiptsList() {
    const [status, setStatus] = React.useState<(typeof STATUSES)[number]["id"]>("pending");
    const [searchInput, setSearchInput] = React.useState("");
    const [search, setSearch] = React.useState("");
    const [page, setPage] = React.useState(1);

    // debounce search
    React.useEffect(() => {
        const t = setTimeout(() => {
            setSearch(searchInput.trim());
            setPage(1);
        }, 300);
        return () => clearTimeout(t);
    }, [searchInput]);

    React.useEffect(() => setPage(1), [status]);

    const listFn = useServerFn(listReceipts);
    const { data, isLoading, isFetching } = useQuery({
        queryKey: ["receipts", status, search, page],
        queryFn: () => listFn({ data: { status, search, page, pageSize: PAGE_SIZE } }),
        placeholderData: keepPreviousData,
    });

    const counts = data?.counts ?? { pending: 0, approved: 0, rejected: 0, reupload_requested: 0, all: 0 };
    const rows = data?.rows ?? [];
    const total = data?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
                {STATUSES.map((s) => {
                    const c = (counts as any)[s.id] ?? 0;
                    const active = status === s.id;
                    return (
                        <button
                            key={s.id}
                            onClick={() => setStatus(s.id)}
                            className={`rounded-full px-4 py-1.5 text-sm border inline-flex items-center gap-2 transition ${active ? "bg-emerald-700 text-white border-emerald-700" : "bg-white hover:bg-gray-50"
                                }`}
                        >
                            <span>{s.label}</span>
                            <span
                                className={`text-[11px] px-2 py-0.5 rounded-full ${active ? "bg-white/20 text-white" : s.color
                                    }`}
                            >
                                {c}
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="relative">
                <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <input
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder="بحث برقم الطلب، الاسم، الجوال، البريد، أو رقم الحوالة…"
                    className="w-full rounded-xl border bg-white pr-10 pl-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-emerald-200"
                />
            </div>

            {isLoading ? (
                <div className="flex items-center justify-center py-12">
                    <Loader2 className="h-6 w-6 animate-spin text-emerald-700" />
                </div>
            ) : rows.length === 0 ? (
                <div className="rounded-2xl border bg-white p-10 text-center text-gray-500">
                    لا توجد إيصالات مطابقة.
                </div>
            ) : (
                <div className="overflow-hidden rounded-2xl border bg-white">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50 text-gray-600">
                            <tr>
                                <th className="px-3 py-2 text-right">الطلب</th>
                                <th className="px-3 py-2 text-right">العميل</th>
                                <th className="px-3 py-2 text-right">الطريقة</th>
                                <th className="px-3 py-2 text-right">رقم الحوالة</th>
                                <th className="px-3 py-2 text-right">المبلغ</th>
                                <th className="px-3 py-2 text-right">الحالة</th>
                                <th className="px-3 py-2 text-right">التاريخ</th>
                                <th className="px-3 py-2"></th>
                            </tr>
                        </thead>
                        <tbody>
                            {rows.map((r: any) => (
                                <tr key={r.id} className="border-t hover:bg-gray-50">
                                    <td className="px-3 py-2 font-mono">{r.orders.order_number}</td>
                                    <td className="px-3 py-2">
                                        <div>{r.orders.customer_name}</div>
                                        <div className="text-xs text-gray-500">{r.orders.customer_phone}</div>
                                    </td>
                                    <td className="px-3 py-2 capitalize">{r.payment_method}</td>
                                    <td className="px-3 py-2 font-mono">{r.transaction_number}</td>
                                    <td className="px-3 py-2">
                                        {Number(r.orders.total_amount).toLocaleString("ar")} {r.orders.currency}
                                    </td>
                                    <td className="px-3 py-2">
                                        <span className={`px-2 py-0.5 rounded-full text-xs ${STATUS_STYLE[r.approval_status] || ""}`}>
                                            {r.approval_status}
                                        </span>
                                    </td>
                                    <td className="px-3 py-2 text-xs text-gray-500">
                                        {new Date(r.created_at).toLocaleString("ar")}
                                    </td>
                                    <td className="px-3 py-2">
                                        <Link
                                            to="/admin/receipt/$id"
                                            params={{ id: r.id }}
                                            className="inline-flex items-center gap-1 rounded-md bg-emerald-700 text-white px-3 py-1 text-xs hover:bg-emerald-800"
                                        >
                                            <Eye className="h-3.5 w-3.5" /> مراجعة
                                        </Link>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {total > 0 && (
                <div className="flex items-center justify-between text-sm text-gray-600">
                    <div>
                        صفحة {page} من {totalPages} · إجمالي {total}
                        {isFetching && <Loader2 className="inline h-3 w-3 ms-2 animate-spin" />}
                    </div>
                    <div className="flex items-center gap-1">
                        <button
                            disabled={page <= 1}
                            onClick={() => setPage((p) => Math.max(1, p - 1))}
                            className="inline-flex items-center rounded-md border bg-white px-2 py-1 disabled:opacity-50"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                        <button
                            disabled={page >= totalPages}
                            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                            className="inline-flex items-center rounded-md border bg-white px-2 py-1 disabled:opacity-50"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
