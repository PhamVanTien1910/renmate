import { useState, useEffect } from 'react';
import { useAuth } from '@/app/context/useAuth';
import { createTenantReviewRequest, authFetch } from '@/lib/api';
import { CreateTenantReviewModal, type CreateTenantReviewData } from './CreateTenantReviewModal';
import { TenantReviewsManagement } from './TenantReviewsManagement';
import { Calendar, MapPin, User, Loader2, AlertCircle } from 'lucide-react';

interface CompletedRental {
  id: string;
  rental_period_id: string;
  tenant: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  room: {
    id: string;
    room_name: string;
  };
  startDate: string;
  endDate: string;
  hasReview: boolean;
  reviewStatus?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN';
}

interface TenantReviewDashboardProps {
  onRefresh?: () => void;
}

export function TenantReviewDashboard({ onRefresh }: TenantReviewDashboardProps) {
  const { user } = useAuth();
  const [completedRentals, setCompletedRentals] = useState<CompletedRental[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRental, setSelectedRental] = useState<CompletedRental | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');

  useEffect(() => {
    loadCompletedRentals();
  }, []);

  const loadCompletedRentals = async () => {
    if (!user?.id) return;

    setIsLoading(true);
    setError(null);

    try {
      // Fetch completed rentals from API using authFetch for proper token handling
      const response = await authFetch('/tenant-reviews/completed-rentals');

      if (!response.ok) {
        throw new Error('Failed to load completed rentals');
      }

      const data = await response.json();
      setCompletedRentals(data.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Lỗi khi tải danh sách rental đã hoàn thành'
      );
      console.error('Error loading completed rentals:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateReview = (rental: CompletedRental) => {
    setSelectedRental(rental);
    setIsModalOpen(true);
  };

  const handleReviewSubmit = async (data: CreateTenantReviewData) => {
    if (!selectedRental) return;

    setIsSubmittingReview(true);
    setError(null);

    try {
      const response = await createTenantReviewRequest({
        rentalPeriodId: selectedRental.rental_period_id,
        ...data,
      });

      if (response.success) {
        // Close modal
        setIsModalOpen(false);
        setSelectedRental(null);

        // Reload data to refresh the list
        await loadCompletedRentals();

        if (onRefresh) {
          onRefresh();
        }
      } else {
        setError('Gửi đánh giá thất bại. Vui lòng thử lại.');
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Lỗi khi gửi đánh giá'
      );
      console.error('Error submitting review:', err);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const pendingReviews = completedRentals.filter((r) => !r.hasReview);
  const reviewHistory = completedRentals.filter((r) => r.hasReview);
  const reviewHistoryForDisplay = reviewHistory.map((r) => ({
    id: r.id,
    rating: 0,
    paymentPunctualityRating: null,
    propertyCareRating: null,
    communicationRating: null,
    comment: '',
    reviewer: {
      id: user?.id || '',
      fullName: user?.fullName || 'Chủ trọ',
      avatarUrl: user?.avatarUrl || null,
    },
    reviewee: {
      id: r.tenant.id,
      fullName: r.tenant.fullName,
      avatarUrl: r.tenant.avatarUrl,
    },
    status: (r.reviewStatus || 'PENDING') as 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN',
    createdAt: r.endDate || r.startDate,
    landlordReply: null,
    repliedAt: null,
    moderatorNote: null,
  }));

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  const tabClass = (active: boolean) =>
    `-mb-px border-b-2 px-1 pb-2.5 text-sm transition-colors ${active
      ? 'border-primary font-medium text-foreground'
      : 'border-transparent text-muted-foreground hover:text-foreground'
    }`;

  return (
    <div className="space-y-6.5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Đánh giá người thuê</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Quản lý đánh giá của bạn về người thuê trọ sau khi hoàn thành hợp đồng
        </p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-6.5 border-b border-border">
        <button onClick={() => setActiveTab('pending')} className={tabClass(activeTab === 'pending')}>
          Chờ đánh giá <span className="tabular-nums text-muted-foreground">{pendingReviews.length}</span>
        </button>
        <button onClick={() => setActiveTab('history')} className={tabClass(activeTab === 'history')}>
          Lịch sử <span className="tabular-nums text-muted-foreground">{reviewHistory.length}</span>
        </button>
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-10.5">
          <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
        </div>
      ) : activeTab === 'pending' ? (
        pendingReviews.length > 0 ? (
          <div className="divide-y divide-border rounded-lg border border-border bg-card">
            {pendingReviews.map((rental) => (
              <div key={rental.id} className="flex items-center justify-between gap-4 p-4">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  {/* Tenant Avatar */}
                  <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
                    {rental.tenant.avatarUrl ? (
                      <img
                        src={rental.tenant.avatarUrl}
                        alt={rental.tenant.fullName}
                        crossOrigin="anonymous"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center">
                        <User className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                  </div>

                  {/* Rental Details */}
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-medium text-foreground">{rental.tenant.fullName}</h3>
                    <p className="flex flex-wrap items-center gap-x-2.5 text-xs text-muted-foreground">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" />
                        {rental.room.room_name}
                      </span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(rental.startDate)} - {formatDate(rental.endDate)}
                      </span>
                    </p>
                  </div>
                </div>

                {/* Action */}
                <button
                  onClick={() => handleCreateReview(rental)}
                  className="inline-flex h-8 items-center whitespace-nowrap rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                >
                  Viết đánh giá
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-border bg-card p-6.5 text-center text-sm text-muted-foreground">
            Không có người thuê nào chờ đánh giá.
          </div>
        )
      ) : (
        <TenantReviewsManagement reviews={reviewHistoryForDisplay} />
      )}
      </div>

      {/* Review Modal */}
      {selectedRental && (
        <CreateTenantReviewModal
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedRental(null);
          }}
          onSubmit={handleReviewSubmit}
          tenantName={selectedRental.tenant.fullName}
          isLoading={isSubmittingReview}
        />
      )}
    </div>
  );
}
