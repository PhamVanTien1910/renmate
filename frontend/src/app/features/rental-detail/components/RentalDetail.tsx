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
import { message } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';
import { T } from '@/app/components/T';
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
      message.warning(t('roomDetail.selfChat'));
      return;
    }
    if (chatBox && rental.landlord.id) {
      chatBox.openChatWith(rental.landlord.id);
    }
  };

  const handleRoomFavorite = (room: typeof rental.rooms[0]) => {
    if (!user) {
      message.warning(t('pub.common.loginToFavorite'));
      navigate('/login');
      return;
    }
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
    AVAILABLE: { label: t('rentalDetail.statusAvailable'), color: 'bg-emerald-50 text-emerald-800' },
    UNAVAILABLE: { label: t('rentalDetail.statusUnavailable'), color: 'bg-muted text-muted-foreground' },
    HIDDEN: { label: t('rentalDetail.statusHidden'), color: 'bg-muted text-muted-foreground' },
    VIOLATE: { label: t('rentalDetail.statusViolate'), color: 'bg-red-50 text-red-800' },
    PENDING: { label: t('rentalDetail.statusPending'), color: 'bg-amber-50 text-amber-800' },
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
  const defaultPlaceholder = '/placeholder-room.svg';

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
              className="inline-flex items-center gap-2 h-8 px-3.5 text-sm font-medium text-foreground bg-muted hover:bg-muted/80 rounded-md transition-colors cursor-pointer shrink-0 active:scale-[0.98]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{t('rentalDetail.back')}</span>
            </button>

            <nav className="hidden md:flex items-center gap-2 text-sm text-muted-foreground truncate">
              <Link to="/home" className="hover:text-primary transition-colors shrink-0">
                {t('nav.home')}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <Link to="/rooms" className="hover:text-primary transition-colors shrink-0">
                {t('nav.rooms')}
              </Link>
              <ChevronRight className="w-3.5 h-3.5 shrink-0" />
              <span className="text-foreground truncate max-w-[220px] lg:max-w-[360px]">
                <T>{rental.title}</T>
              </span>
            </nav>
          </div>

          <button
            onClick={handleShare}
            className={`inline-flex items-center gap-2 h-8 px-3.5 rounded-md text-sm font-medium transition-colors cursor-pointer border shrink-0 active:scale-[0.98] ${
              copied
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-card text-foreground border-border hover:bg-muted'
            }`}
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-700" />
                <span className="hidden sm:inline">{t('pub.common.copied')}</span>
              </>
            ) : (
              <>
                <Share2 className="w-4 h-4 text-muted-foreground" />
                <span className="hidden sm:inline">{t('pub.common.share')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6.5 space-y-6.5">
        {/* Gallery */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-1 lg:grid-cols-[1.618fr_1fr] gap-2.5 h-[340px] sm:h-[420px] lg:h-[460px]">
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
                <span className={`px-3 py-1 rounded-md text-xs font-semibold ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>

              <div className="absolute bottom-4 left-4 right-4 z-10 flex items-center justify-between">
                <span className="text-xs text-white font-medium bg-black/60 px-2.5 py-1 rounded-md tabular-nums">
                  {t('pub.roomDetail.photoCounter', { current: selectedImage + 1, total: rentalImages.length })}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowFullGallery(true);
                  }}
                  className="h-8 px-3.5 rounded-md bg-white hover:bg-muted text-foreground text-sm font-medium transition-colors flex items-center gap-1.5 active:scale-[0.98]"
                >
                  <Eye className="w-4 h-4" /> {t('pub.rentalDetail.viewAllPhotos')}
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
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center text-white font-medium text-sm">
                        {t('pub.rentalDetail.morePhotos', { count: rentalImages.length - 4 })}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {rentalImages.length > 1 && (
            <div className="flex lg:hidden items-center gap-2.5 overflow-x-auto pb-1 scrollbar-hide">
              {rentalImages.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(idx)}
                  className={`shrink-0 w-20 aspect-[4/3] rounded-md overflow-hidden border-2 transition-colors cursor-pointer ${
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
          <div className="space-y-6.5 min-w-0">
            <section className="bg-card rounded-lg border border-border p-6.5">
              <h1 className="text-xl lg:text-2xl font-semibold text-foreground tracking-tight leading-[1.236] mb-2">
                <T>{rental.title}</T>
              </h1>

              <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1.5 mb-4">
                <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                <span><T>{rental.address}</T></span>
              </p>

              <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-3.5 rounded-md bg-muted/40">
                <div className="space-y-0.5">
                  <dt className="text-xs text-muted-foreground">{t('pub.rentalDetail.buildingScale')}</dt>
                  <dd className="text-base font-semibold text-foreground tabular-nums flex items-baseline gap-1">
                    {rental.totalRooms} <span className="text-xs font-normal text-muted-foreground">{t('pub.rentalDetail.roomsUnit')}</span>
                  </dd>
                </div>
                <div className="space-y-0.5">
                  <dt className="text-xs text-muted-foreground">{t('pub.rentalDetail.availableNow')}</dt>
                  <dd className="text-base font-semibold text-foreground tabular-nums flex items-baseline gap-1">
                    {rental.availableRoom} <span className="text-xs font-normal text-muted-foreground">{t('pub.rentalDetail.roomsUnit')}</span>
                  </dd>
                </div>
                <div className="space-y-0.5">
                  <dt className="text-xs text-muted-foreground">{t('pub.rentalDetail.buildingStatus')}</dt>
                  <dd className="text-sm font-semibold text-foreground">
                    {statusInfo.label}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="bg-card rounded-lg border border-border p-6.5">
              <h2 className="text-lg font-semibold text-foreground tracking-tight leading-[1.236] mb-3">
                {t('pub.rentalDetail.projectDescription')}
              </h2>
              <div className="text-sm text-foreground leading-[1.618] whitespace-pre-line max-w-[65ch]">
                <T>{rental.description}</T>
              </div>
            </section>

            {(rental.amenities?.length ?? 0) > 0 && (
              <section className="bg-card rounded-lg border border-border p-6.5">
                <h2 className="text-lg font-semibold text-foreground tracking-tight leading-[1.236] mb-3">
                  {t('pub.rentalDetail.buildingAmenities')}
                </h2>
                <ul className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2.5">
                  {rental.amenities.map((amenity, index) => {
                    const Icon = amenityIcons[amenity] || Check;
                    return (
                      <li key={`${amenity}-${index}`} className="flex items-center gap-2 text-sm text-foreground font-normal">
                        <Icon className="w-4 h-4 text-primary shrink-0" />
                        <span><T>{amenity}</T></span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <section className="bg-card rounded-lg border border-border p-6.5">
              <h2 className="text-lg font-semibold text-foreground tracking-tight leading-[1.236] mb-3">
                {t('pub.rentalDetail.projectRooms')}
              </h2>
              <div className="space-y-3">
                {rental.rooms.map((room) => {
                  const roomImages = room.images?.length ? room.images : [];
                  const thumbSrc = roomImages[0] || defaultPlaceholder;
                  return (
                    <div
                      key={room.id}
                      className="flex flex-col sm:flex-row gap-4 p-3 sm:p-3.5 rounded-lg border border-border hover:border-primary/40 transition-colors"
                    >
                      <div className="shrink-0 w-full sm:w-40 aspect-[4/3] rounded-md overflow-hidden bg-muted">
                        <ImageWithFallback
                          src={thumbSrc}
                          alt={room.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h3 className="text-sm font-semibold text-foreground mb-0.5"><T>{room.title}</T></h3>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2">
                          <span className="tabular-nums font-medium text-foreground">{room.area} m²</span>
                          <span>·</span>
                          <span className={room.status === 'available' ? 'text-emerald-700 font-semibold' : 'text-muted-foreground'}>
                            {room.status === 'available' ? t('rentalDetail.roomAvailable') : t('rentalDetail.roomRented')}
                          </span>
                        </div>
                        {(room.amenities?.length ?? 0) > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {(room.amenities ?? []).slice(0, 4).map((a, i) => (
                              <span key={i} className="text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-medium">
                                <T>{a}</T>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex sm:flex-col justify-between items-end gap-2.5 shrink-0">
                        <p className="text-base sm:text-lg font-bold text-price tabular-nums text-left sm:text-right">
                          {Number(room.price).toLocaleString('vi-VN')} ₫
                          <span className="block text-xs font-normal text-muted-foreground">{t('pub.rentalDetail.perMonthShort')}</span>
                        </p>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRoomFavorite(room)}
                            className="w-8 h-8 rounded-md border border-border hover:bg-muted flex items-center justify-center transition-colors cursor-pointer active:scale-[0.98]"
                            title={isFavorite(room.id) ? t('listing.unfavorite') : t('listing.favorite')}
                          >
                            <Heart
                              className={`w-4 h-4 ${isFavorite(room.id) ? 'fill-rose-600 text-rose-600' : 'text-muted-foreground'}`}
                            />
                          </button>
                          <button
                            type="button"
                            onClick={() => onViewRoom(room.id)}
                            disabled={room.status !== 'available'}
                            className={`h-8 px-3.5 rounded-md text-xs sm:text-sm font-medium transition-colors cursor-pointer active:scale-[0.98] ${
                              room.status === 'available'
                                ? 'bg-primary hover:bg-primary-hover text-white'
                                : 'bg-muted text-muted-foreground cursor-not-allowed'
                            }`}
                          >
                            {room.status === 'available' ? t('rentalDetail.viewRoom') : t('pub.rentalDetail.soldOut')}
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
          <aside className="space-y-6.5 lg:sticky lg:top-20">
            <section className="bg-card rounded-lg border border-border p-6.5">
              <p className="text-xs font-medium text-muted-foreground mb-1">{t('pub.rentalDetail.availableRoomsStatus')}</p>
              <div className="flex items-baseline gap-1.5 mb-4">
                <span className="text-2xl font-bold text-foreground tabular-nums tracking-tight">
                  {rental.availableRoom}
                </span>
                <span className="text-xs font-medium text-muted-foreground">{t('pub.rentalDetail.ofTotalAvailable', { total: rental.totalRooms })}</span>
              </div>

              <button
                type="button"
                onClick={handleContactRental}
                className="w-full h-9.5 px-4 rounded-md bg-primary hover:bg-primary-hover text-white font-medium text-sm transition-colors active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{user ? t('rentalDetail.contactRent') : t('roomDetail.loginToChat')}</span>
              </button>
            </section>

            <section className="bg-card rounded-lg border border-border p-6.5">
              <h2 className="text-base font-semibold text-foreground tracking-tight mb-3">{t('rentalDetail.landlord')}</h2>

              <div className="flex items-center gap-3 mb-3.5">
                <Link to={`/landlord/${rental.landlord.id}`} className="shrink-0 hover:opacity-85 transition-opacity">
                  <ImageWithFallback
                    src={rental.landlord.avatar || '/avatar-facebook-mac-dinh.jpg'}
                    alt={rental.landlord.name}
                    className="w-10 h-10 rounded-full object-cover border border-border"
                  />
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/landlord/${rental.landlord.id}`} className="text-sm font-semibold text-foreground hover:text-primary transition-colors truncate block">
                    {rental.landlord.name || t('pub.rentalDetail.verifiedOwnerFallback')}
                  </Link>
                  <span className="text-xs text-muted-foreground">{t('pub.rentalDetail.managingLandlord')}</span>
                </div>
              </div>

              <div className="space-y-1.5 text-xs sm:text-sm">
                {rental.landlord.phone && (
                  <a href={`tel:${rental.landlord.phone}`} className="h-8 px-2.5 rounded-md bg-muted/60 hover:bg-muted text-foreground font-medium transition-colors flex items-center gap-2">
                    <Phone className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="tabular-nums">{rental.landlord.phone}</span>
                  </a>
                )}
                {rental.landlord.email && (
                  <a href={`mailto:${rental.landlord.email}`} className="h-8 px-2.5 rounded-md bg-muted/60 hover:bg-muted text-foreground font-medium transition-colors flex items-center gap-2 min-w-0">
                    <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">{rental.landlord.email}</span>
                  </a>
                )}
              </div>
            </section>

            <section className="bg-card rounded-lg border border-border p-6.5 space-y-2.5">
              <h2 className="text-base font-semibold text-foreground tracking-tight flex items-center gap-2">
                <MapPin className="w-4 h-4 text-primary" />
                {t('pub.rentalDetail.projectAddress')}
              </h2>
              <p className="text-xs sm:text-sm text-foreground leading-relaxed"><T>{rental.address}</T></p>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  className="flex-1 h-8 px-3 rounded-md border border-border bg-card text-xs sm:text-sm font-medium text-foreground hover:bg-muted transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5 text-muted-foreground" />
                  {copiedAddress ? t('pub.roomDetail.copiedAddress') : t('pub.roomDetail.copyAddress')}
                </button>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rental.address)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-8 px-3 rounded-md border border-border bg-card text-primary text-xs sm:text-sm font-medium hover:bg-primary-soft transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  {t('pub.rentalDetail.mapBtn')}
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
            <span className="text-sm font-semibold tabular-nums">{t('pub.roomDetail.photoCounter', { current: selectedImage + 1, total: rentalImages.length })}</span>
            <button
              onClick={() => setShowFullGallery(false)}
              className="h-8 px-3.5 bg-white/20 hover:bg-white/30 text-white rounded-md text-sm font-medium transition-colors cursor-pointer active:scale-[0.98]"
            >
              {t('pub.common.close')}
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

          <div className="flex items-center justify-center gap-2.5 overflow-x-auto py-2 z-10 scrollbar-hide">
            {rentalImages.map((img, idx) => (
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

    </div>
  );
}
