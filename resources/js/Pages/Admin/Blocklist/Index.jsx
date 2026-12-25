import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Pagination from '@/Components/Common/Pagination';
import Button from '@/Components/Common/Button';
import { ShieldAlert, Phone, Globe, Smartphone, Trash2, Search, Plus, Ban } from 'lucide-react';

export default function BlocklistIndex({
    entries = { data: [] },
    filters = {},
    stats = {},
}) {
    const [search, setSearch] = useState(filters.search || '');
    const activeType = filters.type || 'all';

    const { data, setData, post, processing, reset, errors } = useForm({
        type: 'phone',
        value: '',
        reason: '',
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        post('/admin/blocklist', {
            preserveScroll: true,
            onSuccess: () => reset('value', 'reason'),
        });
    };

    const switchType = (type) => {
        router.get('/admin/blocklist', { type, search }, { preserveState: true, replace: true });
    };

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/admin/blocklist', { type: activeType, search }, { preserveState: true, replace: true });
    };

    const handleToggle = (id) => {
        router.patch(`/admin/blocklist/${id}/toggle`, {}, { preserveScroll: true });
    };

    const handleDelete = (id, val) => {
        if (!confirm(`Unblock and remove "${val}" from blocklist?`)) return;
        router.delete(`/admin/blocklist/${id}`, { preserveScroll: true });
    };

    const typeBadge = (type) => {
        if (type === 'phone') {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-500">
                    <Phone className="w-3 h-3" /> Phone
                </span>
            );
        }
        if (type === 'ip') {
            return (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-500">
                    <Globe className="w-3 h-3" /> IP Address
                </span>
            );
        }
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/15 text-purple-400">
                <Smartphone className="w-3 h-3" /> Device
            </span>
        );
    };

    const rows = entries.data || [];

    return (
        <AdminLayout title="Blocklist (IP, Phone, Device)">
            <Head title="Blocklist - Admin" />

            <div className="space-y-6">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-navy-900/80 border border-gold-500/20 p-5 rounded-xl">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400">
                            <Ban className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-slate-100">Order Blocklist (Phone, IP &amp; Device)</h2>
                            <p className="text-xs text-slate-400">
                                Blocked phones, IP addresses, or devices cannot place orders on Checkout or Landing Pages.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Add New Block Form */}
                <form
                    onSubmit={handleSubmit}
                    className="bg-navy-900/80 border border-gold-500/20 rounded-xl p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
                >
                    <div className="md:col-span-3">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                            Block Type
                        </label>
                        <select
                            value={data.type}
                            onChange={(e) => setData('type', e.target.value)}
                            className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-gold-500"
                        >
                            <option value="phone">Phone Number</option>
                            <option value="ip">IP Address</option>
                            <option value="device">Device Token</option>
                        </select>
                    </div>

                    <div className="md:col-span-4">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                            {data.type === 'phone' ? 'Phone (e.g. 017XXXXXXXX)' : data.type === 'ip' ? 'IP Address (e.g. 103.x.x.x)' : 'Device Token'}
                        </label>
                        <input
                            type="text"
                            required
                            value={data.value}
                            onChange={(e) => setData('value', e.target.value)}
                            placeholder={data.type === 'phone' ? '01XXXXXXXXX' : data.type === 'ip' ? '103.120.45.10' : 'Paste device token'}
                            className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-gold-500"
                        />
                        {errors.value && <p className="text-[11px] text-rose-400 mt-1">{errors.value}</p>}
                    </div>

                    <div className="md:col-span-3">
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                            Reason (Optional)
                        </label>
                        <input
                            type="text"
                            value={data.reason}
                            onChange={(e) => setData('reason', e.target.value)}
                            placeholder="e.g. Fake order / Repeated cancel"
                            className="w-full bg-navy-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-200 focus:outline-none focus:border-gold-500"
                        />
                    </div>

                    <div className="md:col-span-2">
                        <Button type="submit" variant="primary" icon={Plus} disabled={processing} className="w-full justify-center">
                            {processing ? 'Blocking...' : 'Block Now'}
                        </Button>
                    </div>
                </form>

                {/* Filter Tabs & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                        {[
                            { id: 'all', label: `All (${stats.all || 0})` },
                            { id: 'phone', label: `Phones (${stats.phone || 0})` },
                            { id: 'ip', label: `IPs (${stats.ip || 0})` },
                            { id: 'device', label: `Devices (${stats.device || 0})` },
                        ].map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                onClick={() => switchType(t.id)}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                                    activeType === t.id
                                        ? 'bg-gold-500 text-navy-950 border-gold-500'
                                        : 'bg-navy-900 border-slate-700 text-slate-300 hover:border-slate-500'
                                }`}
                            >
                                {t.label}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={handleSearch} className="flex items-center gap-2">
                        <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Search phone, IP, reason..."
                                className="pl-8 pr-3 py-1.5 rounded-lg bg-navy-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-gold-500"
                            />
                        </div>
                        <button
                            type="submit"
                            className="px-3 py-1.5 rounded-lg bg-navy-900 border border-slate-700 text-xs font-semibold text-slate-200 hover:border-gold-500 cursor-pointer"
                        >
                            Filter
                        </button>
                    </form>
                </div>

                {/* Table */}
                <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl overflow-hidden">
                    {rows.length === 0 ? (
                        <div className="p-10 text-center text-xs text-slate-400">
                            <ShieldAlert className="w-8 h-8 mx-auto mb-2 opacity-40" />
                            No blocked phones, IPs, or devices found.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-navy-950/70 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                                    <tr>
                                        <th className="px-4 py-3">Type</th>
                                        <th className="px-4 py-3">Blocked Value</th>
                                        <th className="px-4 py-3">Reason</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3">Blocked Date</th>
                                        <th className="px-4 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/80">
                                    {rows.map((row) => (
                                        <tr key={row.id} className="hover:bg-navy-950/40">
                                            <td className="px-4 py-3">{typeBadge(row.type)}</td>
                                            <td className="px-4 py-3 font-mono font-bold text-slate-100">{row.value}</td>
                                            <td className="px-4 py-3 text-slate-300">{row.reason || '—'}</td>
                                            <td className="px-4 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggle(row.id)}
                                                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                                                        row.is_active
                                                            ? 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
                                                            : 'bg-slate-700/40 text-slate-400 border border-slate-700'
                                                    }`}
                                                >
                                                    {row.is_active ? 'Blocked' : 'Disabled'}
                                                </button>
                                            </td>
                                            <td className="px-4 py-3 text-slate-400">
                                                {row.created_at ? new Date(row.created_at).toLocaleString() : '—'}
                                            </td>
                                            <td className="px-4 py-3 text-right">
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(row.id, row.value)}
                                                    className="p-1.5 rounded-lg bg-navy-950 border border-slate-700 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                                                    title="Unblock & Delete"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {entries?.links && <Pagination links={entries.links} />}
            </div>
        </AdminLayout>
    );
}
