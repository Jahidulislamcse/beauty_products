import './bootstrap';
import '../css/app.css';

import { createRoot } from 'react-dom/client';
import { createInertiaApp, router } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { trackPageView } from './Utils/pixel';

let currentSiteName = import.meta.env.VITE_APP_NAME || 'Store';
try {
    const appEl = document.getElementById('app');
    if (appEl?.dataset?.page) {
        const parsed = JSON.parse(appEl.dataset.page);
        if (parsed?.props?.settings?.site_name) {
            currentSiteName = parsed.props.settings.site_name;
        }
    }
} catch (e) {}

let isInitialPageLoad = true;
router.on('navigate', (event) => {
    const nextSiteName = event?.detail?.page?.props?.settings?.site_name;
    if (nextSiteName) {
        currentSiteName = nextSiteName;
    }
    if (isInitialPageLoad) {
        isInitialPageLoad = false;
        return;
    }
    trackPageView();
});

createInertiaApp({
    title: (title) => (title ? `${title} - ${currentSiteName}` : currentSiteName),
    resolve: async (name) => {
        try {
            return await resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx'));
        } catch (error) {
            console.error(`Failed to load page component [${name}]:`, error);
            // If dynamic import failed (e.g. stale client chunk cache after rebuild), reload window
            if (typeof window !== 'undefined' && (error?.message?.includes('Failed to fetch') || error?.message?.includes('import'))) {
                window.location.reload();
            }
            throw error;
        }
    },
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(<App {...props} />);
    },
    progress: {
        color: '#D4AF37',
        showSpinner: true,
    },
});
