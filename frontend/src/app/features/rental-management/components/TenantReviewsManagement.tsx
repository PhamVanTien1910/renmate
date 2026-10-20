import { useState } from 'react';
import {
  Star,
  MessageCircle,
  Send,
  Loader2,
  Search,
} from 'lucide-react';
import { ImageWithFallback } from '@/app/components/ImageWithFallback';


interface TenantReview {
  id: string;
  rating: number;
  paymentPunctualityRating: number | null;
  propertyCareRating: number | null;
  communicationRating: number | null;
  comment: string;
  reviewer: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  reviewee: {
    id: string;
    fullName: string;
    avatarUrl: string | null;
  };
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'HIDDEN';
  createdAt: string;
  landlordReply?: string | null;
  repliedAt?: string | null;
  moderatorNote?: string | null;
}

interface TenantReviewCardProps {
  review: TenantReview;
  onReplyClick: (review: TenantReview) => void;
}

const AVATAR_PLACEHOLDER = '/avatar-facebook-mac-dinh.jpg';

function formatDate(iso: string) {
  try {
    const d = new Date(iso);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Hôm nay';
    if (diffDays === 1) return 'Hôm qua';
    if (diffDays < 7) return `${diffDays} ngày trước`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} tuần trước`;
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return '';
  }
}

function StarRating({ rating, size = 16 }: { rating: number | null; size?: number }) {
  if (!rating) return null;
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={size}
          className={i < rating ? 'fill-amber-400 text-amber-400' : 'text-input'}
        />
      ))}
      <span className="ml-1 text-sm font-medium tabular-nums text-foreground">{rating.toFixed(1)}</span>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const styles = {
    PENDING: 'bg-amber-50 text-amber-800',
    APPROVED: 'bg-emerald-50 text-emerald-800',
    REJECTED: 'bg-red-50 text-red-800',
    HIDDEN: 'bg-muted text-muted-foreground',
  };

  const labels = {
    PENDING: 'Chờ duyệt',
    APPROVED: 'Đã duyệt',
    REJECTED: 'Từ chối',
    HIDDEN: 'Ẩn',
  };

  return (
    <span
      className={`w-fit whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${
        styles[status as keyof typeof styles]
      }`}
    >
      {labels[status as keyof typeof labels]}
    </span>
  );
}

function TenantReviewCard({ review, onReplyClick }: TenantReviewCardProps) {
  return (
    <div className="rounded-lg border border-border bg-card p-4">
      {/* Header */}
      <div className="mb-2.5 flex items-start justify-between gap-2.5">
        <div className="flex flex-1 items-center gap-2.5">
          <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full bg-muted">
            <ImageWithFallback
              src={review.reviewee.avatarUrl || AVATAR_PLACEHOLDER}
              alt={review.reviewee.fullName}
              className="h-full w-full object-cover"
            />
          </div>
          <div>
            <h4 className="text-sm font-medium text-foreground">{review.reviewee.fullName}</h4>
            <p className="text-xs text-muted-foreground">{formatDate(review.createdAt)}</p>
          </div>
        </div>
        <StatusBadge status={review.status} />
      </div>

      {/* Rating */}
      <div className="mb-2.5">
        <StarRating rating={review.rating} size={14} />
      </div>

      {/* Criteria Ratings */}
      {(review.paymentPunctualityRating ||
        review.propertyCareRating ||
        review.communicationRating) && (
        <div className="mb-2.5 grid grid-cols-3 gap-2.5">
          {review.paymentPunctualityRating && (
            <div>
              <div className="text-xs text-muted-foreground">Thanh toán</div>
              <StarRating rating={review.paymentPunctualityRating} size={14} />
            </div>
          )}
          {review.propertyCareRating && (
            <div>
              <div className="text-xs text-muted-foreground">Giữ gìn</div>
              <StarRating rating={review.propertyCareRating} size={14} />
            </div>
          )}
          {review.communicationRating && (
            <div>
              <div className="text-xs text-muted-foreground">Giao tiếp</div>
              <StarRating rating={review.communicationRating} size={14} />
            </div>
          )}
        </div>
      )}

      {/* Comment */}
      {review.comment && (
        <p className="mb-2.5 text-sm text-foreground">{review.comment}</p>
      )}

      {/* Landlord Reply */}
      {review.landlordReply && (
        <div className="mb-2.5 rounded-md bg-muted p-2.5">
          <h5 className="text-xs font-medium text-muted-foreground">Phản hồi của bạn</h5>
          <p className="mt-0.5 text-sm text-foreground">{review.landlordReply}</p>
          <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(review.repliedAt || '')}</p>
        </div>
      )}

      {/* Moderator Note (if rejected/hidden) */}
      {review.status !== 'APPROVED' && review.moderatorNote && (
        <div className="mb-2.5 rounded-md bg-red-50 p-2.5 text-red-800">
          <h5 className="text-xs font-medium">Ghi chú từ quản trị</h5>
          <p className="mt-0.5 text-sm">{review.moderatorNote}</p>
        </div>
      )}

      {/* Actions */}
      {review.status === 'APPROVED' && !review.landlordReply && (
        <button
          onClick={() => onReplyClick(review)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:text-primary-hover"
        >
          <MessageCircle size={16} />
          Phản hồi
        </button>
      )}
    </div>
  );
}

interface TenantReviewsManagementProps {
  rentalPeriodId?: string;
  reviews?: TenantReview[];
  isLoading?: boolean;
  onReplySubmit?: (reviewId: string, content: string) => Promise<void>;
}

export function TenantReviewsManagement({
  reviews = [],
  isLoading = false,
  onReplySubmit,
}: TenantReviewsManagementProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyContent, setReplyContent] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const filteredReviews = reviews.filter((review) => {
    const matchesSearch =
      review.reviewee.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      review.comment.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !filterStatus || review.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const handleReplySubmit = async (review: TenantReview) => {
    if (!replyContent.trim() || !onReplySubmit) return;

    setIsSubmittingReply(true);
    try {
      await onReplySubmit(review.id, replyContent);
      setReplyingTo(null);
      setReplyContent('');
    } catch (error) {
      console.error('Failed to submit reply:', error);
    } finally {
      setIsSubmittingReply(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-10.5">
        <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="min-w-64 flex-1">
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="text"
              placeholder="Tìm kiếm theo tên tenant hoặc nội dung..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="h-8 w-full rounded-md border border-input bg-card pl-8 pr-3 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10"
            />
          </div>
        </div>

        <select
          value={filterStatus || ''}
          onChange={(e) => setFilterStatus(e.target.value || null)}
          className="h-8 rounded-md border border-input bg-card px-2.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="PENDING">Chờ duyệt</option>
          <option value="APPROVED">Đã duyệt</option>
          <option value="REJECTED">Từ chối</option>
          <option value="HIDDEN">Ẩn</option>
        </select>
      </div>

      {/* Review List */}
      {filteredReviews.length > 0 ? (
        <div className="space-y-2.5">
          {filteredReviews.map((review) => (
            <div key={review.id}>
              {replyingTo === review.id ? (
                <div className="rounded-lg border border-border bg-card p-4">
                  {/* Reply Form */}
                  <h4 className="mb-2.5 text-sm font-medium">
                    Phản hồi cho {review.reviewee.fullName}
                  </h4>
                  <textarea
                    rows={4}
                    value={replyContent}
                    onChange={(e) => setReplyContent(e.target.value)}
                    placeholder="Nhập phản hồi của bạn..."
                    className="w-full resize-none rounded-md border border-input bg-card px-2.5 py-1.5 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/10"
                  />
                  <div className="mt-2.5 flex justify-end gap-2">
                    <button
                      onClick={() => {
                        setReplyingTo(null);
                        setReplyContent('');
                      }}
                      disabled={isSubmittingReply}
                      className="inline-flex h-8 items-center rounded-md border border-input bg-card px-3 text-sm font-medium transition-colors hover:bg-muted disabled:opacity-60"
                    >
                      Hủy
                    </button>
                    <button
                      onClick={() => handleReplySubmit(review)}
                      disabled={isSubmittingReply || !replyContent.trim()}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isSubmittingReply ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                      Gửi phản hồi
                    </button>
                  </div>
                </div>
              ) : (
                <TenantReviewCard
                  review={review}
                  onReplyClick={() => setReplyingTo(review.id)}
                />
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-dashed border-border bg-card p-6.5 text-center text-sm text-muted-foreground">
          Chưa có đánh giá tenant nào.
        </div>
      )}
    </div>
  );
}
