import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
    Table,
    Button,
    Space,
    Modal,
    Form,
    Input,
    message,
    Popconfirm,
    Tooltip,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
    PlusOutlined,
    EditOutlined,
    DeleteOutlined,
} from '@ant-design/icons';
import {
    getAmenities,
    createAmenity,
    updateAmenity,
    deleteAmenity,
    type Amenity,
} from './shared/admin-api';
import { PageHeader } from './shared/PageHeader';


export function AdminAmenitiesPage() {
    const { t } = useTranslation();
    const [amenities, setAmenities] = useState<Amenity[]>([]);
    const [loading, setLoading] = useState(true);

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [editingAmenity, setEditingAmenity] = useState<Amenity | null>(null);
    const [modalLoading, setModalLoading] = useState(false);
    const [form] = Form.useForm();

    // Initial load - empty dependency array, only runs once
    useEffect(() => {
        let cancelled = false;
        const fetchData = async () => {
            setLoading(true);
            const data = await getAmenities();
            if (!cancelled) {
                setAmenities(data);
                setLoading(false);
            }
        };
        fetchData();
        return () => { cancelled = true; };
    }, []);

    const loadAmenities = async () => {
        setLoading(true);
        const data = await getAmenities();
        setAmenities(data);
        setLoading(false);
    };

    const openCreateModal = () => {
        setEditingAmenity(null);
        form.resetFields();
        setModalOpen(true);
    };

    const openEditModal = (amenity: Amenity) => {
        setEditingAmenity(amenity);
        form.setFieldsValue({
            name: amenity.name,
        });
        setModalOpen(true);
    };

    const handleSubmit = async (values: { name: string }) => {
        setModalLoading(true);
        let result;

        if (editingAmenity) {
            result = await updateAmenity(editingAmenity.id, values);
        } else {
            result = await createAmenity(values);
        }

        setModalLoading(false);

        if (result.success) {
            message.success(result.message);
            setModalOpen(false);
            loadAmenities();
        } else {
            message.error(result.message);
        }
    };

    const handleDelete = async (amenity: Amenity) => {
        const result = await deleteAmenity(amenity.id);
        if (result.success) {
            message.success(result.message);
            loadAmenities();
        } else {
            message.error(result.message);
        }
    };

    const columns: ColumnsType<Amenity> = [
        {
            title: t('adm.amenities.table.name'),
            dataIndex: 'name',
            key: 'name',
        },
        {
            title: t('adm.amenities.table.actions'),
            key: 'actions',
            width: 120,
            align: 'right',
            render: (_, record) => (
                <Space size={4}>
                    <Tooltip title={t('adm.common.edit')}>
                        <Button
                            type="text"
                            icon={<EditOutlined />}
                            onClick={() => openEditModal(record)}
                            aria-label={t('adm.common.edit')}
                        />
                    </Tooltip>
                    <Popconfirm
                        title={t('adm.amenities.deleteConfirm.title')}
                        description={t('adm.amenities.deleteConfirm.description', { name: record.name })}
                        onConfirm={() => handleDelete(record)}
                        okText={t('adm.common.delete')}
                        cancelText={t('adm.common.cancel')}
                        okButtonProps={{ danger: true }}
                    >
                        <Tooltip title={t('adm.common.delete')}>
                            <Button
                                type="text"
                                danger
                                icon={<DeleteOutlined />}
                                aria-label={t('adm.common.delete')}
                            />
                        </Tooltip>
                    </Popconfirm>
                </Space>
            ),
        },
    ];

    return (
        <div>
            <PageHeader
                title={t('adm.amenities.title')}
                actions={
                    <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
                        {t('adm.amenities.addBtn')}
                    </Button>
                }
            />

            <Table
                    columns={columns}
                    dataSource={amenities}
                    rowKey="id"
                    loading={loading}
                    pagination={{
                        pageSize: 10,
                        showTotal: (total) => t('adm.amenities.totalText', { total }),
                    }}
                />

            {/* Create/Edit Modal */}
            <Modal
                title={editingAmenity ? t('adm.amenities.modal.editTitle') : t('adm.amenities.modal.createTitle')}
                open={modalOpen}
                onCancel={() => setModalOpen(false)}
                footer={null}
            >
                <Form
                    form={form}
                    layout="vertical"
                    onFinish={handleSubmit}
                    className="mt-4"
                >
                    <Form.Item
                        name="name"
                        label={t('adm.amenities.form.nameLabel')}
                        rules={[{ required: true, message: t('adm.amenities.form.nameRequired') }]}
                    >
                        <Input placeholder={t('adm.amenities.form.namePlaceholder')} />
                    </Form.Item>

                    <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
                        <Space>
                            <Button onClick={() => setModalOpen(false)}>{t('adm.common.cancel')}</Button>
                            <Button type="primary" htmlType="submit" loading={modalLoading}>
                                {editingAmenity ? t('adm.common.update') : t('adm.common.create')}
                            </Button>
                        </Space>
                    </Form.Item>
                </Form>
            </Modal>
        </div>
    );
}
