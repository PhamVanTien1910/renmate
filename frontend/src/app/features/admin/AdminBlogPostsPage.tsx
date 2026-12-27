import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, Form, Input, Modal, Select, Space, Table, Tooltip, message } from 'antd';
import type { ColumnsType, TablePaginationConfig } from 'antd/es/table';
import { EditOutlined, PlusOutlined, DeleteOutlined, EyeOutlined } from '@ant-design/icons';
import { ImageUpload } from '@/app/components/ImageUpload';
import {
    createBlogPostRequest,
    deleteBlogPostRequest,
    getAdminBlogPostsRequest,
    updateBlogPostRequest,
    type BlogPostItem,
} from '@/lib/api';
import { PageHeader } from './shared/PageHeader';
import { StatusPill } from './shared/StatusPill';

const { TextArea } = Input;

const STATUS_COLOR: Record<string, string> = {
    DRAFT: 'default',
    PUBLISHED: 'success',
    ARCHIVED: 'default',
};

interface BlogFormValues {
    title: string;
    slug?: string;
    excerpt?: string;
    content: string;
    coverImageUrl?: string;
    status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
    categoryName?: string;
    tagNames?: string;
}

export function AdminBlogPostsPage() {
    const { t, i18n } = useTranslation();
    const locale = i18n.resolvedLanguage === 'en' ? 'en-US' : 'vi-VN';
    const [form] = Form.useForm<BlogFormValues>();

    const statusOptions = useMemo(
        () =>
            [
                { value: 'DRAFT', label: t('adm.blogs.status.DRAFT') },
                { value: 'PUBLISHED', label: t('adm.blogs.status.PUBLISHED') },
                { value: 'ARCHIVED', label: t('adm.blogs.status.ARCHIVED') },
            ] as const,
        [t]
    );
    const coverImageUrl = Form.useWatch('coverImageUrl', form) || '';
    const [posts, setPosts] = useState<BlogPostItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingPost, setEditingPost] = useState<BlogPostItem | null>(null);
    const [modalLoading, setModalLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [appliedSearch, setAppliedSearch] = useState('');
    const [statusFilter, setStatusFilter] = useState<string | undefined>();
    const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 });

    const loadPosts = async (page = 1) => {
        setLoading(true);
        const res = await getAdminBlogPostsRequest({
            page,
            limit: 10,
            search: appliedSearch || undefined,
            status: statusFilter as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | undefined,
        });
        setPosts(res.data || []);
        setPagination(res.pagination || { page: 1, limit: 10, total: 0, totalPages: 0 });
        setLoading(false);
    };

    useEffect(() => {
        loadPosts(1);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [appliedSearch, statusFilter]);

    const openCreateModal = () => {
        setEditingPost(null);
        form.resetFields();
        form.setFieldsValue({ status: 'DRAFT' } as BlogFormValues);
        setModalOpen(true);
    };

    const openEditModal = (post: BlogPostItem) => {
        setEditingPost(post);
        form.setFieldsValue({
            title: post.title,
            slug: post.slug,
            excerpt: post.excerpt || '',
            content: post.content,
            coverImageUrl: post.coverImageUrl || '',
            status: post.status,
            categoryName: post.category?.name || '',
            tagNames: post.tags.map((t) => t.name).join(', '),
        });
        setModalOpen(true);
    };

    const handleModalOk = async () => {
        try {
            const values = await form.validateFields();
            setModalLoading(true);
            const payload = {
                title: values.title,
                slug: values.slug || undefined,
                excerpt: values.excerpt || undefined,
                content: values.content,
                coverImageUrl: values.coverImageUrl || undefined,
                status: values.status,
                categoryName: values.categoryName || undefined,
                tagNames: values.tagNames
                    ? values.tagNames.split(',').map((t) => t.trim()).filter(Boolean)
                    : [],
            };

            if (editingPost) {
                await updateBlogPostRequest(editingPost.id, payload);
                message.success(t('adm.blogs.messages.updated'));
            } else {
                await createBlogPostRequest(payload);
                message.success(t('adm.blogs.messages.created'));
            }

            setModalOpen(false);
            setEditingPost(null);
            form.resetFields();
            loadPosts(pagination.page || 1);
        } catch (err) {
            if (err instanceof Error) {
                message.error(err.message);
            }
        } finally {
            setModalLoading(false);
        }
    };

    const handleDelete = async (post: BlogPostItem) => {
        Modal.confirm({
            title: t('adm.blogs.deleteConfirm.title'),
            content: t('adm.blogs.deleteConfirm.content', { title: post.title }),
            okText: t('adm.common.delete'),
            okType: 'danger',
            cancelText: t('adm.common.cancel'),
            onOk: async () => {
                try {
                    await deleteBlogPostRequest(post.id);
                    message.success(t('adm.blogs.messages.deleted'));
                    loadPosts(pagination.page || 1);
                } catch (err) {
                    message.error(err instanceof Error ? err.message : t('adm.blogs.messages.deleteFailed'));
                }
            },
        });
    };

    const columns = useMemo<ColumnsType<BlogPostItem>>(() => [
        {
            title: t('adm.blogs.table.title'),
            dataIndex: 'title',
            key: 'title',
            render: (value, record) => (
                <div className="min-w-0">
                    <div className="font-medium text-foreground">{value}</div>
                    <div className="truncate text-xs text-muted-foreground">/{record.slug}</div>
                </div>
            ),
        },
        {
            title: t('adm.blogs.table.category'),
            dataIndex: 'category',
            key: 'category',
            render: (category: BlogPostItem['category']) => category?.name || '—',
        },
        {
            title: t('adm.blogs.table.tags'),
            dataIndex: 'tags',
            key: 'tags',
            render: (tags: BlogPostItem['tags']) => (
                <div className="flex flex-wrap gap-1">
                    {tags.length > 0 ? tags.map((t) => <StatusPill key={t.id}>{t.name}</StatusPill>) : '—'}
                </div>
            ),
        },
        {
            title: t('adm.blogs.table.status'),
            dataIndex: 'status',
            key: 'status',
            render: (status: BlogPostItem['status']) => (
                <StatusPill tone={STATUS_COLOR[status] || 'default'}>
                    {statusOptions.find((o) => o.value === status)?.label ?? status}
                </StatusPill>
            ),
        },
        {
            title: t('adm.blogs.table.updatedAt'),
            dataIndex: 'updatedAt',
            key: 'updatedAt',
            align: 'right',
            render: (value: string | null) => (
                <span className="whitespace-nowrap tabular-nums">
                    {value ? new Date(value).toLocaleDateString(locale) : '—'}
                </span>
            ),
        },
        {
            title: t('adm.blogs.table.actions'),
            key: 'actions',
            align: 'right',
            width: 120,
            render: (_, record) => (
                <Space size={4}>
                    <Tooltip title={t('adm.common.view')}>
                        <Button
                            type="text"
                            aria-label={t('adm.common.view')}
                            icon={<EyeOutlined />}
                            onClick={() => window.open(`/blog/${record.slug}`, '_blank')}
                        />
                    </Tooltip>
                    <Tooltip title={t('adm.common.edit')}>
                        <Button
                            type="text"
                            aria-label={t('adm.common.edit')}
                            icon={<EditOutlined />}
                            onClick={() => openEditModal(record)}
                        />
                    </Tooltip>
                    <Tooltip title={t('adm.common.delete')}>
                        <Button
                            type="text"
                            danger
                            aria-label={t('adm.common.delete')}
                            icon={<DeleteOutlined />}
                            onClick={() => handleDelete(record)}
                        />
                    </Tooltip>
                </Space>
            ),
        },
    ], [pagination.page, t, statusOptions, locale]);

    const handleTableChange = (pag: TablePaginationConfig) => {
        loadPosts(pag.current || 1);
    };

    return (
        <div>
            <PageHeader
                title={t('adm.blogs.title')}
                description={t('adm.blogs.subtitle')}
                actions={
                    <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
                        {t('adm.blogs.createBtn')}
                    </Button>
                }
            />

            <div className="mb-4 flex flex-wrap items-center gap-2.5">
                <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={t('adm.blogs.searchPlaceholder')}
                    style={{ width: 240 }}
                />
                <Button onClick={() => setAppliedSearch(search)}>{t('adm.common.search')}</Button>
                <Select
                    allowClear
                    placeholder={t('adm.blogs.statusPlaceholder')}
                    style={{ width: 180 }}
                    value={statusFilter}
                    onChange={(value) => setStatusFilter(value)}
                    options={statusOptions.map((s) => ({ value: s.value, label: s.label }))}
                />
            </div>

            <Table
                rowKey="id"
                loading={loading}
                columns={columns}
                dataSource={posts}
                pagination={{
                    current: pagination.page,
                    pageSize: pagination.limit,
                    total: pagination.total,
                    showSizeChanger: false,
                }}
                onChange={handleTableChange}
                scroll={{ x: 'max-content' }}
            />

            <Modal
                title={editingPost ? t('adm.blogs.modal.editTitle') : t('adm.blogs.modal.createTitle')}
                open={modalOpen}
                onOk={handleModalOk}
                onCancel={() => setModalOpen(false)}
                confirmLoading={modalLoading}
                okText={editingPost ? t('adm.common.save') : t('adm.common.createShort')}
                cancelText={t('adm.common.cancel')}
                width={720}
            >
                <Form form={form} layout="vertical" initialValues={{ status: 'DRAFT' }}>
                    <Form.Item name="title" label={t('adm.blogs.form.titleLabel')} rules={[{ required: true, message: t('adm.blogs.form.titleRequired') }]}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="slug" label={t('adm.blogs.form.slugLabel')}>
                        <Input />
                    </Form.Item>
                    <Form.Item name="excerpt" label={t('adm.blogs.form.excerptLabel')}>
                        <TextArea rows={2} />
                    </Form.Item>
                    <Form.Item name="content" label={t('adm.blogs.form.contentLabel')} rules={[{ required: true, message: t('adm.blogs.form.contentRequired') }]}>
                        <TextArea rows={6} />
                    </Form.Item>
                    <Form.Item name="coverImageUrl" label={t('adm.blogs.form.coverImageLabel')}>
                        <ImageUpload
                            value={coverImageUrl}
                            onChange={(url) => form.setFieldValue('coverImageUrl', url)}
                        />
                    </Form.Item>
                    <Form.Item name="status" label={t('adm.blogs.form.statusLabel')} rules={[{ required: true }]}>
                        <Select options={statusOptions.map((s) => ({ value: s.value, label: s.label }))} />
                    </Form.Item>
                    <Form.Item name="categoryName" label={t('adm.blogs.form.categoryLabel')}>
                        <Input placeholder={t('adm.blogs.form.categoryPlaceholder')} />
                    </Form.Item>
                    <Form.Item name="tagNames" label={t('adm.blogs.form.tagsLabel')}>
                        <Input placeholder={t('adm.blogs.form.tagsPlaceholder')} />
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}
