import { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { getLandlordRentalDocumentsRequest } from '@/lib/api';
import { Eye } from 'lucide-react';

interface DocumentInfo {
    id: string;
    documentType: string;
    status: string;
    signedUrl: string | null;
    uploadedAt: string;
}

interface Props {
    rentalId: string;
}

const getStatusBadge = (status: string, t: TFunction) => {
    switch (status) {
        case 'APPROVED':
            return <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">{t('ll.documentsViewer.status.APPROVED')}</span>;
        case 'REJECTED':
            return <span className="rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-800">{t('ll.documentsViewer.status.REJECTED')}</span>;
        default:
            return <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">{t('ll.documentsViewer.status.PENDING')}</span>;
    }
};

export function LandlordDocumentsViewer({ rentalId }: Props) {
    const { t } = useTranslation();
    const [documents, setDocuments] = useState<DocumentInfo[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const documentCategories = useMemo(
        () => [
            { key: 'CCCD' as const, label: t('ll.shared.documents.cccdLabel'), description: t('ll.shared.documents.cccdDesc') },
            { key: 'SO_DO' as const, label: t('ll.shared.documents.soDoLabel'), description: t('ll.shared.documents.soDoDesc') },
            { key: 'GPKD' as const, label: t('ll.shared.documents.gpkdLabel'), description: t('ll.shared.documents.gpkdDesc') },
            { key: 'OTHER' as const, label: t('ll.shared.documents.otherLabel'), description: t('ll.shared.documents.otherDesc') },
        ],
        [t]
    );

    useEffect(() => {
        let active = true;
        const fetchDocs = async () => {
            try {
                const res = await getLandlordRentalDocumentsRequest(rentalId);
                if (active) setDocuments(res.data.documents || []);
            } catch (err) {
                if (active) setError(err instanceof Error ? err.message : t('ll.documentsViewer.loadError'));
            } finally {
                if (active) setLoading(false);
            }
        };

        if (rentalId) fetchDocs();

        return () => { active = false; };
    }, [rentalId, t]);

    if (loading) return <div className="h-32 animate-pulse rounded-md bg-muted" />;
    if (error) return <div className="rounded-md bg-red-50 p-2.5 text-sm text-red-800">{error}</div>;

    const groupedDocs = {
        CCCD: documents.filter(d => d.documentType === 'CCCD'),
        SO_DO: documents.filter(d => d.documentType === 'SO_DO'),
        GPKD: documents.filter(d => d.documentType === 'GPKD'),
        OTHER: documents.filter(d => !['CCCD', 'SO_DO', 'GPKD'].includes(d.documentType))
    };

    return (
        <div className="rounded-md border border-border bg-muted p-4">
            <h4 className="mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                <Eye size={16} className="text-muted-foreground" />
                {t('ll.documentsViewer.heading')}
            </h4>

            <div className="grid gap-2.5 md:grid-cols-2">
                {documentCategories.map((cat) => {
                    const docs = groupedDocs[cat.key];
                    return (
                        <div key={cat.key} className="rounded-md border border-border bg-card p-2.5">
                            <label className="block text-sm font-medium text-foreground">{cat.label}</label>

                            {docs.length > 0 ? (
                                <div className="mt-2.5 grid grid-cols-2 gap-2">
                                    {docs.map(doc => (
                                        <div key={doc.id} className="group relative block overflow-hidden rounded-md border border-border bg-card transition-colors hover:border-muted-foreground">
                                            {doc.signedUrl ? (
                                                <img
                                                    src={doc.signedUrl}
                                                    alt={cat.label}
                                                    crossOrigin="anonymous"
                                                    className="w-full h-24 object-cover"
                                                    onError={(e) => {
                                                        (e.target as HTMLImageElement).style.display = 'none';
                                                        (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
                                                    }}
                                                />
                                            ) : null}
                                            <div className={`${doc.signedUrl ? 'hidden' : ''} flex h-24 w-full items-center justify-center bg-muted text-xs text-muted-foreground`}>
                                                {t('ll.documentsViewer.imageLoadError')}
                                            </div>

                                            <div className="absolute inset-0 pointer-events-none bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
                                                <a href={doc.signedUrl || '#'} target="_blank" rel="noreferrer" className="pointer-events-auto text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity bg-black/50 px-2 py-1 rounded hover:bg-black/70">
                                                    {t('ll.documentsViewer.viewOriginal')}
                                                </a>
                                            </div>

                                            <div className="flex items-center justify-between border-t border-border px-2 py-1.5">
                                                <span className="truncate pr-1 text-xs text-muted-foreground">{t('ll.documentsViewer.submitted')}</span>
                                                {getStatusBadge(doc.status, t)}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="mt-2.5 flex h-24 items-center justify-center rounded-md border border-dashed border-border bg-muted">
                                    <span className="text-xs text-muted-foreground">{t('ll.documentsViewer.noDocuments')}</span>
                                </div>
                            )}

                            <div className="mt-1.5 text-xs text-muted-foreground">
                                {cat.description}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
