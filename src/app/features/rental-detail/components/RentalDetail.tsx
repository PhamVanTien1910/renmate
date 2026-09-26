import {
  ArrowLeft,
  Heart,
  Share2,
  MapPin,
  Building2,
  Wifi,
  Wind,
  Droplet,
  Car,
  Shield,
  Phone,
  Mail,
  Check,
  Bed,
  MessageCircle,
  ChevronRight,
  Eye,
  BadgeCheck,
  CheckCircle2,
  Copy,
  ExternalLink,
} from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { useFavorites } from '@/app/context/useFavorites';
import { useAuth } from '@/app/context/useAuth';
import { useChatBox } from '@/app/context/useChatBox';
import type { RentalDetailData } from '../types';

interface RentalDetailProps {
  rental: RentalDetailData;
  onBack: () => void;
  onViewRoom: (roomId: string) => void;
}

export function RentalDetail({ rental, onBack, onViewRoom }: RentalDetailProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const chatBox = useChatBox();
  const { isFavorite, addFavorite, removeFavorite } = useFavorites();
  const [selectedImage, setSelectedImage] = useState(0);
  const [copied, setCopied] = useState(false);
  const [copiedAddress, setCopiedAddress] = useState(false);
  const [showFullGallery, setShowFullGallery] = useState(false);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(rental.address);
    setCopiedAddress(true);
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleContactRental = () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (rental.landlord.id === user.id) {
      alert('Bạn không thể nhắn tin với chính mình');
      return;
    }
    if (chatBox && rental.landlord.id) {
      chatBox.openChatWith(rental.landlord.id);
    }
  };

  const handleRoomFavorite = (room: typeof rental.rooms[0]) => {
    if (isFavorite(room.id)) {
      removeFavorite(room.id);
    } else {
      addFavorite({
        id: room.id,
        name: room.title,
        price: room.price,
        area: room.area,
        address: rental.address,
        image: room.images?.[0] ?? '',
        available: room.status === 'available',
      });
    }
  };

  const statusConfig: Record<string, { label: string; color: string }> = {
    AVAILABLE: { label: t('rentalDetail.statusAvailable') || 'Đang mở cho thuê', color: 'bg-emerald-500 text-white font-semibold' },
    UNAVAILABLE: { label: t('rentalDetail.statusUnavailable') || 'Hết phòng', color: 'bg-slate-200 text-slate-700 font-semibold' },
    HIDDEN: { label: t('rentalDetail.statusHidden') || 'Tạm ẩn', color: 'bg-slate-200 text-slate-700 font-semibold' },
    VIOLATE: { label: t('rentalDetail.statusViolate') || 'Vi phạm', color: 'bg-rose-500 text-white font-semibold' },
    PENDING: { label: t('rentalDetail.statusPending') || 'Chờ duyệt', color: 'bg-amber-500 text-white font-semibold' },
  };
  const statusInfo = statusConfig[rental.status] ?? statusConfig.AVAILABLE;

  const amenityIcons: Record<string, typeof Check> = {
    'Wifi miễn phí': Wifi,
    'Wifi': Wifi,
    'Điều hòa': Wind,
    'Nóng lạnh': Droplet,
    'Bãi xe': Car,
    'An ninh 24/7': Shield,
    'An ninh': Shield,
  };
  const defaultPlaceholder = 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800';

  const rentalImages = rental.images && rental.images.length > 0
    ? rental.images
    : [defaultPlaceholder];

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
              <span>{t('rentalDetail.back') || 'Quay lại'}</span>
            </button>

            <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 font-medium border-l border-slate-200/80 pl-3.5 truncate">
              <Link to="/home" className="hover:text-[#7A5197] transition-colors shrink-0">
                {t('nav.home') || 'Trang chủ'}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <Link to="/rooms" className="hover:text-[#7A5197] transition-colors shrink-0">
                {t('nav.rooms') || 'Tòa nhà'}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="text-slate-900 font-semibold truncate max-w-[220px] lg:max-w-[360px]">
                {rental.title}
              </span>
            </div>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2.5 shrink-0">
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
              <ImageWithFallback
                src={rentalImages[selectedImage] || rentalImages[0]}
                alt={rental.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />

              {/* Floating Badges */}
              <div className="absolute top-4 left-4 z-10 flex items-center gap-2">
                <span className={`px-3 py-1 rounded-full text-xs font-bold tracking-wide ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-black/40 backdrop-blur-md text-white border border-white/20">
                  Dự án đã kiểm định
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between">
                <span className="text-xs text-white/90 font-medium bg-black/50 backdrop-blur-md px-3 py-1.5 rounded-xl border border-white/10">
                  📷 Ảnh {selectedImage + 1} / {rentalImages.length}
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
                const imgUrl = rentalImages[idx] || rentalImages[0];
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
                    <ImageWithFallback
                      src={imgUrl}
                      alt={`Gallery ${idx + 1}`}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {idx === 3 && rentalImages.length > 4 && (
                      <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center text-white font-bold text-sm">
                        +{rentalImages.length - 4} ảnh khác
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Thumbnail Strip */}
          {rentalImages.length > 1 && (
            <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
              {rentalImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`shrink-0 w-20 h-14 rounded-xl overflow-hidden border-2 transition-all ${
                    selectedImage === idx ? 'border-[#7A5197] ring-2 ring-[#7A5197]/30' : 'border-transparent opacity-60'
                  }`}
                >
                  <ImageWithFallback src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* REVERSED MASTER-DETAIL GRID LAYOUT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT COLUMN: Sticky Landlord & Quick Contact Card (5 Cols) */}
          <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
            
            {/* Availability Summary Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-7 shadow-sm hover:shadow-md transition-shadow text-center">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 block mb-2">
                Trạng thái phòng khả dụng
              </span>
              <p className="text-3xl font-extrabold text-emerald-600 mb-1">
                {rental.availableRoom} <span className="text-sm font-normal text-slate-500">/ {rental.totalRooms} phòng trống</span>
              </p>

              <button
                type="button"
                onClick={handleContactRental}
                className="mt-5 w-full h-[52px] rounded-2xl bg-gradient-to-r from-[#7A5197] to-[#5B3777] hover:from-[#633E7D] hover:to-[#4A2B63] text-white font-bold text-base shadow-[0_4px_18px_rgba(122,81,151,0.35)] hover:shadow-[0_6px_24px_rgba(122,81,151,0.5)] transition-all active:scale-[0.985] flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-5 h-5 text-white" />
                <span>{user ? (t('rentalDetail.contactRent') || 'Liên hệ chủ nhà ngay') : (t('auth.login') || 'Đăng nhập để liên hệ')}</span>
              </button>
            </div>

            {/* Verified Landlord Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm">
              <h3 className="font-heading font-bold text-sm uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
                <BadgeCheck className="w-4 h-4 text-blue-500" />
                {t('rentalDetail.landlord') || 'Chủ nhà quản lý'}
              </h3>

              <div className="flex items-center gap-3.5 mb-4 pb-4 border-b border-slate-100">
                <Link to={`/landlord/${rental.landlord.id}`} className="shrink-0 hover:opacity-80 transition-opacity">
                  <ImageWithFallback
                    src={rental.landlord.avatar || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80'}
                    alt={rental.landlord.name}
                    className="w-13 h-13 rounded-2xl object-cover border border-slate-200"
                  />
                </Link>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 text-base mb-0.5 truncate">{rental.landlord.name || 'Chủ nhà chính chủ'}</p>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full font-bold border border-emerald-200">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    Đã xác minh KYC RentMate
                  </span>
                </div>
              </div>

              <div className="space-y-2 text-xs font-semibold">
                {rental.landlord.phone && (
                  <a
                    href={`tel:${rental.landlord.phone}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-[#7A5197]/10 text-slate-800 transition-colors"
                  >
                    <span className="flex items-center gap-2 text-slate-600 font-medium">
                      <Phone className="w-4 h-4 text-[#7A5197]" /> Số điện thoại:
                    </span>
                    <span className="font-bold text-[#7A5197]">{rental.landlord.phone}</span>
                  </a>
                )}
                {rental.landlord.email && (
                  <a
                    href={`mailto:${rental.landlord.email}`}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-[#7A5197]/10 text-slate-800 transition-colors truncate"
                  >
                    <span className="flex items-center gap-2 text-slate-600 font-medium shrink-0">
                      <Mail className="w-4 h-4 text-[#7A5197]" /> Email:
                    </span>
                    <span className="font-bold truncate text-slate-800">{rental.landlord.email}</span>
                  </a>
                )}
              </div>
            </div>

            {/* Address & Navigation Card */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-3">
              <h3 className="font-heading font-bold text-sm uppercase tracking-wider text-slate-400 flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#7A5197]" />
                Địa chỉ dự án
              </h3>
              <p className="text-sm font-semibold text-slate-800 leading-snug">
                {rental.address}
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
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rental.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-2 px-3 rounded-xl bg-[#7A5197]/10 hover:bg-[#7A5197]/20 text-[#7A5197] text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Bản đồ
                </a>
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Project Info & Available Rooms List (7 Cols) */}
          <div className="lg:col-span-7 space-y-6">

            {/* Title & Scale Stats Summary */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-slate-900 leading-snug mb-5">
                {rental.title}
              </h1>

              <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
                <div className="p-4 bg-[#FAF7F5] rounded-2xl border border-slate-200/60 text-center">
                  <div className="w-10 h-10 rounded-xl bg-[#7A5197]/10 text-[#7A5197] flex items-center justify-center mx-auto mb-2">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <p className="text-xl font-extrabold text-slate-900 mb-0">{rental.totalRooms} phòng</p>
                  <p className="text-xs text-slate-500 mb-0 font-medium">Quy mô toàn tòa nhà</p>
                </div>

                <div className="p-4 bg-[#FAF7F5] rounded-2xl border border-slate-200/60 text-center">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mx-auto mb-2">
                    <Bed className="w-5 h-5" />
                  </div>
                  <p className="text-xl font-extrabold text-emerald-600 mb-0">{rental.availableRoom} phòng</p>
                  <p className="text-xs text-slate-500 mb-0 font-medium">Khả dụng thuê ngay</p>
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <h3 className="font-heading font-bold text-lg text-slate-900 mb-4">
                Mô tả nhà trọ / dự án
              </h3>
              <p className="text-slate-700 leading-relaxed whitespace-pre-line text-sm">
                {rental.description}
              </p>
            </div>

            {/* Project Amenities */}
            {(rental.amenities?.length ?? 0) > 0 && (
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
                <h3 className="font-heading font-bold text-lg text-slate-900 mb-4">
                  Tiện ích tòa nhà
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {rental.amenities.map((amenity, index) => {
                    const Icon = amenityIcons[amenity] || Check;
                    return (
                      <div key={`${amenity}-${index}`} className="flex items-center gap-3 p-3 rounded-2xl bg-[#FAF7F5] border border-slate-200/60">
                        <div className="w-8 h-8 rounded-xl bg-[#7A5197]/10 flex items-center justify-center shrink-0">
                          <Icon className="w-4 h-4 text-[#7A5197]" />
                        </div>
                        <span className="text-xs font-semibold text-slate-800">{amenity}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Available Rooms List */}
            <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-sm">
              <h3 className="font-heading font-bold text-lg text-slate-900 mb-5">
                Danh sách phòng thuộc dự án
              </h3>
              <div className="space-y-4">
                {rental.rooms.map((room) => {
                  const roomImages = room.images?.length ? room.images : [];
                  const thumbSrc = roomImages[0] || defaultPlaceholder;
                  return (
                    <div
                      key={room.id}
                      className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl border border-slate-200/80 hover:border-[#7A5197]/50 hover:shadow-md transition-all bg-white"
                    >
                      <div className="shrink-0 w-full sm:w-44 h-32 rounded-xl overflow-hidden bg-slate-100 border border-slate-100">
                        <ImageWithFallback
                          src={thumbSrc}
                          alt={room.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-slate-900 text-base mb-1">{room.title}</h4>
                          <div className="flex items-center gap-2 text-xs text-slate-500 mb-2">
                            <span className="font-semibold text-slate-800">{room.area} m²</span>
                            <span>•</span>
                            <span className={room.status === 'available' ? 'text-emerald-600 font-bold' : 'text-slate-400'}>
                              {room.status === 'available' ? 'Còn trống' : 'Đã thuê'}
                            </span>
                          </div>
                          {(room.amenities?.length ?? 0) > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {(room.amenities ?? []).slice(0, 4).map((a, i) => (
                                <span key={i} className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#FAF7F5] text-slate-600 border border-slate-200/60 font-medium">
                                  {a}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex sm:flex-col justify-between items-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
                        <div className="text-left sm:text-right">
                          <p className="text-xl font-extrabold text-[#7A5197] mb-0">
                            {Number(room.price).toLocaleString('vi-VN')} ₫
                          </p>
                          <span className="text-[11px] text-slate-400">/ tháng</span>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRoomFavorite(room)}
                            className="w-9 h-9 rounded-xl border border-slate-200 hover:bg-slate-100 flex items-center justify-center transition-all cursor-pointer"
                            title={isFavorite(room.id) ? 'Bỏ yêu thích' : 'Yêu thích'}
                          >
                            <Heart
                              className={`w-4 h-4 ${isFavorite(room.id) ? 'fill-rose-500 text-rose-500' : 'text-slate-600'}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewRoom(room.id)}
                            disabled={room.status !== 'available'}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                              room.status === 'available'
                                ? 'bg-[#7A5197] hover:bg-[#633E7D] text-white shadow-sm'
                                : 'bg-slate-200 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {room.status === 'available' ? 'Xem phòng' : 'Đã hết'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>

        </div>

      </main>

      {/* Lightbox Modal */}
      {showFullGallery && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6" onClick={() => setShowFullGallery(false)}>
          <div className="flex items-center justify-between text-white z-10">
            <span className="text-sm font-semibold">Ảnh {selectedImage + 1} / {rentalImages.length}</span>
            <button
              onClick={() => setShowFullGallery(false)}
              className="px-4 py-2 bg-white/20 hover:bg-white/30 text-white rounded-xl text-xs font-bold transition-colors"
            >
              Đóng
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center p-4">
            <img
              src={rentalImages[selectedImage]}
              alt={rental.title}
              className="max-h-[80vh] max-w-full object-contain rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="flex items-center justify-center gap-2 overflow-x-auto py-2 z-10">
            {rentalImages.map((img, idx) => (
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

    </div>
  );
}
