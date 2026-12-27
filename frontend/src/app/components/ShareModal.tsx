import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, Copy, Check, Mail, MessageCircle, Send, Share2 } from 'lucide-react';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  url?: string;
  description?: string;
  image?: string;
}

export function ShareModal({
  isOpen,
  onClose,
  title,
  url = typeof window !== 'undefined' ? window.location.href : '',
  description,
  image,
}: ShareModalProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  const handleCopy = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const shareChannels = [
    {
      name: 'Facebook',
      bg: 'bg-[#1877F2] text-white',
      hover: 'hover:opacity-90',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
      ),
      action: () => {
        window.open(
          `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
          '_blank',
          'width=600,height=500'
        );
      },
    },
    {
      name: 'Messenger',
      bg: 'bg-gradient-to-tr from-[#006AFF] to-[#00B2FF] text-white',
      hover: 'hover:opacity-90',
      icon: (
        <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
          <path d="M12 2C6.477 2 2 6.145 2 11.258c0 2.91 1.455 5.518 3.735 7.209v3.533l3.39-1.861c.905.252 1.87.388 2.875.388 5.523 0 10-4.145 10-9.258C22 6.145 17.523 2 12 2zm1.066 12.443l-2.73-2.91-5.33 2.91 5.86-6.22 2.79 2.91 5.27-2.91-5.86 6.22z" />
        </svg>
      ),
      action: () => {
        // Facebook Send dialog (or Messenger share)
        window.open(
          `https://www.facebook.com/dialog/send?link=${encodedUrl}&app_id=291494419107518&redirect_uri=${encodedUrl}`,
          '_blank',
          'width=600,height=500'
        );
      },
    },
    {
      name: 'Zalo',
      bg: 'bg-[#0068FF] text-white',
      hover: 'hover:opacity-90',
      icon: (
        <span className="font-extrabold text-[13px] tracking-tight leading-none select-none">
          Zalo
        </span>
      ),
      action: () => {
        // Zalo Share Dialog
        window.open(
          `https://zalo.me/share?url=${encodedUrl}&title=${encodedTitle}`,
          '_blank',
          'width=600,height=550'
        );
      },
    },
    {
      name: 'Telegram',
      bg: 'bg-[#26A5E4] text-white',
      hover: 'hover:opacity-90',
      icon: <Send className="w-5 h-5 -rotate-12 translate-x-0.5" />,
      action: () => {
        window.open(
          `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
          '_blank',
          'width=600,height=500'
        );
      },
    },
    {
      name: 'WhatsApp',
      bg: 'bg-[#25D366] text-white',
      hover: 'hover:opacity-90',
      icon: <MessageCircle className="w-5 h-5" />,
      action: () => {
        window.open(
          `https://api.whatsapp.com/send?text=${encodeURIComponent(`${title}: `)}${encodedUrl}`,
          '_blank',
          'width=600,height=500'
        );
      },
    },
    {
      name: 'Email',
      bg: 'bg-slate-700 text-white',
      hover: 'hover:bg-slate-800',
      icon: <Mail className="w-5 h-5" />,
      action: () => {
        window.location.href = `mailto:?subject=${encodedTitle}&body=${encodeURIComponent(
          t('shared.share.emailBody', { title, url })
        )}`;
      },
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 m-0">{t('shared.share.title')}</h3>
              <p className="text-xs text-slate-500 m-0">{t('shared.share.subtitle')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-5">
          {/* Room Preview Card */}
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
            {image ? (
              <img
                src={image}
                alt={title}
                className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-lg bg-slate-200 flex items-center justify-center text-slate-400 shrink-0">
                <Share2 className="w-6 h-6" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <h4 className="text-xs font-bold text-slate-900 truncate m-0">{title}</h4>
              {description && (
                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5 m-0">
                  {description}
                </p>
              )}
              <span className="text-[10px] text-primary font-medium mt-1 inline-block">
                rentmate.vn
              </span>
            </div>
          </div>

          {/* Social Channels */}
          <div>
            <p className="text-xs font-semibold text-slate-700 mb-3 m-0">{t('shared.share.viaApps')}</p>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
              {shareChannels.map((channel) => (
                <button
                  key={channel.name}
                  type="button"
                  onClick={channel.action}
                  className="flex flex-col items-center gap-1.5 p-2 rounded-xl hover:bg-slate-50 transition-colors group cursor-pointer"
                >
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center shadow-xs transition-transform group-hover:scale-105 active:scale-95 ${channel.bg} ${channel.hover}`}
                  >
                    {channel.icon}
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 group-hover:text-slate-900 truncate max-w-full">
                    {channel.name}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Copy Link Input */}
          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-semibold text-slate-700">{t('shared.share.copyLink')}</label>
            <div className="flex items-center gap-2 p-1.5 pl-3 rounded-xl border border-slate-200 bg-slate-50/70 focus-within:border-primary focus-within:bg-white transition-all">
              <input
                type="text"
                readOnly
                value={url}
                className="flex-1 bg-transparent text-xs text-slate-600 outline-none truncate font-mono select-all"
                onFocus={(e) => e.target.select()}
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`h-8.5 px-3.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-xs active:scale-95 ${
                  copied
                    ? 'bg-emerald-600 text-white'
                    : 'bg-primary hover:bg-primary-hover text-white'
                }`}
              >
                {copied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>{t('shared.share.copied')}</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>{t('shared.share.copy')}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
