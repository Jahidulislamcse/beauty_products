import React, { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Pagination from '@/Components/Common/Pagination';
import {
    Clock,
    CheckCircle2,
    Trash2,
    PlusCircle,
    MessageCircle,
    Check,
    ShoppingBag,
    ShieldCheck
} from 'lucide-react';
import FraudCheckModal from '@/Components/Admin/FraudCheckModal';

export default function AbandonedCheckoutsIndex({
    records = { data: [] },
    activeTab = 'abandoned',
    stats = {},
    currencySymbol = '৳',
}) {
    const [notes, setNotes] = useState(() => {
        const init = {};
        (records.data || []).forEach((r) => {
            init[r.id] = r.admin_note || '';
        });
        return init;
    });
    const [savingNoteId, setSavingNoteId] = useState(null);
    const [creatingId, setCreatingId] = useState(null);
    const [fraudTarget, setFraudTarget] = useState(null);

    const rows = records.data || [];

    const switchTab = (tab) => {
        router.get('/admin/abandoned-checkouts', { tab }, { preserveState: true, replace: true });
    };

    const handleSaveNote = (id) => {
        setSavingNoteId(id);
        router.patch(
            `/admin/abandoned-checkouts/${id}/note`,
            { admin_note: notes[id] ?? '' },
            {
                preserveScroll: true,
                onFinish: () => setSavingNoteId(null),
            }
        );
    };

    const handleCreateOrder = (id) => {
        if (!confirm('Convert this abandoned checkout into a real pending order?')) return;
        setCreatingId(id);
        router.post(
            `/admin/abandoned-checkouts/${id}/create-order`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setCreatingId(null),
            }
        );
    };

    const handleMarkRecovered = (id) => {
        router.patch(`/admin/abandoned-checkouts/${id}/recover`, {}, { preserveScroll: true });
    };

    const handleDelete = (id) => {
        if (!confirm('Delete this abandoned checkout record?')) return;
        router.delete(`/admin/abandoned-checkouts/${id}`, { preserveScroll: true });
    };

    const handleClearRecovered = () => {
        if (!confirm('Clear all recovered checkout records?')) return;
        router.delete('/admin/abandoned-checkouts-clear-recovered', { preserveScroll: true });
    };

    const handleClearAll = () => {
        if (!confirm('Are you sure you want to delete ALL abandoned checkout records?')) return;
        router.delete('/admin/abandoned-checkouts-clear-all', { preserveScroll: true });
    };

    const buildWhatsAppUrl = (row) => {
        const digits = String(row.customer_phone || '').replace(/[^0-9]/g, '');
        const waPhone = digits.startsWith('0') ? `88${digits}` : digits;
        const firstItem = Array.isArray(row.cart_items) && row.cart_items[0] ? row.cart_items[0].product_name : 'your items';
        const msg = encodeURIComponent(
            `Hello ${row.customer_name || 'there'}, you left ${firstItem} (${currencySymbol}${Number(row.total_amount || 0).toLocaleString()}) in your checkout. Would you like us to confirm your order?`
        );
        return `https://wa.me/${waPhone}?text=${msg}`;
    };

    const formatDateTime = (iso) => {
        if (!iso) return { date: '—', time: '' };
        const d = new Date(iso);
        return {
            date: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
            time: d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
        };
    };

    return (
        <AdminLayout title="Abandoned Checkouts">
            <Head title="Abandoned Checkouts - Admin" />

            <div className="space-y-6">
                {/* Header + Clear Actions */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
                            Abandoned Checkouts
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Customers who filled their details but didn&apos;t place an order.
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 flex-wrap">
                        <button
                            type="button"
                            onClick={handleClearRecovered}
                            disabled={!stats.recovered_count}
                            className="px-3.5 py-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-bold hover:bg-emerald-500/20 disabled:opacity-40 transition cursor-pointer flex items-center gap-1.5"
                        >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Clear Recovered ({stats.recovered_count || 0})
                        </button>
                        <button
                            type="button"
                            onClick={handleClearAll}
                            disabled={!stats.all_count}
                            className="px-3.5 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-500/20 disabled:opacity-40 transition cursor-pointer flex items-center gap-1.5"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Clear All Data
                        </button>
                    </div>
                </div>

                {/* 4 KPI Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white dark:bg-[#0E2038] border-2 border-rose-500/30 rounded-2xl p-4 shadow-xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Abandoned Carts</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-rose-500/10 text-rose-600 dark:text-rose-400">
                                UNRECOVERED
                            </span>
                        </div>
                        <div className="text-2xl font-black text-slate-900 dark:text-white">
                            {stats.abandoned_count || 0}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 shadow-xs">
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Lost Value</div>
                        <div className="text-2xl font-black text-rose-600 dark:text-rose-400">
                            {currencySymbol}{Number(stats.lost_value || 0).toLocaleString()}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 shadow-xs">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Recovered Carts</span>
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                RECOVERED
                            </span>
                        </div>
                        <div className="text-2xl font-black text-slate-900 dark:text-white">
                            {stats.recovered_count || 0}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl p-4 shadow-xs">
                        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">Recovered Value</div>
                        <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                            {currencySymbol}{Number(stats.recovered_value || 0).toLocaleString()}
                        </div>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-6 border-b border-slate-200 dark:border-[#1C3E63]/70">
                    {[
                        { id: 'abandoned', label: 'Abandoned Carts', count: stats.abandoned_count || 0 },
                        { id: 'recovered', label: 'Recovered Carts', count: stats.recovered_count || 0 },
                        { id: 'all', label: 'All Records', count: stats.all_count || 0 },
                    ].map((t) => {
                        const active = activeTab === t.id;
                        return (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => switchTab(t.id)}
                                className={`pb-3 text-xs font-bold flex items-center gap-2 border-b-2 transition cursor-pointer ${
                                    active
                                        ? 'border-rose-500 text-rose-600 dark:text-rose-400'
                                        : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                }`}
                            >
                                <span>{t.label}</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] ${
                                    active ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'
                                }`}>
                                    {t.count}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {/* Table */}
                <div className="bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63]/70 rounded-2xl overflow-hidden shadow-xs">
                    {rows.length === 0 ? (
                        <div className="p-12 text-center text-slate-400 text-sm">
                            No abandoned checkout records found in this view.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 dark:bg-[#071324] text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-[#1C3E63]/70">
                                    <tr>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Customer</th>
                                        <th className="px-4 py-3">Contact</th>
                                        <th className="px-4 py-3">Address</th>
                                        <th className="px-4 py-3 min-w-[260px]">Cart Details</th>
                                        <th className="px-4 py-3">Last Active</th>
                                        <th className="px-4 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100 dark:divide-[#1C3E63]/50">
                                    {rows.map((row) => {
                                        const items = Array.isArray(row.cart_items) ? row.cart_items : [];
                                        const totalQty = items.reduce((s, it) => s + Number(it.quantity || 1), 0);
                                        const dt = formatDateTime(row.last_active_at || row.created_at);
                                        const isRecovered = row.status === 'recovered';

                                        return (
                                            <tr key={row.id} className="hover:bg-slate-50/70 dark:hover:bg-[#071324]/40 align-top">
                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    {isRecovered ? (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                                                            <CheckCircle2 className="w-3 h-3" /> Recovered
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-700 dark:text-amber-400">
                                                            <Clock className="w-3 h-3" /> Abandoned
                                                        </span>
                                                    )}
                                                </td>

                                                <td className="px-4 py-3.5">
                                                    <div className="font-bold text-slate-900 dark:text-white text-sm">
                                                        {row.customer_name || 'Guest Visitor'}
                                                    </div>
                                                    <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                                        <ShoppingBag className="w-3 h-3" />
                                                        {totalQty} item(s)
                                                        {row.source === 'landing_page' && (
                                                            <span className="ml-1 px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-500 text-[10px] font-semibold">
                                                                LP
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3.5 font-mono font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                                                    {row.customer_phone || '—'}
                                                </td>

                                                <td className="px-4 py-3.5 text-slate-600 dark:text-slate-300 max-w-[190px]">
                                                    {row.shipping_address || '—'}
                                                </td>

                                                <td className="px-4 py-3.5 space-y-2">
                                                    <div className="font-black text-slate-900 dark:text-white text-sm">
                                                        {currencySymbol}{Number(row.total_amount || 0).toLocaleString()}
                                                    </div>
                                                    <div className="space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                                                        {items.map((it, idx) => (
                                                            <div key={idx} className="flex items-center justify-between gap-3">
                                                                <span className="truncate max-w-[200px]">{it.product_name}</span>
                                                                <span className="font-semibold text-slate-400">x{it.quantity}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                    <div className="flex items-center gap-1.5 pt-1">
                                                        <input
                                                            type="text"
                                                            value={notes[row.id] ?? ''}
                                                            onChange={(e) => setNotes((prev) => ({ ...prev, [row.id]: e.target.value }))}
                                                            placeholder="Admin note..."
                                                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1C3E63] bg-slate-50 dark:bg-[#071324] text-[11px] text-slate-800 dark:text-slate-100 focus:outline-none focus:border-[#D4AF37]"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSaveNote(row.id)}
                                                            disabled={savingNoteId === row.id}
                                                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-[#1C3E63] bg-white dark:bg-[#0E2038] text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#D4AF37] cursor-pointer"
                                                        >
                                                            {savingNoteId === row.id ? '...' : 'Save'}
                                                        </button>
                                                    </div>
                                                </td>

                                                <td className="px-4 py-3.5 whitespace-nowrap">
                                                    <div className="font-semibold text-slate-800 dark:text-slate-200">{dt.date}</div>
                                                    <div className="text-[11px] text-slate-400">{dt.time}</div>
                                                </td>

                                                <td className="px-4 py-3.5">
                                                    <div className="flex items-center justify-end gap-1.5">
                                                        {!isRecovered ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleCreateOrder(row.id)}
                                                                disabled={creatingId === row.id}
                                                                className="px-3 py-1.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs cursor-pointer whitespace-nowrap"
                                                            >
                                                                <PlusCircle className="w-3.5 h-3.5" />
                                                                {creatingId === row.id ? 'Creating...' : 'Create Order'}
                                                            </button>
                                                        ) : row.recovered_order?.order_number ? (
                                                            <Link
                                                                href={`/admin/orders/${row.recovered_order.id}`}
                                                                className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 text-[11px] font-bold"
                                                            >
                                                                #{row.recovered_order.order_number}
                                                            </Link>
                                                        ) : null}

                                                        {row.customer_phone && (
                                                            <>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setFraudTarget({ phone: row.customer_phone, name: row.customer_name, ip: row.ip_address })}
                                                                    title="Fraud & Courier Check"
                                                                    className="p-1.5 rounded-full bg-blue-500/15 text-blue-500 hover:bg-blue-500/25 transition cursor-pointer"
                                                                >
                                                                    <ShieldCheck className="w-3.5 h-3.5" />
                                                                </button>
                                                                <a
                                                                    href={buildWhatsAppUrl(row)}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                    title="Message on WhatsApp"
                                                                    className="p-1.5 rounded-full bg-emerald-500/15 text-emerald-600 hover:bg-emerald-500/25 transition"
                                                                >
                                                                    <MessageCircle className="w-3.5 h-3.5" />
                                                                </a>
                                                            </>
                                                        )}

                                                        {!isRecovered && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleMarkRecovered(row.id)}
                                                                title="Mark Recovered"
                                                                className="p-1.5 rounded-full border border-slate-200 dark:border-[#1C3E63] text-slate-500 hover:text-emerald-500 transition cursor-pointer"
                                                            >
                                                                <Check className="w-3.5 h-3.5" />
                                                            </button>
                                                        )}

                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(row.id)}
                                                            title="Delete"
                                                            className="p-1.5 rounded-full bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 transition cursor-pointer"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {records?.links && <Pagination links={records.links} />}
            </div>

            <FraudCheckModal
                isOpen={Boolean(fraudTarget)}
                onClose={() => setFraudTarget(null)}
                phone={fraudTarget?.phone}
                customerName={fraudTarget?.name}
                ipAddress={fraudTarget?.ip}
            />
        </AdminLayout>
    );
}
