import React, { useEffect, useState } from 'react';
import { Link, router } from '@inertiajs/react';
import { ShieldCheck, ShieldAlert, Shield, X, Loader2, CheckCircle2, AlertTriangle, Settings, Ban } from 'lucide-react';

export default function FraudCheckModal({ isOpen, onClose, phone, customerName = '', ipAddress = null }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [result, setResult] = useState(null);

    useEffect(() => {
        if (!isOpen || !phone) return;

        let cancelled = false;
        setLoading(true);
        setError(null);
        setResult(null);

        const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';

        fetch('/admin/fraud-check', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
                'X-CSRF-TOKEN': token,
            },
            body: JSON.stringify({
                phone,
                ip_address: ipAddress || null,
            }),
        })
            .then(async (res) => {
                const json = await res.json();
                if (!res.ok) throw new Error(json.message || 'Fraud check failed.');
                if (!cancelled) setResult(json);
            })
            .catch((err) => {
                if (!cancelled) setError(err.message || 'Unable to run fraud check.');
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [isOpen, phone, ipAddress]);

    if (!isOpen) return null;

    const riskBadge = (level) => {
        switch (level) {
            case 'low':
                return { label: 'LOW RISK (TRUSTED)', bg: 'bg-emerald-500/15 text-emerald-500 border-emerald-500/30', icon: ShieldCheck };
            case 'medium':
                return { label: 'MEDIUM RISK (VERIFY)', bg: 'bg-amber-500/15 text-amber-500 border-amber-500/30', icon: AlertTriangle };
            case 'high':
                return { label: 'HIGH RISK (CAUTION)', bg: 'bg-rose-500/15 text-rose-500 border-rose-500/30', icon: ShieldAlert };
            default:
                return { label: 'NEW CUSTOMER', bg: 'bg-blue-500/15 text-blue-400 border-blue-500/30', icon: Shield };
        }
    };

    const badge = riskBadge(result?.risk_level);
    const BadgeIcon = badge.icon;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4" onClick={onClose}>
            <div
                className="w-full max-w-lg bg-white dark:bg-[#0E2038] border border-slate-200 dark:border-[#1C3E63] rounded-2xl shadow-2xl overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="px-5 py-4 bg-[#071324] border-b border-[#1C3E63] flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                        <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
                        <div>
                            <h3 className="text-sm font-extrabold text-white">Customer Fraud &amp; Courier Check</h3>
                            <p className="text-[11px] text-slate-400 font-mono">
                                {customerName ? `${customerName} • ` : ''}{phone}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {/* Body */}
                <div className="p-5 space-y-4 max-h-[75vh] overflow-y-auto">
                    {loading && (
                        <div className="py-10 text-center space-y-2 text-slate-400">
                            <Loader2 className="w-7 h-7 animate-spin mx-auto text-[#D4AF37]" />
                            <div className="text-xs font-semibold">Checking store &amp; courier delivery history...</div>
                        </div>
                    )}

                    {error && (
                        <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-500">
                            {error}
                        </div>
                    )}

                    {result && !loading && (
                        <>
                            {/* Risk Banner & Success Rate */}
                            <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63]">
                                <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold border ${badge.bg}`}>
                                    <BadgeIcon className="w-3.5 h-3.5" />
                                    {badge.label}
                                </span>
                                <div className="text-right">
                                    <div className="text-[10px] uppercase tracking-wider text-slate-400 font-bold">Success Rate</div>
                                    <div className="text-lg font-black text-slate-900 dark:text-white">
                                        {result.success_rate !== null ? `${result.success_rate}%` : 'N/A'}
                                    </div>
                                </div>
                            </div>

                            {/* 3 KPI Boxes */}
                            <div className="grid grid-cols-3 gap-3">
                                <div className="p-3 rounded-xl bg-slate-50 dark:bg-[#071324] border border-slate-200 dark:border-[#1C3E63] text-center">
                                    <div className="text-[10px] font-bold uppercase text-slate-400">Total Parcels</div>
                                    <div className="text-lg font-black text-slate-900 dark:text-white mt-0.5">{result.total_parcels}</div>
                                </div>
                                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-center">
                                    <div className="text-[10px] font-bold uppercase text-emerald-500">Delivered</div>
                                    <div className="text-lg font-black text-emerald-500 mt-0.5">{result.delivered_parcels}</div>
                                </div>
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-center">
                                    <div className="text-[10px] font-bold uppercase text-rose-500">Cancelled</div>
                                    <div className="text-lg font-black text-rose-500 mt-0.5">{result.cancelled_parcels}</div>
                                </div>
                            </div>

                            {/* Courier Breakdown Table */}
                            <div className="border border-slate-200 dark:border-[#1C3E63] rounded-xl overflow-hidden">
                                <table className="w-full text-xs text-left">
                                    <thead className="bg-slate-50 dark:bg-[#071324] text-[10px] uppercase tracking-wider text-slate-400">
                                        <tr>
                                            <th className="px-3.5 py-2.5">Source / Courier</th>
                                            <th className="px-3.5 py-2.5 text-center">Total</th>
                                            <th className="px-3.5 py-2.5 text-center text-emerald-500">Delivered</th>
                                            <th className="px-3.5 py-2.5 text-center text-rose-500">Cancelled</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-[#1C3E63]/50">
                                        {(result.couriers || []).map((c, idx) => (
                                            <tr key={idx}>
                                                <td className="px-3.5 py-2.5 font-bold text-slate-800 dark:text-slate-100">{c.name}</td>
                                                <td className="px-3.5 py-2.5 text-center font-semibold">{c.total}</td>
                                                <td className="px-3.5 py-2.5 text-center font-bold text-emerald-500">{c.delivered}</td>
                                                <td className="px-3.5 py-2.5 text-center font-bold text-rose-500">{c.cancelled}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>

                            {/* Risk Flags */}
                            {Array.isArray(result.flags) && result.flags.length > 0 && (
                                <div className="space-y-1.5">
                                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Risk Signals</div>
                                    {result.flags.map((f, i) => (
                                        <div key={i} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                                            <CheckCircle2 className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                                            <span>{f}</span>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {/* External API Notice */}
                            {result.external_status === 'not_configured' && (
                                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-3 text-[11px] text-amber-700 dark:text-amber-300">
                                    <span>Showing your store history. Add a BDCourier / Custom API key in Settings for nationwide courier checks.</span>
                                    <Link
                                        href="/admin/settings"
                                        onClick={onClose}
                                        className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-bold shrink-0 flex items-center gap-1"
                                    >
                                        <Settings className="w-3 h-3" /> Setup
                                    </Link>
                                </div>
                            )}

                            {result.external_status === 'error' && (
                                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-[11px] text-rose-500">
                                    External Fraud API error: {result.external_error} (showing your store history above).
                                </div>
                            )}

                            {/* Quick Block Actions */}
                            <div className="pt-3 border-t border-slate-200 dark:border-[#1C3E63] flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-bold text-slate-400">Quick Action:</span>
                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (!confirm(`Block phone ${phone}?`)) return;
                                            router.post('/admin/blocklist/quick', {
                                                phone,
                                                reason: 'Blocked from Fraud Check',
                                            }, { preserveScroll: true, onSuccess: () => onClose() });
                                        }}
                                        className="px-3 py-1.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-500 text-xs font-bold hover:bg-rose-500/20 cursor-pointer flex items-center gap-1"
                                    >
                                        <Ban className="w-3.5 h-3.5" /> Block Phone
                                    </button>
                                    {ipAddress && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                if (!confirm(`Block IP ${ipAddress}?`)) return;
                                                router.post('/admin/blocklist/quick', {
                                                    ip_address: ipAddress,
                                                    reason: 'Blocked from Fraud Check',
                                                }, { preserveScroll: true, onSuccess: () => onClose() });
                                            }}
                                            className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-500 text-xs font-bold hover:bg-amber-500/20 cursor-pointer flex items-center gap-1"
                                        >
                                            <Ban className="w-3.5 h-3.5" /> Block IP
                                        </button>
                                    )}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}
