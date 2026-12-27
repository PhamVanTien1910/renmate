import { useState, useCallback, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { transcribeSearchVoiceRequest } from '@/lib/api';

type SpeechRecognitionInstance = {
    lang: string;
    continuous: boolean;
    interimResults: boolean;
    maxAlternatives: number;
    onresult: ((e: SpeechRecognitionEvent) => void) | null;
    onend: (() => void) | null;
    onerror: ((e: SpeechRecognitionErrorEvent) => void) | null;
    onspeechend: (() => void) | null;
    start: () => void;
    stop: () => void;
    abort: () => void;
};

type SpeechRecognitionEvent = Event & {
    results: SpeechRecognitionResultList;
    resultIndex: number;
};

type SpeechRecognitionErrorEvent = Event & {
    error: string;
    message?: string;
};

type SpeechRecognitionResultList = ArrayLike<SpeechRecognitionResult>;
type SpeechRecognitionResult = ArrayLike<SpeechRecognitionAlternative> & { isFinal: boolean };
type SpeechRecognitionAlternative = { transcript: string; confidence: number };

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognition(): SpeechRecognitionConstructor | null {
    const w = window as unknown as Record<string, unknown>;
    return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as SpeechRecognitionConstructor | null;
}

interface VoiceSearchButtonProps {
    // Called with final transcript when speech ends.
    onResult: (transcript: string) => void;
    // Called with interim transcript while speaking.
    onInterim?: (transcript: string) => void;
    disabled?: boolean;
    // Language code. Default: 'vi-VN'
    lang?: string;
    // Button size variant
    size?: 'sm' | 'md' | 'lg';
    className?: string;
    // Set: send recorded audio to POST /search/transcribe. Unset: use the browser Web Speech API.
    getAccessToken?: () => Promise<string | null | undefined>;
}

export function VoiceSearchButton({
    onResult,
    onInterim,
    disabled = false,
    lang,
    size = 'md',
    className = '',
    getAccessToken,
}: VoiceSearchButtonProps) {
    const { t, i18n } = useTranslation();
    const effectiveLang = lang ?? (i18n.language.startsWith('en') ? 'en-US' : 'vi-VN');
    const [state, setState] = useState<'idle' | 'listening' | 'processing'>('idle');
    const [error, setError] = useState<string | null>(null);
    const [supported, setSupported] = useState(true);
    const [interimText, setInterimText] = useState('');
    const recRef = useRef<SpeechRecognitionInstance | null>(null);
    const listeningRef = useRef(false);
    const mediaRecRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const chunksRef = useRef<BlobPart[]>([]);
    const serverMimeRef = useRef<string>('audio/webm');

    const useServerPipeline = typeof getAccessToken === 'function';

    useEffect(() => {
        const browserOk = !!getSpeechRecognition();
        const serverOk = typeof MediaRecorder !== 'undefined';
        setSupported(useServerPipeline ? serverOk : browserOk);
    }, [useServerPipeline]);

    const stopBrowserListening = useCallback(() => {
        listeningRef.current = false;
        if (recRef.current) {
            recRef.current.stop();
            recRef.current = null;
        }
    }, []);

    const stopServerCapture = useCallback(() => {
        const mr = mediaRecRef.current;
        mediaRecRef.current = null;
        if (mr && mr.state !== 'inactive') {
            try {
                mr.stop();
            } catch {
                // ignore
            }
        }
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
    }, []);

    const startBrowserListening = useCallback(() => {
        setError(null);
        setInterimText('');

        const Rec = getSpeechRecognition();
        if (!Rec) {
            setError(t('shared.voice.unsupported'));
            return;
        }

        stopBrowserListening();

        const rec = new Rec();
        rec.lang = effectiveLang;
        rec.continuous = false;
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        recRef.current = rec;
        listeningRef.current = true;

        rec.onresult = (e: SpeechRecognitionEvent) => {
            let interim = '';
            let final = '';

            for (let i = e.resultIndex; i < e.results.length; i++) {
                const result = e.results[i];
                if (!result || !result[0]) continue;
                const transcript = result[0].transcript;

                if (result.isFinal) {
                    final += transcript;
                } else {
                    interim += transcript;
                }
            }

            if (interim) {
                setInterimText(interim);
                onInterim?.(interim);
            }

            if (final) {
                setInterimText('');
                setState('processing');
                onResult(final.trim());
                setTimeout(() => setState('idle'), 500);
            }
        };

        rec.onerror = (e: SpeechRecognitionErrorEvent) => {
            recRef.current = null;
            listeningRef.current = false;
            setState('idle');
            setInterimText('');

            switch (e.error) {
                case 'not-allowed':
                case 'service-not-allowed':
                    setError(t('shared.voice.micDenied'));
                    break;
                case 'no-speech':
                    setError(t('shared.voice.noSpeech'));
                    break;
                case 'network':
                    setError(t('shared.voice.networkError'));
                    break;
                case 'aborted':
                    break;
                default:
                    setError(t('shared.voice.recognitionError'));
            }
        };

        rec.onend = () => {
            recRef.current = null;
            if (listeningRef.current) {
                setState('idle');
                setInterimText('');
                listeningRef.current = false;
            }
        };

        setState('listening');
        rec.start();
    }, [effectiveLang, onResult, onInterim, stopBrowserListening, t]);

    const startServerRecording = useCallback(async () => {
        setError(null);
        setInterimText('');
        const token = (await getAccessToken?.())?.trim();
        if (!token) {
            setError(t('shared.voice.loginRequired'));
            return;
        }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            streamRef.current = stream;
            chunksRef.current = [];
            const mime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
                ? 'audio/webm;codecs=opus'
                : MediaRecorder.isTypeSupported('audio/webm')
                  ? 'audio/webm'
                  : '';
            const mr = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
            serverMimeRef.current = mr.mimeType || 'audio/webm';
            mediaRecRef.current = mr;
            mr.ondataavailable = (ev) => {
                if (ev.data.size > 0) chunksRef.current.push(ev.data);
            };
            mr.start();
            setState('listening');
            setInterimText(t('shared.voice.recordingInterim'));
        } catch {
            setError(t('shared.voice.micAccessError'));
        }
    }, [getAccessToken, t]);

    const finishServerRecording = useCallback(async () => {
        const mr = mediaRecRef.current;
        if (!mr || mr.state === 'inactive') {
            stopServerCapture();
            setState('idle');
            setInterimText('');
            return;
        }

        await new Promise<void>((resolve) => {
            mr.addEventListener('stop', () => resolve(), { once: true });
            try {
                mr.stop();
            } catch {
                resolve();
            }
        });
        streamRef.current?.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
        mediaRecRef.current = null;
        setInterimText('');

        const token = (await getAccessToken?.())?.trim();
        const blob = new Blob(chunksRef.current, { type: serverMimeRef.current });
        chunksRef.current = [];

        if (!token) {
            setError(t('shared.voice.sessionExpired'));
            setState('idle');
            return;
        }

        if (blob.size < 64) {
            setError(t('shared.voice.audioTooShort'));
            setState('idle');
            return;
        }

        setState('processing');
        try {
            const text = (await transcribeSearchVoiceRequest(blob, { token })).trim();
            if (text) {
                onResult(text);
            } else {
                setError(t('shared.voice.noTranscript'));
            }
        } catch (err) {
            const msg = err instanceof Error ? err.message : t('shared.voice.transcribeError');
            setError(msg);
        } finally {
            setState('idle');
        }
    }, [getAccessToken, onResult, stopServerCapture, t]);

    const handleClick = useCallback(async () => {
        if (state === 'processing') return;

        if (useServerPipeline) {
            if (state === 'listening') {
                await finishServerRecording();
            } else {
                await startServerRecording();
            }
            return;
        }

        if (state === 'listening') {
            stopBrowserListening();
            setState('idle');
            setInterimText('');
        } else {
            startBrowserListening();
        }
    }, [
        state,
        useServerPipeline,
        startServerRecording,
        finishServerRecording,
        startBrowserListening,
        stopBrowserListening,
    ]);

    useEffect(() => {
        return () => {
            if (recRef.current) {
                recRef.current.abort();
                recRef.current = null;
            }
            stopServerCapture();
        };
    }, [stopServerCapture]);

    if (!supported) return null;

    const sizeClasses = {
        sm: 'w-8 h-8',
        md: 'w-10 h-10',
        lg: 'w-10 h-10',
    };

    const iconSize = {
        sm: 'w-4 h-4',
        md: 'w-4 h-4',
        lg: 'w-5 h-5',
    };

    const isListening = state === 'listening';
    const isProcessing = state === 'processing';

    return (
        <div className="relative inline-flex flex-col items-center">
            <button
                type="button"
                onClick={() => void handleClick()}
                disabled={disabled || isProcessing}
                title={
                    useServerPipeline
                        ? isListening
                            ? t('shared.voice.sendAndRecognize')
                            : t('shared.voice.recordServer')
                        : isListening
                          ? t('shared.voice.clickToStop')
                          : t('shared.voice.voiceSearch')
                }
                className={`
                    ${sizeClasses[size]}
                    rounded-md border flex items-center justify-center shrink-0
                    transition-colors cursor-pointer
                    disabled:text-muted-subtle disabled:cursor-not-allowed
                    ${isListening
                        ? 'border-red-300 bg-red-50 text-red-800'
                        : 'border-input bg-card text-muted-foreground hover:bg-muted hover:text-foreground'}
                    ${className}
                `}
            >
                {isProcessing ? (
                    <Loader2 className={`${iconSize[size]} animate-spin text-primary`} />
                ) : isListening ? (
                    <MicOff className={iconSize[size]} />
                ) : (
                    <Mic className={iconSize[size]} />
                )}
            </button>

            {(interimText || error) && (
                <div
                    className={`
                    absolute top-full mt-2 left-1/2 -translate-x-1/2
                    px-2.5 py-1.5 rounded-md text-xs font-medium
                    shadow-xl z-50 max-w-[280px] text-center
                    ${error
                        ? 'bg-red-50 text-red-800'
                        : 'bg-card text-foreground'}
                `}
                >
                    {error || `"${interimText}"`}
                </div>
            )}
        </div>
    );
}
