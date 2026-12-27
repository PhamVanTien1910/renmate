import type { TFunction } from 'i18next';
import i18n from '@/i18n';

export interface QuickTopic {
    label: string;
    keyword: string;
}

export interface MockAdBanner {
    id: string;
    sponsor: string;
    domain: string;
    badgeLabel: string;
    highlight?: string;
    title: string;
    description: string;
    ctaLabel: string;
    variant: 'emerald' | 'dark' | 'indigo' | 'light';
    iconName: 'truck' | 'wifi' | 'lamp' | 'briefcase' | 'bag';
}

export function getBlogQuickTopics(t: TFunction): QuickTopic[] {
    return [
        { label: t('pub.blog.topics.all'), keyword: '' },
        { label: t('pub.blog.topics.rentalTips'), keyword: 'thuê trọ' },
        { label: t('pub.blog.topics.findRoommate'), keyword: 'ở ghép' },
        { label: t('pub.blog.topics.contracts'), keyword: 'hợp đồng' },
        { label: t('pub.blog.topics.saveMoney'), keyword: 'tiết kiệm' },
        { label: t('pub.blog.topics.securityLegal'), keyword: 'an ninh' },
    ];
}

export function getFallbackProvinceOptions(t: TFunction): Array<{ value: string; label: string }> {
    return [
        { value: 'Thành phố Đà Nẵng', label: t('pub.blog.provinces.danang') },
        { value: 'Thành phố Hà Nội', label: t('pub.blog.provinces.hanoi') },
        { value: 'Thành phố Hồ Chí Minh', label: t('pub.blog.provinces.hcm') },
        { value: 'Thành phố Huế', label: t('pub.blog.provinces.hue') },
        { value: 'Thành phố Cần Thơ', label: t('pub.blog.provinces.cantho') },
        { value: 'Thành phố Hải Phòng', label: t('pub.blog.provinces.haiphong') },
    ];
}

export function getLeftRailAds(t: TFunction): MockAdBanner[] {
    return [
        {
            id: 'gomove-moving',
            sponsor: 'GoMove Logistics',
            domain: 'gomove.vn',
            badgeLabel: t('pub.blog.badges.ad'),
            highlight: t('pub.blog.ads.gomove.highlight'),
            title: t('pub.blog.ads.gomove.title'),
            description: t('pub.blog.ads.gomove.description'),
            ctaLabel: t('pub.blog.ads.gomove.cta'),
            variant: 'emerald',
            iconName: 'truck',
        },
        {
            id: 'netfast-wifi',
            sponsor: 'NetFast Telecom',
            domain: 'netfast.vn',
            badgeLabel: t('pub.blog.badges.sponsored'),
            title: t('pub.blog.ads.netfast.title'),
            description: t('pub.blog.ads.netfast.description'),
            ctaLabel: t('pub.blog.ads.netfast.cta'),
            variant: 'light',
            iconName: 'wifi',
        },
    ];
}

export function getRightRailAds(t: TFunction): MockAdBanner[] {
    return [
        {
            id: 'decortro-combo',
            sponsor: 'DecorTro',
            domain: 'decortro.vn',
            badgeLabel: t('pub.blog.badges.ad'),
            highlight: t('pub.blog.ads.decortro.highlight'),
            title: t('pub.blog.ads.decortro.title'),
            description: t('pub.blog.ads.decortro.description'),
            ctaLabel: t('pub.blog.ads.decortro.cta'),
            variant: 'dark',
            iconName: 'lamp',
        },
        {
            id: 'unijob-parttime',
            sponsor: 'UniJob',
            domain: 'unijob.vn',
            badgeLabel: t('pub.blog.badges.sponsored'),
            title: t('pub.blog.ads.unijob.title'),
            description: t('pub.blog.ads.unijob.description'),
            ctaLabel: t('pub.blog.ads.unijob.cta'),
            variant: 'indigo',
            iconName: 'briefcase',
        },
    ];
}

export function getBottomLeaderboardAd(t: TFunction): MockAdBanner {
    return {
        id: 'giadungxanh-promo',
        sponsor: 'GiaDungXanh',
        domain: 'giadungxanh.vn',
        badgeLabel: t('pub.blog.badges.ad'),
        highlight: t('pub.blog.ads.giadungxanh.highlight'),
        title: t('pub.blog.ads.giadungxanh.title'),
        description: t('pub.blog.ads.giadungxanh.description'),
        ctaLabel: t('pub.blog.ads.giadungxanh.cta'),
        variant: 'light',
        iconName: 'bag',
    };
}

const staticT = i18n.t.bind(i18n) as TFunction;
export const BLOG_QUICK_TOPICS: QuickTopic[] = getBlogQuickTopics(staticT);
export const FALLBACK_PROVINCE_OPTIONS: string[] = getFallbackProvinceOptions(staticT).map((p) => p.value);
export const LEFT_RAIL_ADS: MockAdBanner[] = getLeftRailAds(staticT);
export const RIGHT_RAIL_ADS: MockAdBanner[] = getRightRailAds(staticT);
export const BOTTOM_LEADERBOARD_AD: MockAdBanner = getBottomLeaderboardAd(staticT);

export function estimateReadingMinutes(content: string): number {
    const words = content.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.ceil(words / 220));
}
