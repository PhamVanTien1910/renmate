import {
  ArrowLeft,
  Heart,
  Share2,
  MapPin,
  Users,
  Maximize,
  Wifi,
  Wind,
  Droplet,
  Zap,
  Shield,
  Phone,
  Mail,
  Check,
  MessageCircle,
  ChevronRight,
  Star,
  Copy,
  ExternalLink,
  Eye,
  BadgeCheck,
  Lock,
  Building,
  CheckCircle2,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useFavorites } from '@/app/context/useFavorites';
import { useAuth } from '@/app/context/useAuth';
import { useChatBox } from '@/app/context/useChatBox';
import { RoomReviews } from './RoomReviews';
import { createPreorderDepositPaymentRequest } from '@/lib/api';
import { T } from '@/app/components/T';

export interface RoomDetailData {
  id: string;
  title: string;
  description: string;
  price: number;
  area: number;
  max_occupants: number;
  status: 'available' | 'occupied' | 'maintenance' | 'nearly_available';
  availableFrom?: string | null;
  daysUntilAvailable?: number | null;
  address: string;
  images: string[];
  amenities: string[];
  rentalName: string;
  landlord: {
    id: string;
    name: string;
    phone: string;
    email: string;
    avatar: string;
  };
}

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
  const [copied, setCopied] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showFullGallery, setShowFullGallery] = useState(false);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(room.address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const depositMonthChoices = [
    { value: '0.5', label: `0.5 ${t('vip.months') || 'tháng'}` },
    { value: '1', label: `1 ${t('vip.months') || 'tháng'}` },
    { value: '2', label: `2 ${t('vip.months') || 'tháng'}` },
    { value: '3', label: `3 ${t('vip.months') || 'tháng'}` },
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
      alert(t('roomDetail.selfChat') || 'Bạn không thể nhắn tin với chính mình');
      return;
    }
    if (chatBox && room.landlord.id) {
      chatBox.openChatWith(room.landlord.id);
    }
  };

  const handleFavoriteClick = () => {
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
      alert(t('roomDetail.tenantOnly') || 'Chức năng đặt cọc chỉ dành cho tài khoản người thuê.');
      return;
    }

    if (!['available', 'nearly_available'].includes(room.status)) {
      alert(t('roomDetail.roomNotAvailableDeposit') || 'Phòng hiện không khả dụng để đặt cọc.');
      return;
    }

    const suggestedAmount = Math.max(1000, Math.round(room.price * selectedDepositMonths));
    setDepositAmountInput(String(suggestedAmount));
    setDepositMonthsOption('1');
    setDepositError('');
    setShowDepositModal(true);
  };

  const handleDepositNow = async () => {
    const numericAmount = Number(depositAmountInput);
    if (!Number.isFinite(numericAmount) || numericAmount < 1000) {
      setDepositError(t('roomDetail.depositMinError') || 'Số tiền đặt cọc tối thiểu là 1.000 VNĐ.');
      return;
    }

    try {
      setDepositSubmitting(true);
      setDepositError('');

      const resp = await createPreorderDepositPaymentRequest({
        roomId: room.id,
        depositAmount: numericAmount,
        depositMonths: selectedDepositMonths,
      });

      const checkoutUrl = resp.data?.payment?.checkoutUrl;
      if (checkoutUrl) {
        setRedirectingToPayOS(true);
        window.location.href = checkoutUrl;
      } else {
        setDepositError(t('roomDetail.noCheckoutUrl') || 'Không tìm thấy đường link thanh toán PayOS.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : (t('roomDetail.depositFailed') || 'Khởi tạo thanh toán đặt cọc thất bại.');
      setDepositError(msg);
    } finally {
      setDepositSubmitting(false);
    }
  };

  const statusConfig: Record<string, { label: string; color: string }> = {
    available: { label: t('roomDetail.statusAvailable') || 'Còn phòng', color: 'bg-emerald-500 text-white font-semibold' },
    occupied: { label: t('roomDetail.statusOccupied') || 'Đã thuê', color: 'bg-slate-200 text-slate-700 font-semibold' },
    nearly_available: {
      label: `Sắp trống${room.daysUntilAvailable != null ? ` (${room.daysUntilAvailable} ngày)` : ''}`,
      color: 'bg-amber-500 text-white font-semibold',
    },
    maintenance: { label: t('roomDetail.statusMaintenance') || 'Bảo trì', color: 'bg-rose-500 text-white font-semibold' },
  };
  const statusInfo = statusConfig[room.status] ?? statusConfig.available;

  const amenityIcons: Record<string, LucideIcon> = {
    'Wifi': Wifi,
    'Điều hòa': Wind,
    'Nóng lạnh': Droplet,
    'Điện riêng': Zap,
    'An ninh 24/7': Shield,
  };

  const roomImages = room.images && room.images.length > 0
    ? room.images
    : ['https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&auto=format&fit=crop&q=80'];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-foreground font-sans">
      {/* Floating Glass Sub-Header Navigation Bar */}
      <div className="sticky top-3 z-30 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2">
        <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl px-4 py-2.5 shadow-sm hover:shadow-md transition-all flex items-center justify-between gap-4">
          {/* Left: Back Button & Breadcrumbs */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-[#7A5197] bg-slate-100/90 hover:bg-[#7A5197]/10 border border-slate-200/60 hover:border-[#7A5197]/30 px-3.5 py-2 rounded-xl transition-all cursor-pointer group shrink-0 active:scale-95"
            >
              <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" />
              <span>{t('roomDetail.back') || 'Quay lại'}</span>
            </button>

            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 font-medium border-l border-slate-200/80 pl-3.5 truncate">
              <Link to="/home" className="hover:text-[#7A5197] transition-colors shrink-0">
                {t('nav.home') || 'Trang chủ'}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <Link to="/rooms" className="hover:text-[#7A5197] transition-colors shrink-0">
                {t('nav.rooms') || 'Phòng trọ'}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-900 font-semibold truncate max-w-[220px] lg:max-w-[360px]">
                {room.title}
              </span>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              onClick={handleFavoriteClick}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer border active:scale-95 ${
                favorited
                  ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                  : 'bg-slate-100/90 text-slate-700 border-slate-200/60 hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200'
              }`}
            >
              <Heart
                className={`w-4 h-4 transition-transform duration-200 ${
                  favorited ? 'fill-rose-500 text-rose-500 scale-110' : 'text-slate-600'
                }`}
              />
              <span className="hidden sm:inline">{favorited ? 'Đã lưu' : 'Lưu tin'}</span>
            </button>

            <button
              onClick={handleShare}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all cursor-pointer border active:scale-95 ${
                copied
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 shadow-2xs'
                  : 'bg-slate-100/90 text-slate-700 border-slate-200/60 hover:bg-slate-200/80 hover:text-slate-900'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span className="hidden sm:inline">Đã sao chép</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-slate-600" />
                  <span className="hidden sm:inline">Chia sẻ</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-8">
        
        {/* Architectural Bento Gallery Grid */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 h-[380px] sm:h-[460px] lg:h-[500px]">
            {/* Main Featured Photo (Left 7 cols) */}
            <div
              className="lg:col-span-7 h-full relative rounded-3xl overflow-hidden shadow-sm group border border-slate-200/80 cursor-pointer bg-slate-900"
              onClick={() => setShowFullGallery(true)}
            >
              <img
                src={roomImages[selectedImage] || roomImages[0]}
                alt={room.title}
                crossOrigin="anonymous"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

              {/* Floating Status & Counter Pills */}
              <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black/40 backdrop-blur-md text-white border border-white/20">
                  RentMate Verified
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between">
                <span className="text-xs text-white/90 font-medium bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10">
                  📷 Ảnh {selectedImage + 1} / {roomImages.length}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowFullGallery(true);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-white/90 hover:bg-white text-slate-900 text-xs font-bold transition-colors flex items-center gap-1.5 shadow-md"
                >
                  <Eye className="w-3.5 h-3.5" /> Xem tất cả ảnh
                </button>
              </div>
            </div>

            {/* Side Gallery 2x2 Grid (Right 5 cols) */}
            <div className="hidden lg:grid lg:col-span-5 grid-cols-2 grid-rows-2 gap-3 h-full">
              {[0, 1, 2, 3].map((idx) => {
                const imgUrl = roomImages[idx] || roomImages[0];
                const isSelected = selectedImage === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`relative w-full h-full rounded-2xl overflow-hidden border-2 transition-all group cursor-pointer ${
                      isSelected
                        ? 'border-[#7A5197] ring-2 ring-[#7A5197]/30 shadow-md'
                        : 'border-transparent opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Gallery ${idx + 1}`}
                      crossOrigin="anonymous"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {idx === 3 && roomImages.length > 4 && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center text-white font-bold text-sm">
                        +{roomImages.length - 4} ảnh khác
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Thumbnail Strip */}
          {roomImages.length > 1 && (
            <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {roomImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`shrink-0 w-20 h-14 rounded-xl overflow-hidden border-2 transition-all ${
                    selectedImage === idx ? 'border-[#7A5197] ring-2 ring-[#7A5197]/30' : 'border-transparent opacity-60'
                  }`}
                >
                  <img src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* REVERSED MASTER-DETAIL GRID LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Sticky Landlord & Booking Card (5 Cols) */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            
            {/* Main Action & Price Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center justify-between pb-5 border-b border-slate-100">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-1">
                    Giá thuê trọn gói
                  </span>
                  <p className="text-3xl font-extrabold text-[#7A5197] leading-none">
                    {room.price.toLocaleString('vi-VN')} <span className="text-sm font-medium text-slate-500">₫/tháng</span>
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 block mb-1">Diện tích</span>
                  <span className="text-base font-extrabold text-slate-800 bg-slate-100 px-3 py-1 rounded-xl">
                    {room.area} m²
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-3 pt-5">
                <button
                  type="button"
                  onClick={handleOpenDepositModal}
                  disabled={depositSubmitting || !['available', 'nearly_available'].includes(room.status)}
                  className="w-full h-[52px] rounded-2xl bg-gradient-to-r from-[#7A5197] to-[#5B3777] hover:from-[#633E7D] hover:to-[#4A2B63] text-white font-bold text-base shadow-[0_4px_18px_rgba(122,81,151,0.35)] hover:shadow-[0_6px_24px_rgba(122,81,151,0.5)] transition-all active:scale-[0.985] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Lock className="w-4 h-4 text-purple-200" />
                  <span>
                    {depositSubmitting
                      ? (t('roomDetail.depositSubmitting') || 'Đang xử lý...')
                      : ['available', 'nearly_available'].includes(room.status)
                      ? (t('roomDetail.depositNow') || 'Đặt cọc giữ phòng ngay (PayOS)')
                      : (t('roomDetail.unavailable') || 'Phòng tạm ngưng')}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleContactNow}
                  className="w-full h-[52px] rounded-2xl border-2 border-[#7A5197]/30 text-[#7A5197] hover:border-[#7A5197] hover:bg-[#7A5197]/5 font-semibold text-base transition-all active:scale-[0.985] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-5 h-5 text-[#7A5197]" />
                  <span>{user ? (t('roomDetail.contactNow') || 'Nhắn tin với chủ nhà') : (t('roomDetail.loginToChat') || 'Đăng nhập để nhắn tin')}</span>
                </button>
              </div>

              {/* Security Deposit Badge */}
              <div className="mt-5 p-3.5 bg-emerald-50/80 rounded-2xl border border-emerald-200/80 flex items-start gap-3">
                <Shield className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="text-xs text-emerald-900 leading-relaxed">
                  <strong className="block font-bold mb-0.5">Bảo hộ cọc RentMate Guarantee</strong>
                  Tiền cọc của bạn được tạm giữ an toàn 100% cho đến khi ký hợp đồng chính thức.
                </div>
              </div>
            </div>

            {/* Verified Landlord Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
              <h3 className="font-heading font-bold text-sm uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-blue-500" />
                Chủ nhà cho thuê
              </h3>

              <div className="flex items-center gap-3.5 mb-4 pb-4 border-b border-slate-100">
                <Link to={`/landlord/${room.landlord.id}`} className="shrink-0 hover:opacity-80 transition-opacity">
                  <img
                    src={room.landlord.avatar || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80'}
                    alt={room.landlord.name}
                    crossOrigin="anonymous"
                    className="w-13 h-13 rounded-2xl object-cover border border-slate-200"
                  />
                </Link>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 text-base mb-0.5 truncate"><T>{room.landlord.name}</T></p>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-bold border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Đã xác minh giấy tờ
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs font-semibold">
                {room.landlord.phone && (
                  <a
                    href={`tel:${room.landlord.phone}`}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 hover:bg-[#7A5197]/10 text-slate-800 transition-colors"
                  >
                    <Phone className="w-4 h-4 text-[#7A5197] shrink-0" />
                    <span className="text-slate-600 font-medium shrink-0">Số điện thoại:</span>
                    <span className="font-bold text-[#7A5197]">{room.landlord.phone}</span>
                  </a>
                )}
                {room.landlord.email && (
                  <a
                    href={`mailto:${room.landlord.email}`}
                    className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 hover:bg-[#7A5197]/10 text-slate-800 transition-colors min-w-0"
                  >
                    <Mail className="w-4 h-4 text-[#7A5197] shrink-0" />
                    <span className="text-slate-600 font-medium shrink-0">Email:</span>
                    <span className="font-bold text-slate-800 truncate">{room.landlord.email}</span>
                  </a>
                )}
              </div>
            </div>

            {/* Location Map & Address Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-3">
              <h3 className="font-heading font-bold text-sm uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#7A5197]" />
                Vị trí phòng trọ
              </h3>
              <p className="text-sm font-semibold text-slate-800 leading-snug">
                <T>{room.address}</T>
              </p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="flex-1 py-2 px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-3.5 h-3.5 text-slate-500" />
                  {copiedAddress ? 'Đã sao chép' : 'Sao chép địa chỉ'}
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(room.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 rounded-xl bg-[#7A5197]/10 hover:bg-[#7A5197]/20 text-[#7A5197] text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Google Maps
                </a>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Interactive Room Specification Hub (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">

            {/* Room Title & Specs Summary */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="px-3 py-1 rounded-full text-xs font-bold bg-[#7A5197]/10 text-[#7A5197] flex items-center gap-1">
                  <Building className="w-3.5 h-3.5" />
                  Dự án: <T>{room.rentalName}</T>
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-slate-900 leading-snug mb-5">
                <T>{room.title}</T>
              </h1>

              {/* Key Specs Pills Grid */}
              <div className="grid grid-cols-3 gap-3 pt-4 border-t border-slate-100">
                <div className="p-3.5 bg-[#FAF7F5] rounded-2xl border border-slate-200/60 text-center">
                  <div className="w-9 h-9 rounded-xl bg-[#7A5197]/10 text-[#7A5197] flex items-center justify-center mx-auto mb-2">
                    <Maximize className="w-4 h-4" />
                  </div>
                  <p className="text-base font-extrabold text-slate-900 mb-0">{room.area} m²</p>
                  <p className="text-[11px] text-slate-500 mb-0 font-medium">Diện tích phòng</p>
                </div>

                <div className="p-3.5 bg-[#FAF7F5] rounded-2xl border border-slate-200/60 text-center">
                  <div className="w-9 h-9 rounded-xl bg-[#7A5197]/10 text-[#7A5197] flex items-center justify-center mx-auto mb-2">
                    <Users className="w-4 h-4" />
                  </div>
                  <p className="text-base font-extrabold text-slate-900 mb-0">{room.max_occupants} người</p>
                  <p className="text-[11px] text-slate-500 mb-0 font-medium">Sức chứa tối đa</p>
                </div>

                <div className="p-3.5 bg-[#FAF7F5] rounded-2xl border border-slate-200/60 text-center">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                    <Shield className="w-4 h-4" />
                  </div>
                  <p className="text-base font-extrabold text-emerald-700 mb-0">An ninh</p>
                  <p className="text-[11px] text-slate-500 mb-0 font-medium">Khóa camera 24/7</p>
                </div>
              </div>
            </div>

            {/* Amenities Grid */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <h3 className="font-heading font-bold text-lg text-slate-900 mb-4">
                Tiện nghi phòng trọ
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {room.amenities.map((amenity, index) => {
                  const Icon = amenityIcons[amenity] || Check;
                  return (
                    <div key={index} className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF7F5] border border-slate-200/60">
                      <div className="w-8 h-8 rounded-xl bg-[#7A5197]/10 flex items-center justify-center shrink-0">
                        <Icon className="w-4 h-4 text-[#7A5197]" />
                      </div>
                      <span className="text-xs font-semibold text-slate-800"><T>{amenity}</T></span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Detailed Description */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <h3 className="font-heading font-bold text-lg text-slate-900 mb-4">
                Mô tả chi tiết phòng
              </h3>
              <div className="text-slate-700 leading-relaxed whitespace-pre-line text-sm">
                <T>{room.description}</T>
              </div>
            </div>

            {/* Reviews Section */}
            <RoomReviews roomId={room.id} roomTitle={room.title} />
          </div>

        </div>

      </main>

      {/* Full Screen Lightbox Modal */}
      {showFullGallery && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6" onClick={() => setShowFullGallery(false)}>
          <div className="flex items-center justify-between text-white z-10">
            <span className="text-sm font-semibold">Ảnh {selectedImage + 1} / {roomImages.length}</span>
            <button
              onClick={() => setShowFullGallery(false)}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-bold transition-colors"
            >
              Đóng lightbox
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center p-4">
            <img
              src={roomImages[selectedImage]}
              alt={room.title}
              className="max-h-[80vh] max-w-full object-contain rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="flex items-center justify-center gap-2 overflow-x-auto py-2 z-10">
            {roomImages.map((img, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage(idx);
                }}
                className={`w-16 h-12 rounded-lg overflow-hidden border-2 transition-all ${
                  selectedImage === idx ? 'border-white scale-110' : 'border-transparent opacity-50'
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
            aria-label="Đóng"
            onClick={() => {
              if (!depositSubmitting) setShowDepositModal(false);
            }}
            className="absolute inset-0 bg-black/50 backdrop-blur-xs"
          />

          <section className="relative w-full max-w-md rounded-3xl border border-white/40 bg-white p-6 sm:p-8 shadow-2xl z-10">
            <h3 className="font-heading font-extrabold text-xl text-slate-900 mb-1.5">{t('roomDetail.depositTitle') || 'Đặt cọc giữ phòng'}</h3>
            <p className="text-sm text-slate-500 mb-5">
              {t('roomDetail.depositSubtitle') || 'Chọn số tháng cọc và xác nhận số tiền để chuyển hướng tới cổng PayOS an toàn.'}
            </p>

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">{t('roomDetail.depositMonths') || 'Số tháng đặt cọc'}</label>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {depositMonthChoices.map((choice) => (
                <button
                  key={choice.value}
                  type="button"
                  onClick={() => {
                    setDepositMonthsOption(choice.value);
                    setDepositAmountInput(String(Math.max(1000, Math.round(room.price * Number(choice.value)))));
                    if (depositError) setDepositError('');
                  }}
                  className={`rounded-xl border px-2 py-2.5 text-sm font-bold transition-all cursor-pointer ${depositMonthsOption === choice.value
                    ? 'border-[#7A5197] bg-[#7A5197]/10 text-[#7A5197]'
                    : 'border-border bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  disabled={depositSubmitting}
                >
                  {choice.label}
                </button>
              ))}
            </div>

            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">{t('roomDetail.depositAmount') || 'Số tiền đặt cọc (VNĐ)'}</label>
            <input
              value={depositAmountInput}
              onChange={(e) => {
                const onlyDigits = e.target.value.replace(/[^0-9]/g, '');
                setDepositAmountInput(onlyDigits);
                if (depositError) setDepositError('');
              }}
              inputMode="numeric"
              placeholder="Ví dụ: 3500000"
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 text-slate-900 font-semibold focus:outline-none focus:border-[#7A5197] focus:ring-2 focus:ring-[#7A5197]/30"
              disabled={depositSubmitting}
            />

            {!!depositAmountInput && (
              <p className="mt-2 text-sm text-slate-500 font-medium">
                {t('roomDetail.depositEquiv') || 'Tương đương:'} <span className="font-extrabold text-[#7A5197]">{Number(depositAmountInput || 0).toLocaleString('vi-VN')} ₫</span>
              </p>
            )}

            {depositError && (
              <p className="mt-2 text-xs font-semibold text-rose-600 bg-rose-50 p-2.5 rounded-xl border border-rose-200">
                {depositError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="rounded-xl border border-border px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-all cursor-pointer"
                disabled={depositSubmitting}
              >
                {t('roomDetail.cancel') || 'Hủy'}
              </button>
              <button
                type="button"
                onClick={handleDepositNow}
                disabled={depositSubmitting}
                className="rounded-xl bg-[#7A5197] hover:bg-[#633E7D] px-6 py-2.5 text-sm font-bold text-white shadow-md transition-all cursor-pointer disabled:opacity-60"
              >
                {depositSubmitting ? (t('common.loading') || 'Đang xử lý...') : (t('roomDetail.continuePayment') || 'Thanh toán ngay')}
              </button>
            </div>
          </section>
        </div>
      )}

      {redirectingToPayOS && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-60">
          <div className="rounded-2xl border border-[#7A5197]/30 bg-white px-5 py-3 text-sm font-bold text-[#7A5197] shadow-xl">
            {t('roomDetail.redirecting') || 'Đang chuyển hướng tới cổng thanh toán PayOS...'}
          </div>
        </div>
      )}
    </div>
  );
}
