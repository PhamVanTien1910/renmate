import React, { useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Image as ImageIcon, X, AlertCircle, CheckCircle, Loader2, Camera, Info, Lock } from 'lucide-react';
import { MAX_IMAGE_SIZE, VALID_IMAGE_TYPES, VIP_IMAGE_SEARCH_ERROR } from '../constants';

interface SearchByImageProps {
    onSearch: (imageFile: File, options?: { district?: string; textHint?: string }) => void;
    isSearching: boolean;
    imageSearchError?: string | null;
    isVip?: boolean;
}

export function SearchByImage({ onSearch, isSearching, imageSearchError = null, isVip = false }: SearchByImageProps) {
    const { t } = useTranslation();
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string>('');
    const [textHint, setTextHint] = useState('');
    const [error, setError] = useState('');
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const validateImage = useCallback((file: File): boolean => {
        if (!VALID_IMAGE_TYPES.includes(file.type)) {
            setError(t('search.image.invalidFormat'));
            return false;
        }
        if (file.size > MAX_IMAGE_SIZE) {
            setError(t('search.image.tooLarge'));
            return false;
        }
        return true;
    }, [t]);

    const handleFileSelect = useCallback((file: File) => {
        setError('');
        if (!validateImage(file)) return;
        setSelectedFile(file);
        const reader = new FileReader();
        reader.onloadend = () => setPreviewUrl(reader.result as string);
        reader.readAsDataURL(file);
    }, [validateImage]);

    const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) handleFileSelect(file);
    };

    const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); };
    const handleDragLeave = (e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); };
    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        if (file) handleFileSelect(file);
    };

    const handleRemoveImage = () => {
        setSelectedFile(null);
        setPreviewUrl('');
        setError('');
        if (fileInputRef.current) fileInputRef.current.value = '';
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        if (!isVip) return;
        if (!selectedFile) { setError(t('search.image.noImage')); return; }
        onSearch(selectedFile, { textHint: textHint.trim() || undefined });
    };

    if (!isVip) {
        return (
            <div className="bg-muted/30 rounded-lg max-w-4xl mx-auto p-6 sm:p-8 text-center">
                <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto mb-3">
                    <Lock className="w-5 h-5 text-muted-foreground" aria-hidden />
                </div>
                <h3 className="text-base font-semibold text-foreground mb-1.5">
                    {t('search.image.vipGateTitle')}
                </h3>
                <p className="text-sm text-muted-foreground max-w-md mx-auto mb-4">{t('search.image.vipGateDesc')}</p>
                <Link
                    to="/vip-plans?source=search_image"
                    className="inline-flex items-center justify-center h-9 px-4 rounded-md bg-primary text-primary-foreground font-medium text-sm hover:bg-primary-hover active:scale-[0.98] transition-colors no-underline"
                >
                    {t('search.image.vipGateCta')}
                </Link>
            </div>
        );
    }

    return (
        <div className="bg-card rounded-lg overflow-hidden max-w-4xl mx-auto">
            <div className="flex items-center justify-between gap-2.5 px-5 py-3.5 bg-muted/40">
                <div>
                    <h3 className="text-sm font-semibold text-foreground mb-0">Tìm kiếm bằng hình ảnh</h3>
                    <p className="text-xs text-muted-foreground mb-0">Tìm phòng có không gian và phong cách tương đồng</p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-primary-soft text-foreground text-xs font-medium shrink-0">
                    VIP
                </span>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4">
                {/* Error */}
                {(error || imageSearchError) && (
                    <div
                        className={`px-4 py-2.5 rounded-md flex flex-col gap-2 ${imageSearchError === VIP_IMAGE_SEARCH_ERROR
                            ? 'bg-muted/70'
                            : 'bg-red-50'
                            }`}
                    >
                        {imageSearchError === VIP_IMAGE_SEARCH_ERROR ? (
                            <>
                                <div className="flex items-start gap-2">
                                    <Lock className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
                                    <p className="text-foreground text-sm mb-0">{t('search.image.vipRequiredApi')}</p>
                                </div>
                                <Link
                                    to="/vip-plans?source=search_image_403"
                                    className="inline-flex w-fit items-center h-8 px-3 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary-hover active:scale-[0.98] transition-colors no-underline"
                                >
                                    {t('search.image.vipGateCta')}
                                </Link>
                            </>
                        ) : (
                            <div className="flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 text-red-800 shrink-0 mt-0.5" />
                                <p className="text-red-800 text-sm mb-0">{error || imageSearchError}</p>
                            </div>
                        )}
                    </div>
                )}

                {/* Upload zone */}
                {!previewUrl ? (
                    <div
                        className={`rounded-lg p-6 sm:p-8 text-center transition-colors cursor-pointer ${
                            isDragging ? 'bg-primary-soft' : 'bg-muted/40 hover:bg-muted/60'
                        }`}
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <div className="flex flex-col items-center space-y-2">
                            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                                <Camera className="w-5 h-5 text-muted-foreground" />
                            </div>
                            <div>
                                <h4 className="text-sm font-semibold text-foreground mb-0.5">
                                    {t('search.image.uploadTitle')}
                                </h4>
                                <p className="text-xs text-muted-foreground max-w-xs mx-auto mb-0">
                                    {t('search.image.dragDrop')}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
                                disabled={isSearching}
                                className="h-8 px-3.5 bg-primary text-primary-foreground rounded-md text-xs font-medium hover:bg-primary-hover active:scale-[0.98] transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                            >
                                <ImageIcon className="w-3.5 h-3.5" />
                                <span>{t('search.image.selectBtn')}</span>
                            </button>
                            <p className="text-xs text-muted-foreground mb-0">{t('search.image.formats')}</p>
                        </div>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/jpg,image/png,image/webp"
                            onChange={handleFileInputChange}
                            className="hidden"
                            disabled={isSearching}
                        />
                    </div>
                ) : (
                    <div className="space-y-2.5">
                        <div className="relative rounded-lg overflow-hidden bg-muted">
                            <img src={previewUrl} alt="Preview" crossOrigin="anonymous" className="w-full h-auto max-h-64 object-contain" />
                            <button
                                type="button"
                                onClick={handleRemoveImage}
                                disabled={isSearching}
                                aria-label="Remove image"
                                className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-background/80 hover:bg-background flex items-center justify-center transition-colors disabled:cursor-not-allowed cursor-pointer"
                            >
                                <X className="w-4 h-4 text-foreground" />
                            </button>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-emerald-800">
                            <CheckCircle className="h-3.5 w-3.5 shrink-0" />
                            <p className="mb-0">{t('search.image.imageReady')}</p>
                        </div>
                    </div>
                )}

                {/* Text hint, shown once image is selected */}
                {previewUrl && (
                    <div className="space-y-1.5">
                        <div className="flex items-center gap-1.5">
                            <label className="text-xs sm:text-sm font-medium text-foreground">
                                {t('search.image.textHintLabel')} <span className="text-xs font-normal text-muted-foreground">{t('search.image.textHintOptional')}</span>
                            </label>
                            <div className="group relative">
                                <Info className="w-3.5 h-3.5 text-muted-foreground cursor-help" />
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 px-3 py-2 bg-popover rounded-md text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                    {t('search.image.clipTooltip')}
                                </div>
                            </div>
                        </div>
                        <textarea
                            value={textHint}
                            onChange={(e) => setTextHint(e.target.value)}
                            placeholder={t('search.image.textHintPlaceholder')}
                            disabled={isSearching}
                            rows={2}
                            maxLength={300}
                            className="w-full px-3 py-2 bg-muted/60 focus:bg-background focus:ring-1 focus:ring-primary rounded-md transition-colors disabled:opacity-50 resize-none text-xs sm:text-sm text-foreground focus:outline-none"
                        />
                        <p className="text-xs text-muted-foreground text-right tabular-nums mb-0">{textHint.length}/300</p>
                    </div>
                )}

                {/* Submit */}
                {previewUrl && (
                    <button
                        type="submit"
                        disabled={isSearching || !selectedFile}
                        className="w-full h-10 px-4 bg-primary text-primary-foreground rounded-md text-sm font-medium hover:bg-primary-hover active:scale-[0.98] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                    >
                        {isSearching ? (
                            <>
                                <Loader2 className="w-4 h-4 animate-spin" />
                                <span>{textHint.trim() ? t('search.image.analyzingImageText') : t('search.image.analyzingImage')}</span>
                            </>
                        ) : (
                            <span>{textHint.trim() ? t('search.image.searchByAiImageText') : t('search.image.searchByAiImage')}</span>
                        )}
                    </button>
                )}
            </form>
        </div>
    );
}
