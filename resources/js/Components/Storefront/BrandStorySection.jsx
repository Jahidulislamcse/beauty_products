import React, { useState } from 'react';
import { usePage } from '@inertiajs/react';
import { sanitizeImageUrl } from '@/Utils/image';

export default function BrandStorySection() {
    const [activeTab, setActiveTab] = useState('mission');
    const { settings = {} } = usePage().props;

    const storyImage = sanitizeImageUrl(
        settings.brand_story_image,
        '/storefront/img/banner/1.jpg'
    );
    const missionTitle = settings.brand_mission_title || 'Elegance in Every Choice';
    const missionDesc =
        settings.about_mission ||
        'To deliver uncompromising excellence and authentic contemporary design, empowering our patrons to express understated elegance with confidence.';
    const visionTitle = settings.brand_vision_title || 'Inspiring Modern Luxury';
    const visionDesc =
        settings.about_vision ||
        'To become a premier contemporary lifestyle and beauty house, celebrated for quality, ethical standards, and timeless sophistication.';

    return (
        <section className="oubd-brand-story-section">
            <div className="oubd-story-grid">
                {/* Left Column: Brand Story Photo */}
                <div className="oubd-story-img-wrap">
                    <img
                        src={storyImage}
                        alt={settings.site_name || 'Brand Story'}
                        loading="lazy"
                    />
                </div>

                {/* Right Column: Mission & Vision Card */}
                <div className="oubd-story-content-wrap">
                    <div className="oubd-story-tabs">
                        <button
                            type="button"
                            className={`oubd-story-tab-btn ${activeTab === 'mission' ? 'active' : ''}`}
                            onClick={() => setActiveTab('mission')}
                        >
                            OUR MISSION
                        </button>
                        <button
                            type="button"
                            className={`oubd-story-tab-btn ${activeTab === 'vision' ? 'active' : ''}`}
                            onClick={() => setActiveTab('vision')}
                        >
                            OUR VISION
                        </button>
                    </div>

                    <h2 className="oubd-story-title">
                        {activeTab === 'mission' ? missionTitle : visionTitle}
                    </h2>

                    <p className="oubd-story-desc">
                        {activeTab === 'mission' ? missionDesc : visionDesc}
                    </p>
                </div>
            </div>
        </section>
    );
}
