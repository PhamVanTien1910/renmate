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
    AVAILABLE: { label: t('rentalDetail.statusAvailable') || 'Đang mở cho thuê', color: 'bg-emerald-50 text-emerald-800' },
    UNAVAILABLE: { label: t('rentalDetail.statusUnavailable') || 'Hết phòng', color: 'bg-muted text-muted-foreground' },
    HIDDEN: { label: t('rentalDetail.statusHidden') || 'Tạm ẩn', color: 'bg-muted text-muted-foreground' },
    VIOLATE: { label: t('rentalDetail.statusViolate') || 'Vi phạm', color: 'bg-red-50 text-red-800' },
    PENDING: { label: t('rentalDetail.statusPending') || 'Chờ duyệt', color: 'bg-amber-50 text-amber-800' },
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
    <div className="min-h-dvh bg-background text-foreground">
      {/* Sub-header: back, breadcrumbs, share */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-sm font-medium text-foreground bg-card hover:bg-muted border border-border rounded-md transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('rentalDetail.back') || 'Quay lại'}</span>
            </button>

            <nav className="hidden md:flex items-center gap-1.5 text-sm text-muted-foreground truncate">
              <Link to="/home" className="hover:text-primary transition-colors shrink-0">
                {t('nav.home') || 'Trang chủ'}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <Link to="/rooms" className="hover:text-primary transition-colors shrink-0">
                {t('nav.rooms') || 'Tòa nhà'}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span className="text-foreground truncate max-w-[220px] lg:max-w-[360px]">
                {rental.title}
              </span>
            </nav>
          </div>

          <button
            onClick={handleShare}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer border shrink-0 ${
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6.5 space-y-6.5">
        {/* Gallery */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-2.5 h-[320px] sm:h-[400px] lg:h-[440px]">
            <div
              className="h-full relative rounded-lg overflow-hidden cursor-pointer bg-muted"
              onClick={() => setShowFullGallery(true)}
            >
              <ImageWithFallback
                src={rentalImages[selectedImage] || rentalImages[0]}
                alt={rental.title}
                className="w-full h-full object-cover"
              />

              <div className="absolute top-4 left-4 z-10">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between">
                <span className="text-xs text-white font-medium bg-black/40 px-2.5 py-1 rounded-md">
                  Ảnh {selectedImage + 1} / {rentalImages.length}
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
                const imgUrl = rentalImages[idx] || rentalImages[0];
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
                    <ImageWithFallback
                      src={imgUrl}
                      alt={`Gallery ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 3 && rentalImages.length > 4 && (
                      <div className="absolute inset-0 bg-black/40 flex items-center justify-center text-white font-medium text-sm">
                        +{rentalImages.length - 4} ảnh khác
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {rentalImages.length > 1 && (
            <div className="flex lg:hidden items-center gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {rentalImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`shrink-0 w-20 aspect-[4/3] rounded-md overflow-hidden border-2 transition-colors ${
                    selectedImage === idx ? 'border-primary' : 'border-transparent'
                  }`}
                >
                  <ImageWithFallback src={img} alt={`Thumb ${idx}`} className="w-full h-full object-cover" />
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
              <h1 className="text-2xl font-semibold text-foreground mb-4">
                {rental.title}
              </h1>

              <dl className="grid grid-cols-2 gap-4 text-base">
                <div className="flex items-center gap-2.5">
                  <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div>
                    <dt className="text-sm text-muted-foreground">Quy mô toàn tòa nhà</dt>
                    <dd className="font-medium text-foreground tabular-nums">{rental.totalRooms} phòng</dd>
                  </div>
                </div>
                <div className="flex items-center gap-2.5">
                  <Bed className="w-4 h-4 text-muted-foreground shrink-0" />
                  <div>
                    <dt className="text-sm text-muted-foreground">Khả dụng thuê ngay</dt>
                    <dd className="font-medium text-foreground tabular-nums">{rental.availableRoom} phòng</dd>
                  </div>
                </div>
              </dl>
            </section>

            <section className="bg-card rounded-lg border border-border p-6.5">
              <h2 className="text-xl font-semibold text-foreground mb-4">Mô tả nhà trọ / dự án</h2>
              <p className="text-base text-foreground whitespace-pre-line">
                {rental.description}
              </p>
            </section>

            {(rental.amenities?.length ?? 0) > 0 && (
              <section className="bg-card rounded-lg border border-border p-6.5">
                <h2 className="text-xl font-semibold text-foreground mb-4">Tiện ích tòa nhà</h2>
                <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5">
                  {rental.amenities.map((amenity, index) => {
                    const Icon = amenityIcons[amenity] || Check;
                    return (
                      <li key={`${amenity}-${index}`} className="flex items-center gap-2.5 text-base text-foreground">
                        <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
                        {amenity}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <section className="bg-card rounded-lg border border-border p-6.5">
              <h2 className="text-xl font-semibold text-foreground mb-4">Danh sách phòng thuộc dự án</h2>
              <div className="space-y-2.5">
                {rental.rooms.map((room) => {
                  const roomImages = room.images?.length ? room.images : [];
                  const thumbSrc = roomImages[0] || defaultPlaceholder;
                  return (
                    <div
                      key={room.id}
                      className="flex flex-col sm:flex-row gap-4 p-2.5 rounded-lg border border-border hover:border-primary/40 transition-colors"
                    >
                      <div className="shrink-0 w-full sm:w-40 aspect-[4/3] rounded-md overflow-hidden bg-muted">
                        <ImageWithFallback
                          src={thumbSrc}
                          alt={room.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-base font-semibold text-foreground mb-1">{room.title}</h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
                          <span className="tabular-nums">{room.area} m²</span>
                          <span>·</span>
                          <span className={room.status === 'available' ? 'text-emerald-700 font-medium' : ''}>
                            {room.status === 'available' ? 'Còn trống' : 'Đã thuê'}
                          </span>
                        </div>
                        {(room.amenities?.length ?? 0) > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {(room.amenities ?? []).slice(0, 4).map((a, i) => (
                              <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground">
                                {a}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex sm:flex-col justify-between items-end gap-2.5 shrink-0">
                        <p className="text-lg font-bold text-price tabular-nums text-left sm:text-right">
                          {Number(room.price).toLocaleString('vi-VN')} ₫
                          <span className="block text-xs font-normal text-muted-foreground">/ tháng</span>
                        </p>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRoomFavorite(room)}
                            className="w-8 h-8 rounded-md border border-border hover:bg-muted flex items-center justify-center transition-colors cursor-pointer"
                            title={isFavorite(room.id) ? 'Bỏ yêu thích' : 'Yêu thích'}
                          >
                            <Heart
                              className={`w-4 h-4 ${isFavorite(room.id) ? 'fill-rose-600 text-rose-600' : 'text-muted-foreground'}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewRoom(room.id)}
                            disabled={room.status !== 'available'}
                            className={`h-8 px-3 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                              room.status === 'available'
                                ? 'bg-primary hover:bg-primary-hover text-white'
                                : 'bg-muted text-muted-foreground cursor-not-allowed'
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
            </section>
          </div>

          {/* SIDE */}
          <aside className="space-y-4 lg:sticky lg:top-20">
            <section className="bg-card rounded-lg border border-border p-6.5">
              <p className="text-sm text-muted-foreground mb-1">Trạng thái phòng khả dụng</p>
              <p className="text-2xl font-semibold text-foreground tabular-nums">
                {rental.availableRoom} <span className="text-sm font-normal text-muted-foreground">/ {rental.totalRooms} phòng trống</span>
              </p>

              <button
                type="button"
                onClick={handleContactRental}
                className="mt-4 w-full h-10 px-4 rounded-md bg-primary hover:bg-primary-hover text-white font-medium text-sm transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{user ? (t('rentalDetail.contactRent') || 'Liên hệ chủ nhà ngay') : (t('auth.login') || 'Đăng nhập để liên hệ')}</span>
              </button>
            </section>

            <section className="bg-card rounded-lg border border-border p-6.5">
              <h2 className="text-lg font-semibold text-foreground mb-4">{t('rentalDetail.landlord') || 'Chủ nhà quản lý'}</h2>

              <div className="flex items-center gap-2.5 mb-4">
                <Link to={`/landlord/${rental.landlord.id}`} className="shrink-0 hover:opacity-80 transition-opacity">
                  <ImageWithFallback
                    src={rental.landlord.avatar || 'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=300&q=80'}
                    alt={rental.landlord.name}
                    className="w-10 h-10 rounded-full object-cover"
                  />
                </Link>
                <Link to={`/landlord/${rental.landlord.id}`} className="min-w-0 font-medium text-foreground hover:text-primary truncate">
                  {rental.landlord.name || 'Chủ nhà chính chủ'}
                </Link>
              </div>

              <div className="space-y-1.5 text-sm">
                {rental.landlord.phone && (
                  <a href={`tel:${rental.landlord.phone}`} className="flex items-center gap-2.5 py-1 text-foreground hover:text-primary transition-colors">
                    <Phone className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="tabular-nums">{rental.landlord.phone}</span>
                  </a>
                )}
                {rental.landlord.email && (
                  <a href={`mailto:${rental.landlord.email}`} className="flex items-center gap-2.5 py-1 text-foreground hover:text-primary transition-colors min-w-0">
                    <Mail className="w-4 h-4 text-muted-foreground shrink-0" />
                    <span className="truncate">{rental.landlord.email}</span>
                  </a>
                )}
              </div>
            </section>

            <section className="bg-card rounded-lg border border-border p-6.5 space-y-2.5">
              <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                Địa chỉ dự án
              </h2>
              <p className="text-base text-foreground">{rental.address}</p>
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
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rental.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-8 px-3 rounded-md border border-border text-primary text-sm font-medium hover:bg-primary-soft transition-colors flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-4 h-4" />
                  Bản đồ
                </a>
              </div>
            </section>
          </aside>
        </div>
      </main>

      {/* Lightbox Modal */}
      {showFullGallery && (
        <div className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between p-4 sm:p-6" onClick={() => setShowFullGallery(false)}>
          <div className="flex items-center justify-between text-white z-10">
            <span className="text-sm font-semibold">Ảnh {selectedImage + 1} / {rentalImages.length}</span>
            <button
              onClick={() => setShowFullGallery(false)}
              className="h-8 px-3 bg-white/20 hover:bg-white/30 text-white rounded-md text-sm font-medium transition-colors"
            >
              Đóng
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center p-4">
            <img
              src={rentalImages[selectedImage]}
              alt={rental.title}
              className="max-h-[80vh] max-w-full object-contain rounded-lg"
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

    </div>
  );
}
