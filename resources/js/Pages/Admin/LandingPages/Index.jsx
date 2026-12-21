import React from 'react';
import { Head, Link, router } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/Common/Button';
import { Plus, ExternalLink, Edit2, Trash2, Copy, Sparkles } from 'lucide-react';

export default function LandingPagesIndex({ landingPages = [] }) {
    const handleToggle = (id) => {
        router.patch(`/admin/landing-pages/${id}/toggle-active`, {}, { preserveScroll: true });
    };

    const handleDelete = (id, title) => {
        if (!window.confirm(`Delete landing page "${title}"?`)) return;
        router.delete(`/admin/landing-pages/${id}`, { preserveScroll: true });
    };

    const copyUrl = (slug) => {
        const url = `${window.location.origin}/lp/${slug}`;
        navigator.clipboard?.writeText(url);
    };

    return (
        <AdminLayout title="Landing Pages">
            <Head title="Landing Pages - Admin" />

            <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-navy-900/80 border border-gold-500/20 p-4 rounded-xl">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-gold-500/15 text-gold-400">
                            <Sparkles className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-slate-100">Single-Product Checkout Landing Pages</h2>
                            <p className="text-xs text-slate-400">
                                Create high-converting mobile-responsive direct-checkout pages (`/lp/slug`) for Meta &amp; TikTok ads.
                            </p>
                        </div>
                    </div>

                    <Link href="/admin/landing-pages/create">
                        <Button variant="primary" icon={Plus}>
                            Create Landing Page
                        </Button>
                    </Link>
                </div>

                {landingPages.length === 0 ? (
                    <div className="bg-navy-900/80 border border-slate-800 rounded-xl p-12 text-center">
                        <Sparkles className="w-10 h-10 text-slate-600 mx-auto mb-3" />
                        <h3 className="text-sm font-bold text-slate-200 mb-1">No Landing Pages Yet</h3>
                        <p className="text-xs text-slate-400 mb-4">
                            Create your first single-product direct-checkout landing page to boost ad conversions.
                        </p>
                        <Link href="/admin/landing-pages/create">
                            <Button variant="primary" icon={Plus}>Create Landing Page</Button>
                        </Link>
                    </div>
                ) : (
                    <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl overflow-hidden">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead className="bg-navy-950/80 text-slate-400 uppercase border-b border-slate-800">
                                    <tr>
                                        <th className="px-4 py-3">Title &amp; URL</th>
                                        <th className="px-4 py-3">Product</th>
                                        <th className="px-4 py-3">Packages</th>
                                        <th className="px-4 py-3">Status</th>
                                        <th className="px-4 py-3 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-800/70">
                                    {landingPages.map((lp) => (
                                        <tr key={lp.id} className="hover:bg-navy-950/40">
                                            <td className="px-4 py-3">
                                                <div className="flex items-center gap-2.5">
                                                    <span
                                                        className="w-3.5 h-3.5 rounded-full flex-shrink-0 border border-white/20"
                                                        style={{ backgroundColor: lp.accent_color || '#ea580c' }}
                                                    />
                                                    <div>
                                                        <div className="font-bold text-slate-100 text-sm">{lp.title}</div>
                                                        <div className="flex items-center gap-2 text-slate-400 font-mono text-[11px]">
                                                            <span>/lp/{lp.slug}</span>
                                                            <button
                                                                type="button"
                                                                onClick={() => copyUrl(lp.slug)}
                                                                className="text-gold-400 hover:text-gold-300"
                                                                title="Copy URL"
                                                            >
                                                                <Copy className="w-3 h-3" />
                                                            </button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-4 py-3 text-slate-300">
                                                {lp.product?.name || '—'}
                                            </td>
                                            <td className="px-4 py-3 text-slate-300">
                                                {Array.isArray(lp.packages) ? lp.packages.length : 0} options
                                            </td>
                                            <td className="px-4 py-3">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggle(lp.id)}
                                                    className={`px-2.5 py-1 rounded-full font-semibold text-[11px] ${
                                                        lp.is_active
                                                            ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                                                            : 'bg-slate-700/40 text-slate-400 border border-slate-700'
                                                    }`}
                                                >
                                                    {lp.is_active ? 'Active' : 'Inactive'}
                                                </button>
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-2">
                                                    <a
                                                        href={`/lp/${lp.slug}`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="p-1.5 rounded-lg bg-navy-950 border border-slate-700 text-slate-300 hover:text-gold-400"
                                                        title="Open Live Page"
                                                    >
                                                        <ExternalLink className="w-3.5 h-3.5" />
                                                    </a>
                                                    <Link
                                                        href={`/admin/landing-pages/${lp.id}/edit`}
                                                        className="p-1.5 rounded-lg bg-navy-950 border border-slate-700 text-slate-300 hover:text-white"
                                                        title="Edit"
                                                    >
                                                        <Edit2 className="w-3.5 h-3.5" />
                                                    </Link>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(lp.id, lp.title)}
                                                        className="p-1.5 rounded-lg bg-navy-950 border border-slate-700 text-red-400 hover:bg-red-500/10"
                                                        title="Delete"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
