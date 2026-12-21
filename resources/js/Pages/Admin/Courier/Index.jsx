import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AdminLayout from '@/Layouts/AdminLayout';
import Button from '@/Components/Common/Button';
import FormInput from '@/Components/Common/FormInput';
import {
    Truck,
    Save,
    Zap,
    CheckCircle2,
    AlertCircle,
    ShieldCheck,
} from 'lucide-react';

export default function CourierIndex({ courier = {} }) {
    const { data, setData, post, processing, errors } = useForm({
        courier_default_provider: courier.courier_default_provider || 'steadfast',
        courier_auto_dispatch_on_confirm: Boolean(courier.courier_auto_dispatch_on_confirm),
        steadfast_enabled: Boolean(courier.steadfast_enabled),
        steadfast_api_key: courier.steadfast_api_key || '',
        steadfast_secret_key: courier.steadfast_secret_key || '',
        pathao_enabled: Boolean(courier.pathao_enabled),
        pathao_sandbox: Boolean(courier.pathao_sandbox),
        pathao_client_id: courier.pathao_client_id || '',
        pathao_client_secret: courier.pathao_client_secret || '',
        pathao_username: courier.pathao_username || '',
        pathao_password: courier.pathao_password || '',
        pathao_store_id: courier.pathao_store_id || '',
        pathao_default_city_id: courier.pathao_default_city_id || '1',
        pathao_default_zone_id: courier.pathao_default_zone_id || '1',
    });

    const [steadfastTest, setSteadfastTest] = useState(null);
    const [testingSteadfast, setTestingSteadfast] = useState(false);

    const [pathaoTest, setPathaoTest] = useState(null);
    const [testingPathao, setTestingPathao] = useState(false);

    const handleSubmit = (e) => {
        e?.preventDefault();
        post('/admin/courier', {
            preserveScroll: true,
        });
    };

    const handleTestSteadfast = async () => {
        setSteadfastTest(null);
        if (!data.steadfast_api_key || !data.steadfast_secret_key) {
            setSteadfastTest({ ok: false, message: 'Enter both Steadfast API Key and Secret Key first.' });
            return;
        }
        setTestingSteadfast(true);
        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch('/admin/courier/test-steadfast', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    steadfast_api_key: data.steadfast_api_key,
                    steadfast_secret_key: data.steadfast_secret_key,
                }),
            });
            const json = await res.json();
            setSteadfastTest({ ok: Boolean(json.ok), message: json.message || 'Test completed.' });
        } catch {
            setSteadfastTest({ ok: false, message: 'Network error testing Steadfast connection.' });
        } finally {
            setTestingSteadfast(false);
        }
    };

    const handleTestPathao = async () => {
        setPathaoTest(null);
        if (!data.pathao_client_id || !data.pathao_client_secret || !data.pathao_username || !data.pathao_password) {
            setPathaoTest({ ok: false, message: 'Enter Client ID, Client Secret, Username, and Password first.' });
            return;
        }
        setTestingPathao(true);
        try {
            const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const res = await fetch('/admin/courier/test-pathao', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest',
                },
                body: JSON.stringify({
                    pathao_client_id: data.pathao_client_id,
                    pathao_client_secret: data.pathao_client_secret,
                    pathao_username: data.pathao_username,
                    pathao_password: data.pathao_password,
                    pathao_sandbox: data.pathao_sandbox,
                }),
            });
            const json = await res.json();
            setPathaoTest({ ok: Boolean(json.ok), message: json.message || 'Test completed.', stores: json.stores || [] });
        } catch {
            setPathaoTest({ ok: false, message: 'Network error testing Pathao connection.' });
        } finally {
            setTestingPathao(false);
        }
    };

    return (
        <AdminLayout title="Automatic Courier Integration">
            <Head title="Courier Integration - Admin" />

            <form onSubmit={handleSubmit} className="space-y-6 max-w-5xl">
                {/* Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-navy-900/80 border border-gold-500/20 p-4 rounded-xl">
                    <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-gold-500/15 text-gold-400">
                            <Truck className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-base font-bold text-slate-100">Steadfast &amp; Pathao Courier Automation</h2>
                            <p className="text-xs text-slate-400">
                                Auto-dispatch orders when confirmed or book parcels in 1 click from Order Details.
                            </p>
                        </div>
                    </div>
                    <Button type="submit" variant="primary" icon={Save} disabled={processing}>
                        {processing ? 'Saving...' : 'Save Courier Settings'}
                    </Button>
                </div>

                {/* Automation & Default Provider */}
                <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl p-6 space-y-5">
                    <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800 pb-3">
                        <Zap className="w-4 h-4 text-gold-400" />
                        Automation &amp; Default Provider
                    </h3>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        <div>
                            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-1.5">
                                Default Auto-Dispatch Courier
                            </label>
                            <select
                                value={data.courier_default_provider}
                                onChange={(e) => setData('courier_default_provider', e.target.value)}
                                className="w-full bg-navy-950 border border-slate-700/80 rounded-lg px-3 py-2.5 text-sm text-slate-200 focus:outline-none focus:border-gold-500/50"
                            >
                                <option value="steadfast">Steadfast Courier</option>
                                <option value="pathao">Pathao Courier</option>
                            </select>
                        </div>

                        <label className="flex items-start gap-3 p-4 rounded-xl bg-navy-950 border border-slate-800 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.courier_auto_dispatch_on_confirm}
                                onChange={(e) => setData('courier_auto_dispatch_on_confirm', e.target.checked)}
                                className="mt-1 rounded border-slate-600 text-gold-500 focus:ring-gold-500"
                            />
                            <div>
                                <span className="text-sm font-semibold text-slate-100 block">
                                    Auto-send when Order Status becomes Confirmed
                                </span>
                                <span className="text-xs text-slate-400">
                                    Automatically books a consignment with the default courier when you confirm an order.
                                </span>
                            </div>
                        </label>
                    </div>
                </div>

                {/* Steadfast Courier */}
                <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                        <div>
                            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                                Steadfast Courier (Packzy API)
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Get API Key &amp; Secret Key from Steadfast Merchant Portal → Settings → API.
                            </p>
                        </div>
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={data.steadfast_enabled}
                                onChange={(e) => setData('steadfast_enabled', e.target.checked)}
                                className="rounded border-slate-600 text-emerald-500 focus:ring-emerald-500"
                            />
                            Enable Steadfast
                        </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormInput
                            label="Steadfast API Key"
                            value={data.steadfast_api_key}
                            onChange={(e) => setData('steadfast_api_key', e.target.value)}
                            error={errors.steadfast_api_key}
                            placeholder="Enter Api-Key"
                        />
                        <FormInput
                            label="Steadfast Secret Key"
                            type="password"
                            value={data.steadfast_secret_key}
                            onChange={(e) => setData('steadfast_secret_key', e.target.value)}
                            error={errors.steadfast_secret_key}
                            placeholder="Enter Secret-Key"
                        />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleTestSteadfast}
                            disabled={testingSteadfast}
                        >
                            {testingSteadfast ? 'Testing...' : 'Test Steadfast Connection'}
                        </Button>

                        {steadfastTest && (
                            <span className={`text-xs font-semibold flex items-center gap-1.5 ${steadfastTest.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                                {steadfastTest.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                                {steadfastTest.message}
                            </span>
                        )}
                    </div>
                </div>

                {/* Pathao Courier */}
                <div className="bg-navy-900/80 border border-gold-500/20 rounded-xl p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                        <div>
                            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                                <ShieldCheck className="w-4 h-4 text-rose-400" />
                                Pathao Courier (Hermes API)
                            </h3>
                            <p className="text-xs text-slate-400 mt-0.5">
                                Get Client ID, Client Secret &amp; Store ID from Pathao Merchant Panel → Developer API.
                            </p>
                        </div>
                        <div className="flex items-center gap-4">
                            <label className="flex items-center gap-2 text-xs font-semibold text-amber-300 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.pathao_sandbox}
                                    onChange={(e) => setData('pathao_sandbox', e.target.checked)}
                                    className="rounded border-slate-600 text-amber-500 focus:ring-amber-500"
                                />
                                Sandbox Mode
                            </label>
                            <label className="flex items-center gap-2 text-xs font-semibold text-slate-200 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={data.pathao_enabled}
                                    onChange={(e) => setData('pathao_enabled', e.target.checked)}
                                    className="rounded border-slate-600 text-emerald-500 focus:ring-emerald-500"
                                />
                                Enable Pathao
                            </label>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <FormInput
                            label="Client ID"
                            value={data.pathao_client_id}
                            onChange={(e) => setData('pathao_client_id', e.target.value)}
                            error={errors.pathao_client_id}
                        />
                        <FormInput
                            label="Client Secret"
                            type="password"
                            value={data.pathao_client_secret}
                            onChange={(e) => setData('pathao_client_secret', e.target.value)}
                            error={errors.pathao_client_secret}
                        />
                        <FormInput
                            label="Merchant Username / Email"
                            value={data.pathao_username}
                            onChange={(e) => setData('pathao_username', e.target.value)}
                            error={errors.pathao_username}
                        />
                        <FormInput
                            label="Merchant Password"
                            type="password"
                            value={data.pathao_password}
                            onChange={(e) => setData('pathao_password', e.target.value)}
                            error={errors.pathao_password}
                        />
                        <FormInput
                            label="Pathao Store ID"
                            value={data.pathao_store_id}
                            onChange={(e) => setData('pathao_store_id', e.target.value)}
                            error={errors.pathao_store_id}
                            placeholder="e.g. 12345"
                        />
                        <div className="grid grid-cols-2 gap-3">
                            <FormInput
                                label="Default City ID"
                                value={data.pathao_default_city_id}
                                onChange={(e) => setData('pathao_default_city_id', e.target.value)}
                                placeholder="1 (Dhaka)"
                            />
                            <FormInput
                                label="Default Zone ID"
                                value={data.pathao_default_zone_id}
                                onChange={(e) => setData('pathao_default_zone_id', e.target.value)}
                                placeholder="1"
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleTestPathao}
                            disabled={testingPathao}
                        >
                            {testingPathao ? 'Testing...' : 'Test Pathao Connection'}
                        </Button>

                        {pathaoTest && (
                            <span className={`text-xs font-semibold flex items-center gap-1.5 ${pathaoTest.ok ? 'text-emerald-400' : 'text-red-400'}`}>
                                {pathaoTest.ok ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                                {pathaoTest.message}
                            </span>
                        )}
                    </div>

                    {pathaoTest?.stores?.length > 0 && (
                        <div className="text-xs text-slate-300 bg-navy-950 border border-slate-800 rounded-lg p-3">
                            <div className="font-bold text-slate-200 mb-1">Available Pathao Stores (click to fill Store ID):</div>
                            <div className="flex flex-wrap gap-2">
                                {pathaoTest.stores.map((s) => (
                                    <button
                                        key={s.store_id}
                                        type="button"
                                        onClick={() => setData('pathao_store_id', String(s.store_id))}
                                        className="px-2.5 py-1 rounded bg-navy-900 border border-slate-700 hover:border-gold-500 text-xs"
                                    >
                                        {s.store_name} (ID: {s.store_id})
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </form>
        </AdminLayout>
    );
}
