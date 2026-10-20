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
  Lock,
  Building,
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
    available: { label: t('roomDetail.statusAvailable') || 'Còn phòng', color: 'bg-emerald-50 text-emerald-800' },
    occupied: { label: t('roomDetail.statusOccupied') || 'Đã thuê', color: 'bg-muted text-muted-foreground' },
    nearly_available: {
      label: `Sắp trống${room.daysUntilAvailable != null ? ` (${room.daysUntilAvailable} ngày)` : ''}`,
      color: 'bg-amber-50 text-amber-800',
    },
    maintenance: { label: t('roomDetail.statusMaintenance') || 'Bảo trì', color: 'bg-red-50 text-red-800' },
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
    <div className="min-h-dvh bg-background text-foreground">
      {/* Sub-header: back, breadcrumbs, actions */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-sm font-medium text-foreground bg-card hover:bg-muted border border-border rounded-md transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('roomDetail.back') || 'Quay lại'}</span>
            </button>

            <nav className="hidden md:flex items-center gap-1.5 text-sm text-muted-foreground truncate">
              <Link to="/home" className="hover:text-primary transition-colors shrink-0">
                {t('nav.home') || 'Trang chủ'}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <Link to="/rooms" className="hover:text-primary transition-colors shrink-0">
                {t('nav.rooms') || 'Phòng trọ'}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span className="text-foreground truncate max-w-[220px] lg:max-w-[360px]">
                {room.title}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={handleFavoriteClick}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer border ${
                favorited
                  ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                  : 'bg-card text-foreground border-border hover:bg-muted'
              }`}
            >
              <Heart className={`w-4 h-4 ${favorited ? 'fill-rose-600 text-rose-600' : 'text-muted-foreground'}`} />
              <span className="hidden sm:inline">{favorited ? 'Đã lưu' : 'Lưu tin'}</span>
            </button>

            <button
              onClick={handleShare}
              className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer border ${
                copied
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-card text-foreground border-border hover:bg-muted'
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-700" />
                  <span className="hidden sm:inline">Đã sao chép</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-muted-foreground" />
                  <span className="hidden sm:inline">Chia sẻ</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6.5 space-y-6.5">
        {/* Gallery */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-2.5 h-[320px] sm:h-[400px] lg:h-[440px]">
            <div
              className="h-full relative rounded-lg overflow-hidden cursor-pointer bg-muted"
              onClick={() => setShowFullGallery(true)}
            >
              <img
                src={roomImages[selectedImage] || roomImages[0]}
                alt={room.title}
                crossOrigin="anonymous"
                className="w-full h-full object-cover"
              />

              <div className="absolute top-4 left-4 z-10">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between">
                <span className="text-xs text-white font-medium bg-black/40 px-2.5 py-1 rounded-md">
                  Ảnh {selectedImage + 1} / {roomImages.length}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowFullGallery(true);
                  }}
                  className="h-8 px-3 rounded-md bg-white hover:bg-muted text-foreground text-sm font-medium transition-colors flex items-center gap-1.5"
                >
                  <Eye className="w-4 h-4" /> Xem tất cả ảnh
                </button>
              </div>
            </div>

            <div className="hidden lg:grid grid-cols-2 grid-rows-2 gap-2.5 h-full">
              {[0, 1, 2, 3].map((idx) => {
                const imgUrl = roomImages[idx] || roomImages[0];
                const isSelected = selectedImage === idx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`relative w-full h-full rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                      isSelected ? 'border-primary' : 'border-transparent hover:border-border'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Gallery ${idx + 1}`}
                      crossOrigin="anonymous"
                      className="w-full h-full object-cover"
                    />
                    {idx === 3 && roomImages.length > 4 && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white font-medium text-sm">
                        +{roomImages.length - 4} ảnh khác
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {roomImages.length > 1 && (
            <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {roomImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`shrink-0 w-20 aspect-[4/3] rounded-md overflow-hidden border-2 transition-colors ${
                    selectedImage === idx ? 'border-primary' : 'border-transparent'
                  }`}
                >
                  <img src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Golden split: main 61.8% | side 38.2% */}
        <div className="grid-phi items-start">
          {/* MAIN */}
          <div className="space-y-4 min-w-0">
            <section className="bg-card rounded-lg border border-border p-6.5">
              <p className="text-sm text-muted-foreground mb-1.5 flex items-center gap-1.5">
                <Building className="w-4 h-4" />
                <span>Dự án: <T>{room.rentalName}</T></span>
              </p>

              <h1 className="text-2xl font-semibold text-foreground mb-4">
                <T>{room.title}</T>
              </h1>

              <dl className="grid grid-cols-2 gap-4 text-base">
                <div className="flex items-center gap-2.5">
                  <Maximize className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div>
                    <dt className="text-sm text-muted-foreground">Diện tích phòng</dt>
                    <dd className="font-medium text-foreground tabular-nums">{room.area} m²</dd>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Users className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div>
                    <dt className="text-sm text-muted-foreground">Sức chứa tối đa</dt>
                    <dd className="font-medium text-foreground tabular-nums">{room.max_occupants} người</dd>
                  </div>
                </div>
              </dl>
            </section>

            {room.amenities.length > 0 && (
              <section className="bg-card rounded-lg border border-border p-6.5">
                <h2 className="text-xl font-semibold text-foreground mb-4">Tiện nghi phòng trọ</h2>
                <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5">
                  {room.amenities.map((amenity, index) => {
                    const Icon = amenityIcons[amenity] || Check;
                    return (
                      <li key={index} className="flex items-center gap-2.5 text-base text-foreground">
                        <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
                        <T>{amenity}</T>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <section className="bg-card rounded-lg border border-border p-6.5">
              <h2 className="text-xl font-semibold text-foreground mb-4">Mô tả chi tiết phòng</h2>
              <div className="text-base text-foreground whitespace-pre-line">
                <T>{room.description}</T>
              </div>
            </section>

            <RoomReviews roomId={room.id} roomTitle={room.title} />
          </div>

          {/* SIDE */}
          <aside className="space-y-4 lg:sticky lg:top-20">
            <section className="bg-card rounded-lg border border-border p-6.5">
              <p className="text-sm text-muted-foreground mb-1">Giá thuê trọn gói</p>
              <p className="text-2xl font-bold text-price tabular-nums mb-1">
                {room.price.toLocaleString('vi-VN')} <span className="text-sm font-medium text-muted-foreground">₫/tháng</span>
              </p>
              <p className="text-sm text-muted-foreground tabular-nums">{room.area} m²</p>

              <div className="space-y-2.5 mt-4">
                <button
                  type="button"
                  onClick={handleOpenDepositModal}
                  disabled={depositSubmitting || !['available', 'nearly_available'].includes(room.status)}
                  className="w-full h-10 px-4 rounded-md bg-primary hover:bg-primary-hover text-white font-medium text-sm transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  <Lock className="w-4 h-4" />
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
                  className="w-full h-10 px-4 rounded-md border border-border bg-card text-foreground hover:border-primary hover:text-primary font-medium text-sm transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{user ? (t('roomDetail.contactNow') || 'Nhắn tin với chủ nhà') : (t('roomDetail.loginToChat') || 'Đăng nhập để nhắn tin')}</span>
                </button>
              </div>

              <p className="mt-4 text-sm text-muted-foreground flex items-start gap-2">
                <Shield className="w-4 h-4 shrink-0 mt-0.5" />
                <span>Tiền cọc được tạm giữ cho đến khi ký hợp đồng chính thức.</span>
              </p>
            </section>

            <section className="bg-card rounded-lg border border-border p-6.5">
              <h2 className="text-lg font-semibold text-foreground mb-4">Chủ nhà cho thuê</h2>

              <div className="flex items-center gap-2.5 mb-4">
                <Link to={`/landlord/${room.landlord.id}`} className="shrink-0 hover:opacity-80 transition-opacity">
                  <img
                    src={room.landlord.avatar || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80'}
                    alt={room.landlord.name}
                    crossOrigin="anonymous"
                    className="w-10 h-10 rounded-full object-cover"
                  />
                </Link>
                <Link to={`/landlord/${room.landlord.id}`} className="min-w-0 font-medium text-foreground hover:text-primary truncate">
                  <T>{room.landlord.name}</T>
                </Link>
              </div>

              <div className="space-y-1.5 text-sm">
                {room.landlord.phone && (
                  <a href={`tel:${room.landlord.phone}`} className="flex items-center gap-2.5 py-1 text-foreground hover:text-primary transition-colors">
                    <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="tabular-nums">{room.landlord.phone}</span>
                  </a>
                )}
                {room.landlord.email && (
                  <a href={`mailto:${room.landlord.email}`} className="flex items-center gap-2.5 py-1 text-foreground hover:text-primary transition-colors min-w-0">
                    <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{room.landlord.email}</span>
                  </a>
                )}
              </div>
            </section>

            <section className="bg-card rounded-lg border border-border p-6.5 space-y-2.5">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                Vị trí phòng trọ
              </h2>
              <p className="text-base text-foreground">
                <T>{room.address}</T>
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="flex-1 h-8 px-3 rounded-md border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors flex items-center justify-center gap-1.5"
                >
                  <Copy className="w-4 h-4 text-muted-foreground" />
                  {copiedAddress ? 'Đã sao chép' : 'Sao chép địa chỉ'}
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(room.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded-md border border-border text-primary text-sm font-medium hover:bg-primary-soft transition-colors flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" />
                  Google Maps
                </a>
              </div>
            </section>
          </aside>
        </div>
      </main>

      {/* Full Screen Lightbox Modal */}
      {showFullGallery && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6" onClick={() => setShowFullGallery(false)}>
          <div className="flex items-center justify-between text-white z-10">
            <span className="text-sm font-semibold">Ảnh {selectedImage + 1} / {roomImages.length}</span>
            <button
              onClick={() => setShowFullGallery(false)}
              className="h-8 px-3 bg-white/20 hover:bg-white/30 text-white rounded-md text-sm font-medium transition-colors"
            >
              Đóng lightbox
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

          <div className="flex items-center justify-center gap-2 overflow-x-auto py-2 z-10">
            {roomImages.map((img, idx) => (
              <button
                key={idx}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelectedImage(idx);
                }}
                className={`w-16 aspect-[4/3] rounded-md overflow-hidden border-2 transition-colors ${
                  selectedImage === idx ? 'border-white' : 'border-transparent opacity-70'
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
            className="absolute inset-0 bg-black/50"
          />

          <section data-ui="dialog" className="relative w-full max-w-md rounded-lg border border-border bg-card p-6.5 shadow-xl z-10">
            <h3 className="text-lg font-semibold text-foreground mb-1">{t('roomDetail.depositTitle') || 'Đặt cọc giữ phòng'}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {t('roomDetail.depositSubtitle') || 'Chọn số tháng cọc và xác nhận số tiền để chuyển hướng tới cổng PayOS an toàn.'}
            </p>

            <label className="block text-sm font-medium text-foreground mb-1.5">{t('roomDetail.depositMonths') || 'Số tháng đặt cọc'}</label>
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
                  className={`h-8 rounded-md border px-2 text-sm font-medium transition-colors cursor-pointer ${depositMonthsOption === choice.value
                    ? 'border-primary bg-primary-soft text-foreground'
                    : 'border-border bg-card text-foreground hover:bg-muted'
                    }`}
                  disabled={depositSubmitting}
                >
                  {choice.label}
                </button>
              ))}
            </div>

            <label className="block text-sm font-medium text-foreground mb-1.5">{t('roomDetail.depositAmount') || 'Số tiền đặt cọc (VNĐ)'}</label>
            <input
              value={depositAmountInput}
              onChange={(e) => {
                const onlyDigits = e.target.value.replace(/[^0-9]/g, '');
                setDepositAmountInput(onlyDigits);
                if (depositError) setDepositError('');
              }}
              inputMode="numeric"
              placeholder="Ví dụ: 3500000"
              className="w-full h-10 rounded-md border border-input px-3 text-sm text-foreground tabular-nums focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              disabled={depositSubmitting}
            />

            {!!depositAmountInput && (
              <p className="mt-2 text-sm text-muted-foreground">
                {t('roomDetail.depositEquiv') || 'Tương đương:'} <span className="font-bold text-price tabular-nums">{Number(depositAmountInput || 0).toLocaleString('vi-VN')} ₫</span>
              </p>
            )}

            {depositError && (
              <p className="mt-2 text-sm text-red-800 bg-red-50 p-2.5 rounded-md">
                {depositError}
              </p>
            )}

            <div className="mt-4 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowDepositModal(false)}
                className="h-8 rounded-md border border-border px-3 text-sm font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
                disabled={depositSubmitting}
              >
                {t('roomDetail.cancel') || 'Hủy'}
              </button>
              <button
                type="button"
                onClick={handleDepositNow}
                disabled={depositSubmitting}
                className="h-8 rounded-md bg-primary hover:bg-primary-hover px-3 text-sm font-medium text-white transition-colors cursor-pointer disabled:opacity-60"
              >
                {depositSubmitting ? (t('common.loading') || 'Đang xử lý...') : (t('roomDetail.continuePayment') || 'Thanh toán ngay')}
              </button>
            </div>
          </section>
        </div>
      )}

      {redirectingToPayOS && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-60">
          <div data-ui="toast" className="rounded-lg border border-border bg-card px-4 py-2.5 text-sm font-medium text-foreground shadow-xl">
            {t('roomDetail.redirecting') || 'Đang chuyển hướng tới cổng thanh toán PayOS...'}
          </div>
        </div>
      )}
    </div>
  );
}
