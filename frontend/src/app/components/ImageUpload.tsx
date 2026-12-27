import { useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Upload, Loader2 } from 'lucide-react';
import { uploadImageRequest } from '@/lib/api';

interface ImageUploadProps {
    value?: string;
    onChange?: (url: string) => void;
    label?: string;
    accept?: string;
    placeholder?: string;
    previewClassName?: string;
    maxSizeMB?: number;
}

const DEFAULT_ACCEPT = 'image/jpeg,image/jpg,image/png,image/gif,image/webp';

export function ImageUpload({
    value = '',
    onChange = () => { },
    label,
    accept = DEFAULT_ACCEPT,
    placeholder,
    previewClassName = 'w-24 h-24 rounded-xl object-cover border border-border',
    maxSizeMB = 5,
}: ImageUploadProps) {
    const { t } = useTranslation();
    const resolvedLabel = label !== undefined ? label : t('shared.upload.imageLabel');
    const resolvedPlaceholder = placeholder ?? t('shared.upload.chooseFromComputer');
    const inputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [tempPreview, setTempPreview] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

    const clearTimer = () => {
        if (progressTimerRef.current) {
            clearInterval(progressTimerRef.current);
            progressTimerRef.current = null;
        }
    };

    useEffect(() => {
        return () => {
            clearTimer();
            if (tempPreview) {
                URL.revokeObjectURL(tempPreview);
            }
        };
    }, [tempPreview]);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        e.target.value = '';
        setError(null);
        if (!file) return;

        if (file.size > maxSizeMB * 1024 * 1024) {
            setError(t('shared.upload.maxSizeError', { maxSizeMB }));
            return;
        }

        const objectUrl = URL.createObjectURL(file);
        setTempPreview(objectUrl);
        setUploading(true);
        setProgress(10);

        clearTimer();
        // Giả lập % upload tăng dần mượt mà và chậm lại khi gần đến 92% chờ server phản hồi
        progressTimerRef.current = setInterval(() => {
            setProgress((prev) => {
                if (prev >= 92) return 92;
                const increment = Math.floor(Math.random() * 8) + 4;
                return Math.min(prev + increment, 92);
            });
        }, 120);

        try {
            const { url } = await uploadImageRequest(file);
            clearTimer();
            setProgress(100);

            // Chờ 300ms để người dùng nhìn thấy trạng thái 100% hoàn thành
            await new Promise((resolve) => setTimeout(resolve, 300));
            onChange(url);
        } catch (err) {
            clearTimer();
            setError(err instanceof Error ? err.message : t('shared.upload.uploadFailed'));
        } finally {
            clearTimer();
            setUploading(false);
            setProgress(0);
            URL.revokeObjectURL(objectUrl);
            setTempPreview(null);
        }
    };

    return (
        <div>
            {resolvedLabel && (
                <label className="block text-sm font-medium text-foreground mb-1.5">{resolvedLabel}</label>
            )}
            <div className="flex flex-wrap items-center gap-4">
                {(value || uploading || tempPreview) && (
                    <div className="relative">
                        {uploading ? (
                            <div
                                className={`${previewClassName} relative overflow-hidden flex flex-col items-center justify-center bg-muted border border-primary/30`}
                            >
                                {tempPreview && (
                                    <img
                                        src={tempPreview}
                                        alt={t('shared.upload.uploadingAlt')}
                                        className="absolute inset-0 w-full h-full object-cover filter brightness-[0.4] blur-[0.5px]"
                                    />
                                )}
                                <div className="relative z-10 flex flex-col items-center justify-center text-white">
                                    <Loader2 className="w-5 h-5 animate-spin text-white mb-1" />
                                    <span className="text-xs font-bold tabular-nums drop-shadow">
                                        {progress}%
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <img
                                src={value}
                                alt="Preview"
                                crossOrigin="anonymous"
                                className={previewClassName}
                            />
                        )}
                    </div>
                )}
                <div className="flex flex-col gap-1.5">
                    <input
                        ref={inputRef}
                        type="file"
                        accept={accept}
                        onChange={handleFileChange}
                        disabled={uploading}
                        className="hidden"
                    />
                    <button
                        type="button"
                        onClick={() => inputRef.current?.click()}
                        disabled={uploading}
                        className="flex items-center gap-2 px-4 py-2.5 rounded-xl border border-border bg-card text-foreground hover:bg-muted transition-colors text-sm font-medium disabled:opacity-60"
                    >
                        {uploading ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin text-primary" />
                                <span>{t('shared.upload.uploadingProgress', { progress })}</span>
                            </>
                        ) : (
                            <>
                                <Upload className="w-4 h-4" strokeWidth={2} />
                                <span>{resolvedPlaceholder}</span>
                            </>
                        )}
                    </button>
                    {uploading && (
                        <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                                className="h-full bg-primary rounded-full transition-all duration-150 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    )}
                    {!uploading && value && (
                        <button
                            type="button"
                            onClick={() => onChange('')}
                            className="text-xs text-muted-foreground hover:text-destructive transition-colors text-left"
                        >
                            {t('shared.upload.removeImage')}
                        </button>
                    )}
                </div>
            </div>
            {error && (
                <p className="mt-1.5 text-sm text-destructive">{error}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
                {t('shared.upload.cloudinaryHint', { maxSizeMB })}
            </p>
        </div>
    );
}
