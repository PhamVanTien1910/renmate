import { authFetch } from '@/lib/api';
import i18n from '@/i18n';
import type {
    HandleReportInput,
    ModerateRentalInput,
    ModerateReviewInput,
    ModerateRoomPostInput,
    ModerationDecision,
    ModerationHistoryRecord,
    RentalModerationItem,
    RentalDocument,
    RoomPostModerationItem,
    ViolationReport,
} from './types';

type ReportStatusEnum = 'PENDING' | 'APPROVED' | 'REJECTED' | 'DISMISSED';

async function ensureOk(res: Response, fallbackMessage: string) {
    if (res.ok) return;
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData?.message || fallbackMessage);
}

function deriveRentalModerationStatus(rentalStatus: string): ModerationDecision {
    if (rentalStatus === 'PENDING' || rentalStatus === 'HIDDEN') return 'pending_review';
    if (rentalStatus === 'VIOLATE') return 'rejected';
    return 'approved';
}

export async function listRentalModerationItems() {
    try {
        const res = await authFetch('/moderator/rentals/moderation');
        const response = await res.json();
        if (!res.ok) throw new Error(response?.message || i18n.t('mod.errors.fetchRentalsFailed'));

        interface RentalApiItem {
            id: string;
            owner?: { fullName?: string; id?: string; email?: string; phone?: string };
            title?: string;
            description?: string;
            location?: { city?: string; district?: string; address?: string };
            createdAt?: string;
            status?: string;
            images?: string[];
            documents?: unknown[];
            roomsCount?: number;
        }
        const result: RentalModerationItem[] = (response.data as RentalApiItem[]).map((rental) => ({
            rental_id: rental.id,
            user_id: rental.owner?.fullName ?? rental.owner?.id ?? '--',
            title: rental.title ?? '',
            description: rental.description ?? undefined,
            city: rental.location?.city ?? '',
            district: rental.location?.district ?? '',
            address: rental.location?.address ?? '',
            property_type: 'house',
            created_at: (rental.createdAt ? String(rental.createdAt) : new Date().toISOString()),
            listing_status: rental.status ?? 'PENDING',
            moderation_status: deriveRentalModerationStatus(rental.status ?? 'PENDING'),
            images: rental.images,
            documents: (rental.documents ?? []) as RentalDocument[],
            owner_email: rental.owner?.email,
            owner_phone: rental.owner?.phone,
            rooms_count: rental.roomsCount,
        }));

        return result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
    } catch (err) {
        console.error('Failed to fetch rentals for moderation:', err);
        return [];
    }
}

export async function moderateRental(input: ModerateRentalInput) {
    const res = await authFetch(`/moderator/rentals/${input.rental_id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ decision: input.decision, note: input.note?.trim() || undefined }),
    });
    await ensureOk(res, i18n.t('mod.errors.updateRentalFailed'));
}

export async function listRoomPostModerationItems() {
    interface RoomApiItem {
        room_post_id: string;
        rental_id: string;
        title: string;
        price: number;
        area: number;
        max_occupants: number;
        status: string;
        created_at: string;
        moderation_status?: string;
        images?: string[];
        amenities?: Array<{ id: string; name: string }>;
        description?: string;
    }
    interface RentalApiItem {
        id: string;
        title: string;
        owner?: { fullName?: string; email?: string; phone?: string };
    }

    const fetchRooms = async (): Promise<RoomApiItem[]> => {
        const res = await authFetch('/moderator/rooms');
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message || i18n.t('mod.errors.fetchRoomPostsFailed'));
        return json.data || [];
    };
    const fetchRentals = async (): Promise<{ data: RentalApiItem[] }> => {
        const res = await authFetch('/moderator/rentals/moderation');
        const json = await res.json();
        return { data: json.data || [] };
    };

    const [posts, rentalsResponse] = await Promise.all([
        fetchRooms(),
        fetchRentals().catch(() => ({ data: [] as RentalApiItem[] })),
    ]);

    interface RentalInfo {
        title: string;
        owner_name?: string;
        owner_email?: string;
        owner_phone?: string;
    }
    const rentalMap = new Map<string, RentalInfo>();
    for (const r of rentalsResponse.data) {
        rentalMap.set(r.id, {
            title: r.title,
            owner_name: r.owner?.fullName ?? undefined,
            owner_email: r.owner?.email ?? undefined,
            owner_phone: r.owner?.phone ?? undefined,
        });
    }

    const deriveStatus = (roomStatus: string): ModerationDecision => {
        if (roomStatus === 'PENDING') return 'pending_review';
        if (roomStatus === 'MAINTENANCE') return 'rejected';
        return 'approved';
    };

    const result: RoomPostModerationItem[] = posts.map((post) => {
        const rentalInfo = rentalMap.get(post.rental_id);
        return {
            room_post_id: post.room_post_id,
            rental_id: post.rental_id,
            rental_title: rentalInfo?.title ?? post.rental_id,
            title: post.title,
            price: post.price,
            area: post.area,
            max_occupants: post.max_occupants,
            created_at: post.created_at,
            listing_status: post.status,
            moderation_status: (post.moderation_status as ModerationDecision | undefined) ?? deriveStatus(post.status),
            images: post.images,
            amenities: post.amenities,
            description: post.description,
            owner_name: rentalInfo?.owner_name,
            owner_email: rentalInfo?.owner_email,
            owner_phone: rentalInfo?.owner_phone,
        };
    });

    return result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
}

export async function moderateRoomPost(input: ModerateRoomPostInput) {
    const res = await authFetch(`/moderator/rooms/${input.room_post_id}/moderate`, {
        method: 'PUT',
        body: JSON.stringify({ decision: input.decision, note: input.note?.trim() || undefined }),
    });
    await ensureOk(res, i18n.t('mod.errors.moderateRoomPostFailed'));
}

export async function listViolationReports(): Promise<ViolationReport[]> {
    try {
        const res = await authFetch('/moderator/reports?limit=100');
        const response = await res.json();
        if (!res.ok) throw new Error(response?.message || i18n.t('mod.errors.fetchReportsFailed'));
        interface BackendReport {
            id: string;
            reporterId: string;
            targetType: string;
            targetId: string;
            reason: string;
            description: string | null;
            status: ReportStatusEnum;
            reviewedAt: string | null;
            createdAt: string;
            reporter?: { fullName: string; email: string; phone: string | null };
            targetUser?: { fullName: string; email: string; phone: string | null } | null;
        }

        return (response.data || []).map((r: BackendReport) => {
            let status: ViolationReport['status'] = 'open';
            if (r.status === 'APPROVED' || r.status === 'REJECTED') status = 'resolved';
            else if (r.status === 'DISMISSED') status = 'dismissed';

            let target_type: ViolationReport['target_type'] = 'user';
            if (r.targetType === 'ROOM') target_type = 'room_post';
            else if (r.targetType === 'REVIEW') target_type = 'review';
            else if (r.targetType === 'BOOKING') target_type = 'rental';

            let action_taken: ViolationReport['action_taken'] | undefined;
            if (r.status === 'APPROVED') action_taken = 'warning';
            else if (r.status === 'DISMISSED') action_taken = 'dismiss_report';
            else if (r.status === 'REJECTED') action_taken = 'remove_content';

            return {
                report_id: r.id,
                reporter_id: r.reporter?.fullName ?? r.reporterId,
                reporter_email: r.reporter?.email,
                reporter_phone: r.reporter?.phone ?? undefined,
                target_user_id: r.targetUser?.fullName ?? r.targetId,
                target_user_name: r.targetUser?.fullName,
                target_user_email: r.targetUser?.email,
                target_user_phone: r.targetUser?.phone ?? undefined,
                target_type,
                target_id: r.targetId,
                category: r.reason as ViolationReport['category'],
                details: r.description ?? '',
                status,
                action_taken,
                created_at: r.createdAt,
                resolved_at: r.reviewedAt ?? undefined,
            } satisfies ViolationReport;
        }).sort((a: ViolationReport, b: ViolationReport) => {
            if (a.status === b.status) {
                return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
            }
            if (a.status === 'open') return -1;
            if (b.status === 'open') return 1;
            return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
        });
    } catch (err) {
        console.error('Failed to fetch reports:', err);
        return [];
    }
}

export async function handleViolationReport(input: HandleReportInput) {
    // Map frontend action -> report_status_enum (BE)
    // Any corrective action other than dismiss implies the violation was verified
    const backendStatus: Exclude<ReportStatusEnum, 'PENDING'> =
        input.action === 'dismiss_report' ? 'DISMISSED' : 'APPROVED';

    const res = await authFetch(`/moderator/reports/${encodeURIComponent(input.report_id)}`, {
        method: 'PATCH',
        body: JSON.stringify({
            status: backendStatus,
            actionTaken: input.action,
            moderatorNote: input.note?.trim() || undefined,
        }),
    });
    await ensureOk(res, i18n.t('mod.errors.handleReportFailed'));
}

export type FeedbackStatusEnum = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface ModeratorReviewFilters {
    status?: FeedbackStatusEnum;
    roomId?: string;
    tenantId?: string;
    dateFrom?: string;
    dateTo?: string;
    page?: number;
    limit?: number;
}

export interface ModeratorReviewItem {
    id: string;
    review_id: string;
    reviewer_id: string;
    reviewer_name: string | null;
    reviewer_email: string | null;
    reviewer_avatar: string | null;
    target_type: string;
    target_id: string;
    room_name: string | null;
    room_address: string | null;
    room_image_url: string | null;
    rating: number;
    content: string | null;
    status: FeedbackStatusEnum;
    reviewed_by: string | null;
    reviewed_at: string | null;
    moderator_note: string | null;
    created_at: string;
}

export interface ModeratorReviewDetail {
    id: string;
    status: FeedbackStatusEnum;
    rating: number;
    comment: string | null;
    cleanlinessRating: number | null;
    locationRating: number | null;
    valueRating: number | null;
    landlordRating: number | null;
    created_at: string;
    reviewed_by: string | null;
    reviewed_at: string | null;
    moderator_note: string | null;
    moderator_name: string | null;
    tenant: {
        id: string;
        fullName: string;
        email: string;
        avatarUrl: string | null;
    } | null;
    room: {
        id: string;
        roomName: string;
        address: string;
        images: string[];
    } | null;
    contract: {
        startDate: string;
        endDate: string | null;
        actualPrice: number;
        daysRented: number | null;
    } | null;
}

export async function listModeratedReviews(
    filters?: ModeratorReviewFilters
): Promise<{ items: ModeratorReviewItem[]; pagination: { page: number; limit: number; total: number; totalPages: number } }> {
    try {
        const params = new URLSearchParams();
        params.set('limit', String(filters?.limit ?? 100));
        if (filters?.status) params.set('status', filters.status);
        if (filters?.roomId) params.set('roomId', filters.roomId);
        if (filters?.tenantId) params.set('tenantId', filters.tenantId);
        if (filters?.dateFrom) params.set('dateFrom', filters.dateFrom);
        if (filters?.dateTo) params.set('dateTo', filters.dateTo);
        if (filters?.page) params.set('page', String(filters.page));

        const res = await authFetch(`/moderator/reviews?${params.toString()}`);
        const json = await res.json();
        if (!res.ok) throw new Error(json?.message || i18n.t('mod.errors.fetchReviewsFailed'));

        const data = (json.data || []) as Array<Record<string, unknown>>;
        const items: ModeratorReviewItem[] = data.map((r) => ({
            id: r.id as string,
            review_id: r.review_id as string,
            reviewer_id: r.reviewer_id as string,
            reviewer_name: (r.reviewer_name as string) ?? null,
            reviewer_email: (r.reviewer_email as string) ?? null,
            reviewer_avatar: (r.reviewer_avatar as string) ?? null,
            target_type: (r.target_type as string) ?? 'ROOM',
            target_id: r.target_id as string,
            room_name: (r.room_name as string) ?? null,
            room_address: (r.room_address as string) ?? null,
            room_image_url: (r.room_image_url as string) ?? null,
            rating: (r.rating as number) ?? 0,
            content: (r.content as string) ?? null,
            status: (r.status as FeedbackStatusEnum) ?? 'PENDING',
            reviewed_by: (r.reviewed_by as string) ?? null,
            reviewed_at: (r.reviewed_at as string) ?? null,
            moderator_note: (r.moderator_note as string) ?? null,
            created_at: (r.created_at as string) ?? new Date().toISOString(),
        }));

        return {
            items,
            pagination: json.pagination ?? { page: 1, limit: 100, total: items.length, totalPages: 1 },
        };
    } catch (err) {
        console.error('Failed to fetch reviews:', err);
        return { items: [], pagination: { page: 1, limit: 100, total: 0, totalPages: 0 } };
    }
}

export async function getReviewDetail(
    reviewId: string
): Promise<ModeratorReviewDetail | null> {
    try {
        const res = await authFetch(`/moderator/reviews/${encodeURIComponent(reviewId)}`);
        const json = await res.json();
        if (!res.ok) return null;
        return json.data as ModeratorReviewDetail;
    } catch (err) {
        console.error('Failed to fetch review detail:', err);
        return null;
    }
}

export async function moderateReviewStatus(
    reviewId: string,
    status: 'APPROVED' | 'REJECTED',
    moderatorNote?: string
): Promise<void> {
    const res = await authFetch(`/moderator/reviews/${encodeURIComponent(reviewId)}`, {
        method: 'PATCH',
        body: JSON.stringify({
            status,
            moderatorNote: moderatorNote?.trim() || undefined,
        }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || i18n.t('mod.errors.moderateReviewFailed'));
}

// @deprecated Use moderateReviewStatus for new flow
export async function moderateReview(input: ModerateReviewInput) {
    let status: 'APPROVED' | 'REJECTED';
    if (input.action === 'approve') status = 'APPROVED';
    else status = 'REJECTED';
    await moderateReviewStatus(input.review_id, status, input.note);
}

export async function listModeratorLogs(params?: {
    page?: number;
    limit?: number;
    targetType?: string;
    action?: string;
    moderatorId?: string;
}): Promise<{
    data: ModerationHistoryRecord[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
}> {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.limit) searchParams.set('limit', String(params.limit));
    if (params?.targetType) searchParams.set('targetType', params.targetType);
    if (params?.action) searchParams.set('action', params.action);
    if (params?.moderatorId) searchParams.set('moderatorId', params.moderatorId);

    const res = await authFetch(`/moderator/logs?${searchParams.toString()}`);
    const json = await res.json();
    if (!res.ok) throw new Error(json?.message || i18n.t('mod.errors.fetchLogsFailed'));

    const rawItems = (json.data || []) as Array<{
        id: string;
        moderator_id: string;
        target_type: string;
        target_id: string;
        action: string;
        previous_status?: string;
        new_status?: string;
        note?: string | null;
        created_at: string;
        users?: { id: string; fullName: string } | null;
    }>;

    const targetTypeMap: Record<string, ModerationHistoryRecord['target_type']> = {
        RENTAL: 'rental',
        ROOM: 'room_post',
        REPORT: 'report',
        FEEDBACK: 'review',
        USER: 'user',
    };

    const data: ModerationHistoryRecord[] = rawItems.map((item) => ({
        history_id: item.id,
        target_type: targetTypeMap[item.target_type] ?? (item.target_type?.toLowerCase() as ModerationHistoryRecord['target_type']),
        target_id: item.target_id,
        action: item.action,
        note: item.note ?? undefined,
        moderator_id: item.users?.fullName ?? item.moderator_id,
        created_at: item.created_at,
    }));

    return {
        data,
        pagination: json.pagination ?? { page: 1, limit: 20, total: data.length, totalPages: 1 },
    };
}

export async function listModerationHistory(): Promise<ModerationHistoryRecord[]> {
    try {
        const result = await listModeratorLogs({ page: 1, limit: 50 });
        return result.data;
    } catch (err) {
        console.error('Failed to fetch moderation history:', err);
        return [];
    }
}

export async function getModeratorOverview() {
    try {
        const res = await authFetch('/moderator/overview');
        const json = await res.json();
        if (res.ok && json.data) {
            return json.data;
        }
    } catch (err) {
        console.error('Failed to fetch moderator overview:', err);
    }
    
    // Fallback to zeros if API fails
    return {
        pendingRentalCount: 0,
        pendingRoomPostCount: 0,
        openReportCount: 0,
        flaggedReviewCount: 0,
        resolvedReportCount: 0,
        approvedRentalCount: 0,
        approvedRoomPostCount: 0,
        approvedReviewCount: 0,
        rejectedReviewCount: 0,
    };
}
