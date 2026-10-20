import { useEffect, useState } from 'react';
import { Button, Input, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { getModeratorKpis, type ModeratorKpiItem } from './shared/admin-api';
import { useTranslation } from 'react-i18next';
import { PageHeader } from './shared/PageHeader';
import { StatusPill } from './shared/StatusPill';

function formatDuration(ms: number | null) {
    if (ms == null || !Number.isFinite(ms) || ms < 0) return 'N/A';
    const minutes = Math.round(ms / 60000);
    if (minutes < 60) return `${minutes} phút`;
    const hours = (minutes / 60).toFixed(1);
    return `${hours} giờ`;
}

export function AdminModeratorsPage() {
    const { t } = useTranslation();
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState<ModeratorKpiItem[]>([]);

    const loadData = async () => {
        setLoading(true);
        const result = await getModeratorKpis({
            from: from || undefined,
            to: to || undefined,
        });
        setData(result?.moderators || []);
        setLoading(false);
    };

    useEffect(() => {
        void loadData();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const columns: ColumnsType<ModeratorKpiItem> = [
        {
            title: t('admin.moderators.table.moderator'),
            key: 'moderator',
            render: (_, row) => (
                <div className="min-w-0">
                    <div className="truncate font-medium text-foreground">{row.fullName}</div>
                    <div className="truncate text-xs text-muted-foreground">{row.email}</div>
                </div>
            ),
        },
        {
            title: t('admin.moderators.table.status'),
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => (
                <StatusPill tone={status === 'ACTIVE' ? 'success' : 'default'}>{status}</StatusPill>
            ),
        },
        {
            title: t('admin.moderators.table.openAssigned'),
            dataIndex: ['queue', 'openAssigned'],
            key: 'openAssigned',
            align: 'right',
            className: 'tabular-nums',
        },
        {
            title: t('admin.moderators.table.resolvedInRange'),
            dataIndex: ['queue', 'resolvedInRange'],
            key: 'resolvedInRange',
            align: 'right',
            className: 'tabular-nums',
        },
        {
            title: t('admin.moderators.table.escalatedInRange'),
            dataIndex: ['queue', 'escalatedInRange'],
            key: 'escalatedInRange',
            align: 'right',
            className: 'tabular-nums',
        },
        {
            title: t('admin.moderators.table.avgResolution'),
            dataIndex: ['queue', 'avgResolutionMs'],
            key: 'avgResolutionMs',
            align: 'right',
            className: 'tabular-nums',
            render: (value: number | null) => formatDuration(value),
        },
    ];

    return (
        <div>
            <PageHeader title={t('admin.moderators.title')} description={t('admin.moderators.subtitle')} />

            <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <Input
                    type="date"
                    value={from}
                    onChange={(e) => setFrom(e.target.value)}
                    className="w-[180px]"
                />
                <Input
                    type="date"
                    value={to}
                    onChange={(e) => setTo(e.target.value)}
                    className="w-[180px]"
                />
                <Button type="primary" onClick={() => void loadData()} loading={loading}>
                    {t('admin.moderators.filters.apply')}
                </Button>
            </div>

            <Table
                rowKey="id"
                columns={columns}
                dataSource={data}
                loading={loading}
                pagination={{ pageSize: 10 }}
                scroll={{ x: 'max-content' }}
            />
        </div>
    );
}
