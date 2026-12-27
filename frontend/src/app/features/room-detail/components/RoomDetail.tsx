import {
  ArrowLeft,
  Heart,
  Share2,
  MapPin,
  Users,
  Maximize,
  Wifi,
  Wind,
  Phone,
  Check,
  MessageCircle,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Star,
  Copy,
  ExternalLink,
  Lock,
  Building,
  Image as ImageIcon,
  BadgeCheck,
  Info,
  Home,
  Bed,
  Archive,
  BookOpen,
  DoorClosed,
  Sun,
  RotateCcw,
  Car,
  Camera,
  ShieldCheck,
  GraduationCap,
  Flame,
  Wallet,
  QrCode,
  AlertCircle,
  Plus,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { message } from 'antd';
import { useFavorites } from '@/app/context/useFavorites';
import { useAuth } from '@/app/context/useAuth';
import { useChatBox } from '@/app/context/useChatBox';
import { RoomReviews } from './RoomReviews';
import { ShareModal } from '@/app/components/ShareModal';
import { createPreorderDepositPaymentRequest, getMyWalletRequest } from '@/lib/api';
import { T } from '@/app/components/T';
import type { RoomDetailData } from '../types';

export type { RoomDetailData };

interface RoomDetailProps {
  room: RoomDetailData;
  onBack: () => void;
}

export function RoomDetail({ room, onBack }: RoomDetailProps) {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { user } = useAuth();
  const chatBox = useChatBox();
  const { isFavorite, addFavorite, removeFavorite } = useFavorites();
  const favorited = isFavorite(room.id);
  const [selectedImage, setSelectedImage] = useState(0);
  const [depositSubmitting, setDepositSubmitting] = useState(false);
  const [showDepositModal, setShowDepositModal] = useState(false);
  const [depositAmountInput, setDepositAmountInput] = useState('');
  const [depositMonthsOption, setDepositMonthsOption] = useState('1');
  const [depositError, setDepositError] = useState('');
  const [redirectingToPayOS, setRedirectingToPayOS] = useState(false);
  const [redirectingToVNPay, setRedirectingToVNPay] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [loadingWallet, setLoadingWallet] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'WALLET' | 'VNPAY'>('WALLET');
  const [copied, setCopied] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showFullGallery, setShowFullGallery] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [reviewStats, setReviewStats] = useState({
    total: room.totalReviews ?? 0,
    averageRating: room.averageRating ?? 0,
  });

  useEffect(() => {
    if (typeof room.totalReviews === 'number' && typeof room.averageRating === 'number') {
      setReviewStats({
        total: room.totalReviews,
        averageRating: room.averageRating,
      });
    }
  }, [room.totalReviews, room.averageRating]);

  const handleShare = () => {
    setShowShareModal(true);
  };

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(room.address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const depositMonthChoices = [
    { value: '0.5', label: `0.5 ${t('vip.months')}` },
    { value: '1', label: `1 ${t('vip.months')}` },
    { value: '2', label: `2 ${t('vip.months')}` },
    { value: '3', label: `3 ${t('vip.months')}` },
  ];

  const selectedDepositMonths = useMemo(() => {
    const parsed = Number(depositMonthsOption);
    if (!Number.isFinite(parsed) || parsed <= 0) return 1;
    return parsed;
  }, [depositMonthsOption]);

  const handleContactNow = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (room.landlord.id === user.id) {
      message.warning(t('roomDetail.selfChat'));
      return;
    }
    if (chatBox && room.landlord.id) {
      chatBox.openChatWith(room.landlord.id);
    }
  };

  const handleFavoriteClick = () => {
    if (!user) {
      message.warning(t('pub.common.loginToFavorite'));
      navigate('/login');
      return;
    }
    if (favorited) {
      removeFavorite(room.id);
    } else {
      addFavorite({
        id: room.id,
        name: room.title,
        price: room.price,
        area: room.area,
        address: room.address,
        image: room.images[0] ?? '',
        available: room.status === 'available',
      });
    }
  };

  const handleOpenDepositModal = () => {
    if (!user) {
      navigate('/login');
      return;
    }

    if ((user.role || '').toUpperCase() !== 'TENANT') {
      message.warning(t('roomDetail.tenantOnly'));
      return;
    }

    if (!['available', 'nearly_available'].includes(room.status)) {
      message.warning(t('roomDetail.roomNotAvailableDeposit'));
      return;
    }

    const suggestedAmount = Math.max(1000, Math.round(room.price * selectedDepositMonths));
    setDepositAmountInput(String(suggestedAmount));
    setDepositMonthsOption('1');
    setDepositError('');
    setShowDepositModal(true);

    // Tải số dư ví của người dùng để gợi ý phương thức phù hợp
    setLoadingWallet(true);
    getMyWalletRequest()
      .then((res) => {
        const bal = res.data?.balance ?? 0;
        setWalletBalance(bal);
        if (bal >= suggestedAmount) {
          setSelectedPaymentMethod('WALLET');
        } else {
          setSelectedPaymentMethod('VNPAY');
        }
      })
      .catch(() => {
        setSelectedPaymentMethod('VNPAY');
      })
      .finally(() => {
        setLoadingWallet(false);
      });
  };

  const handleDepositNow = async () => {
    const numericAmount = Number(depositAmountInput);
    if (!Number.isFinite(numericAmount) || numericAmount < 1000) {
      setDepositError(t('pub.roomDetail.depositMinError'));
      return;
    }

    if (selectedPaymentMethod === 'WALLET' && walletBalance !== null && walletBalance < numericAmount) {
      setDepositError(t('pub.roomDetail.insufficientWalletBalance', { balance: walletBalance.toLocaleString('vi-VN') }));
      return;
    }

    try {
      setDepositSubmitting(true);
      setDepositError('');

      const resp = await createPreorderDepositPaymentRequest({
        roomId: room.id,
        depositAmount: numericAmount,
        depositMonths: selectedDepositMonths,
        paymentMethod: selectedPaymentMethod,
      });

      if (selectedPaymentMethod === 'WALLET') {
        message.success(t('pub.roomDetail.walletDepositSuccess'));
        setShowDepositModal(false);
        const preorderId = resp.data?.preorderId;
        navigate(`/payment/payos-result?preorderId=${preorderId}&status=success`);
      } else {
        const checkoutUrl = resp.data?.payment?.checkoutUrl;
        if (checkoutUrl) {
          setRedirectingToVNPay(true);
          window.location.href = checkoutUrl;
        } else {
          setDepositError(t('pub.roomDetail.vnpayLinkError'));
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t('roomDetail.paymentFailed');
      setDepositError(msg);
    } finally {
      setDepositSubmitting(false);
    }
  };

  const roomImages = room.images && room.images.length > 0
    ? room.images
    : ['/placeholder-room.svg'];

  const getAmenityIcon = (name: string): LucideIcon => {
    const lower = name.toLowerCase();
    if (lower.includes('wifi') || lower.includes('mạng')) return Wifi;
    if (lower.includes('điều hòa') || lower.includes('máy lạnh')) return Wind;
    if (lower.includes('tủ lạnh')) return Archive;
    if (lower.includes('nóng lạnh') || lower.includes('bình')) return Flame;
    if (lower.includes('giặt')) return RotateCcw;
    if (lower.includes('xe') || lower.includes('đỗ xe')) return Car;
    if (lower.includes('ban công')) return Sun;
    if (lower.includes('giường') || lower.includes('nệm')) return Bed;
    if (lower.includes('bàn') || lower.includes('học')) return BookOpen;
    if (lower.includes('quần áo') || lower.includes('tủ')) return DoorClosed;
    if (lower.includes('khóa') || lower.includes('vân tay') || lower.includes('an ninh') || lower.includes('camera')) return ShieldCheck;
    if (lower.includes('trường')) return GraduationCap;
    if (lower.includes('bếp') || lower.includes('nấu')) return Flame;
    if (lower.includes('thang máy')) return Building;
    return Check;
  };

  return (
    <div className="min-h-dvh bg-slate-50/50 text-slate-800 pb-16">
      {/* Sub-header: back, breadcrumbs, actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-1">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-primary transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('roomDetail.back')}</span>
            </button>

            <span className="text-slate-300">|</span>

            <nav className="flex items-center gap-2 text-xs sm:text-sm text-slate-500 truncate">
              <Link to="/home" className="hover:text-primary transition-colors shrink-0">
                {t('nav.home')}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <Link to="/rooms" className="hover:text-primary transition-colors shrink-0">
                {t('nav.rooms')}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              <span className="text-slate-800 font-medium truncate max-w-[200px] sm:max-w-xs md:max-w-sm">
                <T>{room.title}</T>
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleFavoriteClick}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                favorited
                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 ${favorited ? 'fill-rose-600 text-rose-600' : 'text-slate-500'}`} />
              <span>{favorited ? t('pub.roomDetail.saved') : t('pub.roomDetail.saveListing')}</span>
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer border bg-white text-slate-700 border-slate-200 hover:bg-slate-50 active:scale-95"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-500" />
              <span>{t('pub.common.share')}</span>
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-6">
        {/* Gallery */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-3 h-[340px] sm:h-[420px] lg:h-[460px]">
            <div
              className="h-full relative rounded-2xl overflow-hidden cursor-pointer bg-slate-100 group select-none"
              onClick={() => setShowFullGallery(true)}
            >
              <img
                src={roomImages[selectedImage] || roomImages[0]}
                alt={room.title}
                crossOrigin="anonymous"
                className="w-full h-full object-cover"
              />

              <div className="absolute top-4 left-4 z-10">
                <span className="px-3 py-1 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-600 shadow-sm">
                  {room.status === 'occupied'
                    ? t('roomDetail.statusOccupied')
                    : room.status === 'maintenance'
                      ? t('roomDetail.statusMaintenance')
                      : room.status === 'nearly_available'
                        ? t('pub.search.nearlyAvailable')
                        : t('roomDetail.statusAvailable')}
                </span>
              </div>

              {/* Navigation Arrows */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage((prev) => (prev > 0 ? prev - 1 : roomImages.length - 1));
                }}
                className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-md flex items-center justify-center absolute left-3 top-1/2 -translate-y-1/2 z-10 transition-transform active:scale-95 cursor-pointer"
                aria-label={t('pub.roomDetail.prevImageAria')}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage((prev) => (prev < roomImages.length - 1 ? prev + 1 : 0));
                }}
                className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-800 shadow-md flex items-center justify-center absolute right-3 top-1/2 -translate-y-1/2 z-10 transition-transform active:scale-95 cursor-pointer"
                aria-label={t('pub.roomDetail.nextImageAria')}
              >
                <ChevronRight className="w-4 h-4" />
              </button>

              <div className="absolute bottom-4 left-4 z-10">
                <span className="inline-flex items-center gap-1.5 text-xs text-white font-medium bg-black/60 px-2.5 py-1 rounded-md tabular-nums backdrop-blur-xs">
                  <ImageIcon className="w-3.5 h-3.5" />
                  {selectedImage + 1}/{roomImages.length}
                </span>
              </div>
            </div>

            <div className="hidden lg:grid grid-cols-2 grid-rows-2 gap-3 h-full">
              {[0, 1, 2, 3].map((idx) => {
                const imgUrl = roomImages[idx] || roomImages[0];
                const isSelected = selectedImage === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`relative w-full h-full rounded-2xl overflow-hidden border-2 transition-all cursor-pointer ${
                      isSelected ? 'border-primary' : 'border-transparent hover:opacity-90'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Gallery ${idx + 1}`}
                      crossOrigin="anonymous"
                      className="w-full h-full object-cover"
                    />
                    {idx === 3 && (
                      <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white font-semibold text-xs gap-1.5 backdrop-blur-[1px]">
                        <ImageIcon className="w-3.5 h-3.5" />
                        {t('pub.roomDetail.morePhotos', { count: Math.max(4, roomImages.length - 4) })}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Two-column layout: main 61.8% | side 38.2% */}
        <div className="grid-phi items-start">
          {/* MAIN (LEFT) COLUMN */}
          <div className="space-y-6 min-w-0">
            {/* Header & Specs */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight leading-snug m-0">
                      <T>{room.title}</T>
                    </h1>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-600 shrink-0">
                      {room.status === 'occupied'
                        ? t('roomDetail.statusOccupied')
                        : room.status === 'maintenance'
                          ? t('roomDetail.statusMaintenance')
                          : room.status === 'nearly_available'
                            ? t('pub.search.nearlyAvailable')
                            : t('roomDetail.statusAvailable')}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-700">
                    <Home className="w-4 h-4 text-slate-500 shrink-0" />
                    <span className="font-medium text-slate-800">{room.rentalName ? <T>{room.rentalName}</T> : t('pub.roomDetail.defaultEcoHouse')}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span><T>{room.address}</T></span>
                  </div>
                </div>

                {reviewStats.total > 0 ? (
                  <div className="flex items-center gap-1 text-sm font-bold text-slate-900 shrink-0 self-start mt-1">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{reviewStats.averageRating.toFixed(1)}</span>
                    <span className="text-xs font-normal text-slate-400">{t('pub.roomDetail.reviewCountParens', { count: reviewStats.total })}</span>
                  </div>
                ) : (
                  <div className="flex items-center gap-1 text-xs text-slate-400 shrink-0 self-start mt-1">
                    <Star className="w-3.5 h-3.5 text-slate-300" />
                    <span>{t('pub.roomDetail.noReviewsYet')}</span>
                  </div>
                )}
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-3 border-t border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
                    <Maximize className="w-4 h-4" />
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">{t('roomDetail.area')}</dt>
                    <dd className="text-sm font-bold text-slate-900 tabular-nums m-0">
                      {room.area} m²
                    </dd>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">{t('pub.roomDetail.maxCapacity')}</dt>
                    <dd className="text-sm font-bold text-slate-900 tabular-nums m-0">
                      {t('pub.roomDetail.peopleCount', { count: room.max_occupants })}
                    </dd>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-primary flex items-center justify-center shrink-0">
                    <Building className="w-4 h-4" />
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">{t('search.roomTypeLabel')}</dt>
                    <dd className="text-sm font-bold text-slate-900 m-0">
                      {room.roomType === 'STUDIO' ? t('rooms.typeStudio') : room.roomType === 'SHARED' ? t('rooms.typeShared') : room.roomType === 'APARTMENT' ? t('pub.rooms.typeApartment') : t('pub.roomDetail.privateSelfContained')}
                    </dd>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                    <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <div>
                    <dt className="text-xs text-slate-400">{t('pub.roomDetail.availabilityLabel')}</dt>
                    <dd className="text-sm font-bold text-emerald-600 m-0">
                      {room.status === 'occupied'
                        ? t('roomDetail.statusOccupied')
                        : room.status === 'maintenance'
                          ? t('roomDetail.statusMaintenance')
                          : room.status === 'nearly_available'
                            ? t('pub.search.nearlyAvailable')
                            : t('roomDetail.statusAvailable')}
                    </dd>
                  </div>
                </div>
              </dl>
            </section>

            {/* Description & Real Amenities from Database */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-sm space-y-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 tracking-tight mb-2.5">
                  {t('pub.roomDetail.detailedDescription')}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed m-0">
                  {room.description ? <T>{room.description}</T> : t('pub.roomDetail.defaultDescription')}
                </p>
              </div>

              <div className="pt-2">
                <h3 className="text-base font-bold text-slate-900 tracking-tight mb-3">
                  {t('pub.roomDetail.roomAmenities')}
                </h3>
                {room.amenities && room.amenities.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {room.amenities.map((amenityName, idx) => {
                      const IconComponent = getAmenityIcon(amenityName);
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200/80 bg-white text-xs font-medium text-slate-700 shadow-[0_1px_2px_rgba(0,0,0,0.02)] hover:border-primary/40 transition-colors"
                        >
                          <IconComponent className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                          <span className="truncate"><T>{amenityName}</T></span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 m-0">{t('pub.roomDetail.noAmenities')}</p>
                )}
              </div>
            </section>

            {/* REVIEWS SECTION IN MAIN COLUMN (AT THE BOTTOM) */}
            <RoomReviews roomId={room.id} roomTitle={room.title} onStatsChange={setReviewStats} />
          </div>

          {/* SIDEBAR (RIGHT) COLUMN */}
          <aside className="space-y-6 lg:sticky lg:top-20">
            {/* Price & CTA */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3.5">
              <p className="text-xs font-medium text-slate-500 mb-0">{t('pub.roomDetail.allInclusivePrice')}</p>
              <div className="flex items-baseline gap-1.5 mb-1">
                <span className="text-3xl font-extrabold text-[#E05638] tabular-nums tracking-tight">
                  {room.price.toLocaleString('vi-VN')}
                </span>
                <span className="text-sm font-normal text-slate-500">{t('pub.roomDetail.vndPerMonth')}</span>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleOpenDepositModal}
                  disabled={depositSubmitting}
                  className="w-full h-10 px-4 rounded-xl bg-primary hover:bg-primary-hover text-white font-semibold text-xs sm:text-sm transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer shadow-sm disabled:opacity-60"
                >
                  <Lock className="w-4 h-4" />
                  <span>{t('roomDetail.depositNow')}</span>
                </button>

                <button
                  type="button"
                  onClick={handleContactNow}
                  className="w-full h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-semibold text-xs sm:text-sm transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer shadow-sm"
                >
                  <MessageCircle className="w-4 h-4 text-slate-600" />
                  <span>{t('roomDetail.contactNow')}</span>
                </button>
              </div>

              <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100/60 flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
                <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <span>{t('pub.roomDetail.depositEscrowNote')}</span>
              </div>
            </section>

            {/* Landlord Card */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-3">
              <h2 className="text-base font-bold text-slate-900 tracking-tight">{t('pub.roomDetail.landlordTitle')}</h2>

              <Link to={`/landlord/${room.landlord.id}`} className="flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-primary font-bold text-base flex items-center justify-center shrink-0">
                    {room.landlord.name ? room.landlord.name.charAt(0).toUpperCase() : 'N'}
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900 group-hover:text-primary transition-colors">
                      <span>{room.landlord.name || t('roomDetail.defaultLandlordName')}</span>
                      <BadgeCheck className="w-4 h-4 text-emerald-500 fill-emerald-500 text-white shrink-0" />
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{t('pub.roomDetail.verifiedLandlord')}</p>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-slate-600 transition-colors" />
              </Link>

              <div className="grid grid-cols-3 divide-x divide-slate-100 pt-2 pb-1 text-center">
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {room.landlord.totalRooms && room.landlord.totalRooms > 0 ? room.landlord.totalRooms : 1}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{t('pub.roomDetail.roomsForRent')}</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900">
                    {t('pub.roomDetail.yearsCount', { count: room.landlord.experienceYears && room.landlord.experienceYears > 0 ? room.landlord.experienceYears : 1 })}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{t('pub.roomDetail.experience')}</div>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-900 flex items-center justify-center gap-1">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>
                      {(room.landlord.averageRating || (reviewStats.total > 0 ? reviewStats.averageRating : 5.0)).toFixed(1)}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {t('pub.roomDetail.reviewCountParens', { count: room.landlord.totalReviews || (reviewStats.total > 0 ? reviewStats.total : 1) })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                {!user ? (
                  <button
                    type="button"
                    onClick={() => navigate('/login')}
                    className="h-9 px-2.5 rounded-xl border border-blue-100 bg-blue-50/50 hover:bg-blue-100/70 text-primary font-medium text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer group"
                    title={t('pub.roomDetail.loginToViewPhone')}
                  >
                    <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="tabular-nums select-none filter blur-[3px] text-slate-700 tracking-tight">
                      {room.landlord.phone
                        ? `${room.landlord.phone.slice(0, 4)} ••••`
                        : '0905 ••••'}
                    </span>
                    <span className="text-[11px] font-semibold text-primary underline underline-offset-2 shrink-0">
                      {t('pub.roomDetail.showPhone')}
                    </span>
                  </button>
                ) : (
                  <a
                    href={`tel:${room.landlord.phone || '0905777888'}`}
                    className="h-9 px-3 rounded-xl border border-blue-100 bg-blue-50/50 hover:bg-blue-100/60 text-primary font-medium text-xs flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="tabular-nums">{room.landlord.phone || '0905 777 888'}</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={handleContactNow}
                  className="h-9 px-3 rounded-xl border border-blue-100 bg-blue-50/50 hover:bg-blue-100/60 text-primary font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  title={!user ? t('roomDetail.loginToChat') : undefined}
                >
                  <MessageCircle className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span>{t('pub.roomDetail.chatBtn')}</span>
                  <ChevronRight className="w-3.5 h-3.5 ml-auto text-primary/70" />
                </button>
              </div>

              {!user && (
                <div className="pt-0.5">
                  <p className="text-[11px] text-slate-500 text-center m-0 flex items-center justify-center gap-1">
                    <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                    <span>
                      <button
                        type="button"
                        onClick={() => navigate('/login')}
                        className="text-primary font-semibold hover:underline cursor-pointer bg-transparent border-0 p-0"
                      >
                        {t('auth.login')}
                      </button>{' '}
                      {t('pub.roomDetail.loginToViewFullContact')}
                    </span>
                  </p>
                </div>
              )}
            </section>

            {/* Location Card */}
            <section className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm space-y-2.5">
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-primary" />
                {t('pub.roomDetail.roomLocation')}
              </h2>

              <div className="flex items-start gap-1.5 text-xs text-slate-600 leading-relaxed">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                <span><T>{room.address}</T></span>
              </div>

              {/* Google Maps View */}
              <div className="relative w-full h-56 rounded-xl overflow-hidden border border-slate-200 shadow-xs bg-slate-100">
                <iframe
                  title="Google Maps"
                  src={`https://maps.google.com/maps?q=${
                    room.latitude && room.longitude
                      ? `${room.latitude},${room.longitude}`
                      : encodeURIComponent(room.address || 'Da Nang')
                  }&hl=vi&z=15&output=embed`}
                  className="w-full h-full border-0"
                  loading="lazy"
                  allowFullScreen
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  <span>{copiedAddress ? t('pub.roomDetail.copiedAddress') : t('pub.roomDetail.copyAddress')}</span>
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${
                    room.latitude && room.longitude
                      ? `${room.latitude},${room.longitude}`
                      : encodeURIComponent(room.address)
                  }`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                  <span>Google Maps</span>
                </a>
              </div>
            </section>
          </aside>
        </div>
      </main>

      {/* Share Modal */}
      <ShareModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
        title={room.title}
        description={t('pub.roomDetail.shareDesc', {
          price: room.price.toLocaleString('vi-VN'),
          area: room.area,
          address: room.address,
        })}
        image={room.images[0]}
      />

      {/* Full Screen Lightbox Modal */}
      {showFullGallery && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6" onClick={() => setShowFullGallery(false)}>
          <div className="flex items-center justify-between text-white z-10">
            <span className="text-sm font-semibold tabular-nums">{t('pub.roomDetail.photoCounter', { current: selectedImage + 1, total: roomImages.length })}</span>
            <button
              onClick={() => setShowFullGallery(false)}
              className="h-8 px-3.5 bg-white/20 hover:bg-white/30 text-white rounded-md text-sm font-medium transition-colors cursor-pointer active:scale-[0.98]"
            >
              {t('pub.roomDetail.closeLightbox')}
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center p-4">
            <img
              src={roomImages[selectedImage]}
              alt={room.title}
              className="max-h-[80vh] max-w-full object-contain rounded-lg"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="flex items-center justify-center gap-2.5 overflow-x-auto py-2 z-10 scrollbar-hide">
            {roomImages.map((img, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage(idx);
                }}
                className={`w-16 aspect-[4/3] rounded-md overflow-hidden border-2 transition-colors cursor-pointer ${
                  selectedImage === idx ? 'border-white' : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Deposit Modal */}
      {showDepositModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <button
            type="button"
            aria-label={t('pub.common.close')}
            onClick={() => {
              if (!depositSubmitting) setShowDepositModal(false);
            }}
            className="absolute inset-0 bg-black/50"
          />

          <section data-ui="dialog" className="relative w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl z-10">
            <h3 className="text-lg font-bold text-slate-900 tracking-tight mb-1">{t('roomDetail.depositTitle')}</h3>
            <p className="text-xs sm:text-sm text-slate-500 leading-relaxed mb-4">
              {t('pub.roomDetail.depositModalSubtitle')}
            </p>

            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('roomDetail.depositMonths')}</label>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {depositMonthChoices.map((choice) => (
                <button
                  key={choice.value}
                  type="button"
                  onClick={() => {
                    setDepositMonthsOption(choice.value);
                    const newAmt = Math.max(1000, Math.round(room.price * Number(choice.value)));
                    setDepositAmountInput(String(newAmt));
                    if (depositError) setDepositError('');
                  }}
                  className={`h-8.5 rounded-xl border px-2 text-xs font-semibold transition-colors cursor-pointer active:scale-[0.98] ${depositMonthsOption === choice.value
                    ? 'border-primary bg-blue-50 text-primary'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  disabled={depositSubmitting}
                >
                  {choice.label}
                </button>
              ))}
            </div>

            <label className="block text-xs font-semibold text-slate-700 mb-1.5">{t('roomDetail.depositAmount')}</label>
            <input
              value={depositAmountInput}
              onChange={(e) => {
                const onlyDigits = e.target.value.replace(/[^0-9]/g, '');
                setDepositAmountInput(onlyDigits);
                if (depositError) setDepositError('');
              }}
              inputMode="numeric"
              placeholder={t('pub.roomDetail.depositPlaceholder')}
              className="w-full h-10 rounded-xl border border-slate-200 px-3 text-sm text-slate-900 tabular-nums font-semibold focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              disabled={depositSubmitting}
            />

            {!!depositAmountInput && (
              <p className="mt-2 text-xs text-slate-500">
                {t('roomDetail.depositEquiv')} <span className="font-bold text-[#E05638] tabular-nums text-sm">{Number(depositAmountInput || 0).toLocaleString('vi-VN')} ₫</span>
              </p>
            )}

            {/* Phương thức thanh toán (Phương án 3: Cả Ví RentMate và VNPay) */}
            <div className="mt-4">
              <label className="block text-xs font-semibold text-slate-700 mb-2">{t('pub.roomDetail.selectPaymentMethod')}</label>
              <div className="space-y-2">
                {/* Tùy chọn 1: Ví RentMate */}
                <div
                  onClick={() => {
                    if (!depositSubmitting) setSelectedPaymentMethod('WALLET');
                  }}
                  className={`relative flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedPaymentMethod === 'WALLET'
                      ? 'border-primary bg-blue-50/60 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      selectedPaymentMethod === 'WALLET' ? 'bg-primary text-white' : 'bg-slate-100 text-slate-600'
                    }`}>
                      <Wallet className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{t('pub.roomDetail.rentMateWallet')}</span>
                        {walletBalance !== null && walletBalance >= Number(depositAmountInput || 0) && (
                          <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded">{t('pub.roomDetail.recommendedBadge')}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                        <span>{t('pub.roomDetail.currentBalance')}</span>
                        <span className="font-semibold text-slate-800 tabular-nums">
                          {loadingWallet ? t('common.loading') : walletBalance !== null ? `${walletBalance.toLocaleString('vi-VN')} ₫` : '0 ₫'}
                        </span>
                        {walletBalance !== null && walletBalance < Number(depositAmountInput || 0) && (
                          <span className="text-amber-600 font-medium">{t('pub.roomDetail.missingAmount', { amount: (Number(depositAmountInput || 0) - walletBalance).toLocaleString('vi-VN') })}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {walletBalance !== null && walletBalance < Number(depositAmountInput || 0) && (
                      <Link
                        to="/wallet"
                        target="_blank"
                        onClick={(e) => e.stopPropagation()}
                        className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-0.5 px-2 py-1 rounded bg-blue-50 border border-blue-200"
                      >
                        <Plus className="w-3 h-3" /> {t('pub.roomDetail.topUpWallet')}
                      </Link>
                    )}
                    <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                      selectedPaymentMethod === 'WALLET' ? 'border-primary' : 'border-slate-300'
                    }`}>
                      {selectedPaymentMethod === 'WALLET' && (
                        <div className="w-2 h-2 rounded-full bg-primary" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Tùy chọn 2: Cổng VNPay */}
                <div
                  onClick={() => {
                    if (!depositSubmitting) setSelectedPaymentMethod('VNPAY');
                  }}
                  className={`relative flex items-center justify-between p-3 rounded-xl border transition-all cursor-pointer ${
                    selectedPaymentMethod === 'VNPAY'
                      ? 'border-primary bg-blue-50/60 shadow-xs'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                      selectedPaymentMethod === 'VNPAY' ? 'bg-[#1F3D99] text-white' : 'bg-slate-100 text-slate-600'
                    }`}>
                      <QrCode className="w-4.5 h-4.5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{t('pub.roomDetail.vnpayGateway')}</span>
                        <span className="text-[10px] font-semibold bg-blue-100 text-[#1F3D99] px-1.5 py-0.5 rounded">{t('pub.roomDetail.vnpayBadge')}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {t('pub.roomDetail.vnpayDesc')}
                      </div>
                    </div>
                  </div>
                  <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                    selectedPaymentMethod === 'VNPAY' ? 'border-primary' : 'border-slate-300'
                  }`}>
                    {selectedPaymentMethod === 'VNPAY' && (
                      <div className="w-2 h-2 rounded-full bg-primary" />
                    )}
                  </div>
                </div>
              </div>
            </div>

            {depositError && (
              <p className="mt-3 text-xs text-red-700 bg-red-50 p-2.5 rounded-lg border border-red-100 flex items-start gap-1.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                <span>{depositError}</span>
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer active:scale-[0.98]"
                disabled={depositSubmitting}
              >
                {t('roomDetail.cancel')}
              </button>
              <button
                type="button"
                onClick={handleDepositNow}
                disabled={depositSubmitting}
                className="h-9 px-4 rounded-xl bg-primary hover:bg-primary-hover text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-60 active:scale-[0.98] shadow-sm"
              >
                {depositSubmitting
                  ? t('common.loading')
                  : selectedPaymentMethod === 'WALLET'
                    ? t('pub.roomDetail.payWithWallet', { amount: Number(depositAmountInput || 0).toLocaleString('vi-VN') })
                    : t('pub.roomDetail.proceedToVnpay', { amount: Number(depositAmountInput || 0).toLocaleString('vi-VN') })}
              </button>
            </div>
          </section>
        </div>
      )}

      {redirectingToVNPay && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-60">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 shadow-xl flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#1F3D99] animate-pulse" />
            {t('pub.roomDetail.redirectingVnpay')}
          </div>
        </div>
      )}

      {redirectingToPayOS && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-60">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-900 shadow-xl">
            {t('roomDetail.redirecting')}
          </div>
        </div>
      )}
    </div>
  );
}
