import { useRef, useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, X, ImagePlus } from 'lucide-react';
import { uploadImageRequest } from '@/lib/api';

interface MultiImageUploadProps {
    value: string[];
    onChange: (urls: string[]) => void;
    label?: string;
    accept?: string;
    maxImages?: number;
    maxSizeMB?: number;
}

const DEFAULT_ACCEPT = 'image/jpeg,image/jpg,image/png,image/gif,image/webp';

export function MultiImageUpload({
    value,
    onChange,
    label,
    accept = DEFAULT_ACCEPT,
    maxImages = 10,
    maxSizeMB = 5,
}: MultiImageUploadProps) {
    const { t } = useTranslation();
    const resolvedLabel = label !== undefined ? label : t('shared.multiUpload.defaultLabel');
    const inputRef = useRef<HTMLInputElement>(null);
    const [uploading, setUploading] = useState(false);
    const [uploadCount, setUploadCount] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [overallProgress, setOverallProgress] = useState(0);
    const [uploadingFiles, setUploadingFiles] = useState<
        Array<{ id: string; name: string; previewUrl: string; progress: number }>
    >([]);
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
        };
    }, []);

    const handleFilesChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = e.target.files;
        if (!files || files.length === 0) {
            return;
        }

        // Convert to array NGAY LẬP TỨC - trước reset!
        const filesArray = Array.from(files);

        // Reset the input AFTER Array.from
        e.target.value = '';

        setError(null);

        const remaining = maxImages - value.length;
        if (remaining <= 0) {
            setError(t('shared.multiUpload.maxImagesError', { maxImages }));
            return;
        }

        const selectedFiles = filesArray.slice(0, remaining);

        // Validate sizes
        const oversized = selectedFiles.find((f) => f.size > maxSizeMB * 1024 * 1024);
        if (oversized) {
            const msg = t('shared.multiUpload.oversizedError', { name: oversized.name, maxSizeMB });
            setError(msg);
            return;
        }

        const tempPreviews = selectedFiles.map((file, idx) => ({
            id: `temp-${Date.now()}-${idx}-${Math.random()}`,
            name: file.name,
            previewUrl: URL.createObjectURL(file),
            progress: 10,
        }));

        setUploadingFiles(tempPreviews);
        setUploading(true);
        setUploadCount(selectedFiles.length);
        setOverallProgress(10);

        clearTimer();
        // Giả lập % upload tăng dần mượt mà và chậm lại khi gần đến 92% chờ server phản hồi
        progressTimerRef.current = setInterval(() => {
            setUploadingFiles((prev) => {
                if (prev.length === 0) return prev;
                const updated = prev.map((item) => {
                    if (item.progress >= 92) return item;
                    const inc = Math.floor(Math.random() * 6) + 4;
                    return { ...item, progress: Math.min(item.progress + inc, 92) };
                });
                const avg = Math.round(
                    updated.reduce((sum, item) => sum + item.progress, 0) / updated.length
                );
                setOverallProgress(avg);
                return updated;
            });
        }, 120);

        try {
            // Upload song song tất cả ảnh
            const uploadPromises = selectedFiles.map(async (file, index) => {
                try {
                    const result = await uploadImageRequest(file);
                    setUploadingFiles((prev) =>
                        prev.map((item, idx) => (idx === index ? { ...item, progress: 100 } : item))
                    );
                    return { status: 'fulfilled' as const, value: result };
                } catch (err) {
                    return { status: 'rejected' as const, reason: err };
                }
            });

            const results = await Promise.all(uploadPromises);

            clearTimer();
            setOverallProgress(100);
            setUploadingFiles((prev) => prev.map((item) => ({ ...item, progress: 100 })));

            // Chờ 300ms để người dùng nhìn thấy trạng thái 100% hoàn thành
            await new Promise((resolve) => setTimeout(resolve, 300));

            const newUrls: string[] = [];
            const errors: string[] = [];

            results.forEach((result, index) => {
                if (result.status === 'fulfilled') {
                    newUrls.push(result.value.url);
                } else {
                    const errMsg = result.reason instanceof Error
                        ? result.reason.message
                        : t('shared.multiUpload.uploadFileError', { name: selectedFiles[index].name });
                    console.error(`Upload failed for ${selectedFiles[index].name}:`, result.reason);
                    errors.push(errMsg);
                }
            });

            if (newUrls.length > 0) {
                onChange([...value, ...newUrls]);
            }
            if (errors.length > 0) {
                setError(errors.join('; '));
            }
        } catch (err) {
            console.error('Unexpected upload error:', err);
            setError(err instanceof Error ? err.message : t('shared.multiUpload.unknownError'));
        } finally {
            clearTimer();
            tempPreviews.forEach((item) => URL.revokeObjectURL(item.previewUrl));
            setUploadingFiles([]);
            setUploading(false);
            setUploadCount(0);
            setOverallProgress(0);
        }
    };

    const removeImage = (index: number) => {
        onChange(value.filter((_, i) => i !== index));
    };

    const handleClickUpload = () => {
        if (inputRef.current) {
            inputRef.current.click();
        }
    };

    const canAddMore = value.length < maxImages && !uploading;

    return (
        <div>
            {resolvedLabel && (
                <label className="block text-sm font-medium text-slate-700 mb-1.5">{resolvedLabel}</label>
            )}

            {/* Image preview grid */}
            {(value.length > 0 || uploadingFiles.length > 0) && (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-3 mb-3">
                    {value.map((url, index) => (
                        <div key={url} className="group relative">
                            <img
                                src={url}
                                alt={`Rental image ${index + 1}`}
                                crossOrigin="anonymous"
                                className="w-full aspect-square rounded-xl object-cover border border-slate-200"
                            />
                            <button
                                type="button"
                                onClick={() => removeImage(index)}
                                disabled={uploading}
                                className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-md hover:bg-rose-600 disabled:hidden"
                                title={t('shared.multiUpload.removeImage')}
                            >
                                <X className="w-3.5 h-3.5" strokeWidth={2.5} />
                            </button>
                        </div>
                    ))}

                    {/* Temporary uploading items with individual % and progress bar */}
                    {uploadingFiles.map((item) => (
                        <div
                            key={item.id}
                            className="relative aspect-square rounded-xl overflow-hidden border border-primary/40 bg-slate-900 shadow-inner"
                        >
                            <img
                                src={item.previewUrl}
                                alt={item.name}
                                className="w-full h-full object-cover filter brightness-[0.4] blur-[0.5px]"
                            />
                            <div className="absolute inset-0 flex flex-col items-center justify-center p-2 text-white">
                                <Loader2 className="w-5 h-5 animate-spin text-white mb-1" />
                                <span className="text-xs font-bold tabular-nums drop-shadow">
                                    {item.progress}%
                                </span>
                                <div className="w-4/5 h-1.5 bg-white/30 rounded-full mt-1.5 overflow-hidden">
                                    <div
                                        className="h-full bg-white rounded-full transition-all duration-150 ease-out"
                                        style={{ width: `${item.progress}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Overall progress indicator bar */}
            {uploading && (
                <div className="mb-3 p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-700">
                        <span className="flex items-center gap-1.5">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                            {t('shared.multiUpload.uploadingCountProgress', { count: uploadCount, progress: overallProgress })}
                        </span>
                        <span className="font-semibold text-primary tabular-nums">{overallProgress}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div
                            className="bg-primary h-full rounded-full transition-all duration-150 ease-out"
                            style={{ width: `${overallProgress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Hidden file input */}
            <input
                ref={inputRef}
                type="file"
                accept={accept}
                multiple
                onChange={handleFilesChange}
                disabled={!canAddMore}
                className="hidden"
            />

            {/* Upload trigger button */}
            {value.length < maxImages && (
                <button
                    type="button"
                    onClick={handleClickUpload}
                    disabled={!canAddMore}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:border-slate-400 transition-colors text-sm font-medium w-full justify-center ${!canAddMore ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
                        }`}
                >
                    {uploading ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin text-primary" />
                            <span>{t('shared.multiUpload.uploadingCountShort', { count: uploadCount, progress: overallProgress })}</span>
                        </>
                    ) : (
                        <>
                            <ImagePlus className="w-4 h-4" strokeWidth={2} />
                            <span>{t('shared.multiUpload.addImages', { count: value.length, maxImages })}</span>
                        </>
                    )}
                </button>
            )}

            {error && <p className="mt-1.5 text-sm text-rose-600">{error}</p>}
            <p className="mt-1 text-xs text-slate-400">
                {t('shared.multiUpload.cloudinaryHint', { maxSizeMB })}
            </p>
        </div>
    );
}
