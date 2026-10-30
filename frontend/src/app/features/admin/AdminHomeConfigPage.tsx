import { useEffect, useMemo, useState } from 'react';
import { Alert, Button, Form, Input, Spin, Switch, message } from 'antd';
import { useTranslation } from 'react-i18next';
import { ImageUpload } from '@/app/components/ImageUpload';
import { getSystemSettings, updateSystemSettings } from './shared/admin-api';
import { PageHeader } from './shared/PageHeader';

type HomeSectionKey = 'hero' | 'aiFeature' | 'featuredRooms' | 'recommendedRooms' | 'popularAreas' | 'whyRentMate';

const HOME_SECTION_KEYS: HomeSectionKey[] = [
    'hero',
    'aiFeature',
    'featuredRooms',
    'recommendedRooms',
    'popularAreas',
    'whyRentMate',
];

type FormValues = {
    enabled: boolean;
    title: string;
    subtitle: string;
    imageUrl: string;
    ctaText: string;
    ctaLink: string;
    sections: Record<HomeSectionKey, boolean>;
};

function defaultSections(): Record<HomeSectionKey, boolean> {
    return {
        hero: true,
        aiFeature: true,
        featuredRooms: true,
        recommendedRooms: true,
        popularAreas: true,
        whyRentMate: true,
    };
}

export function AdminHomeConfigPage() {
    const { t } = useTranslation();
    const [form] = Form.useForm<FormValues>();
    const imageUrl = Form.useWatch('imageUrl', form);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const sectionLabels: Record<HomeSectionKey, string> = useMemo(
        () => ({
            hero: t('admin.homeConfig.sections.hero'),
            aiFeature: t('admin.homeConfig.sections.aiFeature'),
            featuredRooms: t('admin.homeConfig.sections.featuredRooms'),
            recommendedRooms: t('admin.homeConfig.sections.recommendedRooms'),
            popularAreas: t('admin.homeConfig.sections.popularAreas'),
            whyRentMate: t('admin.homeConfig.sections.whyRentMate'),
        }),
        [t]
    );

    const loadSettings = async () => {
        setLoading(true);
        const data = await getSystemSettings();
        if (data) {
            const banner = data.settings['site.homeBanner'];
            const layoutSections = data.settings['site.homeLayout']?.sections || [];
            const sectionMap = defaultSections();
            for (const section of layoutSections) {
                if (HOME_SECTION_KEYS.includes(section.key as HomeSectionKey)) {
                    sectionMap[section.key as HomeSectionKey] = section.enabled !== false;
                }
            }

            form.setFieldsValue({
                enabled: banner?.enabled !== false,
                title: banner?.title || '',
                subtitle: banner?.subtitle || '',
                imageUrl: banner?.imageUrl || '',
                ctaText: banner?.ctaText || '',
                ctaLink: banner?.ctaLink || '',
                sections: sectionMap,
            });
        }
        setLoading(false);
    };

    useEffect(() => {
        void loadSettings();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const onSave = async () => {
        const values = await form.validateFields();
        setSaving(true);

        const payloadSections = HOME_SECTION_KEYS.map((key) => ({
            key,
            enabled: values.sections?.[key] !== false,
        }));

        const result = await updateSystemSettings({
            settings: {
                'site.homeBanner': {
                    enabled: values.enabled,
                    title: values.title || '',
                    subtitle: values.subtitle || '',
                    imageUrl: values.imageUrl || '',
                    ctaText: values.ctaText || '',
                    ctaLink: values.ctaLink || '',
                },
                'site.homeLayout': {
                    sections: payloadSections,
                },
            },
        });

        setSaving(false);
        if (!result.success) {
            message.error(result.message);
            return;
        }

        try {
            localStorage.setItem('rentmate_site_config', JSON.stringify({
                homeBanner: {
                    enabled: values.enabled,
                    title: values.title || '',
                    subtitle: values.subtitle || '',
                    imageUrl: values.imageUrl || '',
                    ctaText: values.ctaText || '',
                    ctaLink: values.ctaLink || '',
                },
                homeLayout: {
                    sections: payloadSections,
                },
                updatedAt: new Date().toISOString(),
            }));
        } catch {
            // ignore
        }

        message.success(result.message);
        await loadSettings();
    };

    return (
        <div>
            <PageHeader title={t('admin.homeConfig.title')} description={t('admin.homeConfig.subtitle')} />

            <Spin spinning={loading}>
                <div className="max-w-2xl">
                <Alert
                    type="info"
                    showIcon
                    title={t('admin.homeConfig.notice')}
                    className="mb-6.5"
                />

                <Form form={form} layout="vertical" initialValues={{ sections: defaultSections(), enabled: true }}>
                    <h2 className="m-0 mb-3 text-sm font-semibold text-foreground sm:text-base">{t('admin.homeConfig.bannerSection')}</h2>

                    <Form.Item label={t('admin.homeConfig.fields.enabled')} name="enabled" valuePropName="checked">
                        <Switch />
                    </Form.Item>

                    <Form.Item
                        label={t('admin.homeConfig.fields.title')}
                        name="title"
                        rules={[{ max: 120, message: t('admin.homeConfig.validation.titleMax') }]}
                    >
                        <Input maxLength={120} />
                    </Form.Item>

                    <Form.Item
                        label={t('admin.homeConfig.fields.subtitle')}
                        name="subtitle"
                        rules={[{ max: 220, message: t('admin.homeConfig.validation.subtitleMax') }]}
                    >
                        <Input.TextArea maxLength={220} rows={3} />
                    </Form.Item>

                    <Form.Item label={t('admin.homeConfig.fields.imageUrl')} name="imageUrl">
                        <ImageUpload
                            value={imageUrl || ''}
                            onChange={(url) => form.setFieldValue('imageUrl', url)}
                            label=""
                            placeholder={t('admin.homeConfig.fields.uploadPlaceholder')}
                        />
                    </Form.Item>

                    <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
                        <Form.Item
                            label={t('admin.homeConfig.fields.ctaText')}
                            name="ctaText"
                            rules={[{ max: 40, message: t('admin.homeConfig.validation.ctaTextMax') }]}
                        >
                            <Input maxLength={40} />
                        </Form.Item>
                        <Form.Item
                            label={t('admin.homeConfig.fields.ctaLink')}
                            name="ctaLink"
                            rules={[{ type: 'url', message: t('admin.homeConfig.validation.ctaLinkUrl') }]}
                        >
                            <Input placeholder="https://..." />
                        </Form.Item>
                    </div>

                    <h2 className="m-0 mt-6 mb-2.5 text-sm font-semibold text-foreground sm:text-base">{t('admin.homeConfig.layoutSection')}</h2>
                    <div className="divide-y divide-border rounded-lg border border-border">
                        {HOME_SECTION_KEYS.map((key) => (
                            <div key={key} className="flex items-center justify-between gap-4 px-4 py-2.5">
                                <span className="text-sm text-foreground">{sectionLabels[key]}</span>
                                <Form.Item name={['sections', key]} valuePropName="checked" noStyle>
                                    <Switch size="small" aria-label={sectionLabels[key]} />
                                </Form.Item>
                            </div>
                        ))}
                    </div>

                    <div className="mt-6.5 border-t border-border pt-4">
                        <Button type="primary" onClick={() => void onSave()} loading={saving}>
                            {t('admin.homeConfig.save')}
                        </Button>
                    </div>
                </Form>
                </div>
            </Spin>
        </div>
    );
}
