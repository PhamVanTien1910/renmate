using DotnetBoilerplate.Application.Dtos;
using System;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace DotnetBoilerplate.Application.Services.Tenant
{
    public interface ITenantService
    {
        // 1. Rooms & Rentals
        Task<ApiResponse<List<PublicRoomItemDto>>> GetRoomsAsync(RoomFilterDto filter);
        Task<ApiResponse<RoomDetailDto>> GetRoomByIdAsync(Guid roomId);
        Task<ApiResponse<List<AmenityItemDto>>> GetAmenitiesAsync();
        Task<ApiResponse<List<RoomTypeOptionDto>>> GetRoomTypesAsync();
        Task<ApiResponse<object>> GetSiteConfigAsync();
        Task<ApiResponse<List<PublicRentalDto>>> GetRentalsAsync(RentalFilterDto filter);
        Task<ApiResponse<PublicRentalDto>> GetRentalByIdAsync(Guid rentalId);
        Task<ApiResponse<LandlordBriefDto>> GetLandlordProfileAsync(Guid userId);

        // 2. Favorites & Interactions
        Task<ApiResponse<List<FavoriteItemDto>>> GetMyFavoritesAsync();
        Task<ApiResponse<List<string>>> GetFavoriteIdsAsync();
        Task<ApiResponse<object>> AddFavoriteAsync(Guid roomId);
        Task<ApiResponse<object>> RemoveFavoriteAsync(Guid roomId);
        Task<ApiResponse<object>> RecordInteractionAsync(InteractionDto dto);

        // 3. Lifestyle & Preferences
        Task<ApiResponse<LifestyleProfileDto>> GetLifestyleAsync();
        Task<ApiResponse<LifestyleProfileDto>> UpsertLifestyleAsync(LifestyleProfileDto dto);
        Task<ApiResponse<UserPreferenceDto>> GetPreferenceAsync();
        Task<ApiResponse<UserPreferenceDto>> UpsertPreferenceAsync(UserPreferenceDto dto);

        // 4. Roommate Matching
        Task<ApiResponse<List<RoommateSuggestionDto>>> GetRoommateSuggestionsAsync(int limit);
        Task<ApiResponse<List<RoommateMatchDto>>> GetRoommateMatchesAsync();
        Task<ApiResponse<object>> SendRoommateRequestAsync(Guid targetId);
        Task<ApiResponse<object>> UpdateRoommateMatchStatusAsync(Guid matchId, string status);
        Task<ApiResponse<RoommateSuggestionDto>> GetRoommateProfileAsync(Guid userId);
        Task<ApiResponse<List<RoommateSuggestionDto>>> GetPeopleYouMayKnowAsync();
        Task<ApiResponse<List<ActiveRoomItemDto>>> GetMyActiveRoomsAsync();
        Task<ApiResponse<object>> InviteRoommateAsync(Guid targetUserId, string? roomId);
        Task<ApiResponse<object>> CreateRoommateRatingAsync(RoommateRatingDto dto);
        Task<ApiResponse<object>> CheckRoommateRatingAsync(Guid targetId, Guid rentalPeriodId);

        // 5. Preorders & Bookings
        Task<ApiResponse<PreorderResultDto>> CreatePreorderDepositAsync(CreatePreorderDepositDto dto);
        Task<ApiResponse<object>> VerifyPreorderPaymentAsync(string? orderCode, Guid? preorderId);
        Task<ApiResponse<PreorderResultDto>> ResumePreorderPaymentAsync(Guid preorderId);
        Task<ApiResponse<object>> CancelPreorderAsync(Guid preorderId, string? reason);
        Task<ApiResponse<List<MyPreorderItemDto>>> GetMyPreordersAsync(int page, int limit, string? status, string? paymentStatus);
        Task<ApiResponse<List<MyBookingItemDto>>> GetMyBookingsAsync();
        Task<ApiResponse<object>> GetLandlordPeerAsync(Guid rentalPeriodId);

        // 6. Feedback
        Task<ApiResponse<object>> CreateFeedbackAsync(FeedbackCreateDto dto);
        Task<ApiResponse<FeedbackItemDto>> GetFeedbackByRentalPeriodAsync(Guid rentalPeriodId);
        Task<ApiResponse<List<FeedbackItemDto>>> GetRoomFeedbackAsync(Guid roomId, int page, int limit);

        // 7. Wallet
        Task<ApiResponse<WalletSummaryDto>> GetMyWalletAsync();
        Task<ApiResponse<List<WalletTransactionDto>>> GetWalletTransactionsAsync(int page, int limit, string? type);
        Task<ApiResponse<object>> DepositWalletAsync(WalletDepositDto dto);
        Task<ApiResponse<object>> VerifyWalletDepositAsync(string orderCode);

        // 8. Notifications & Reports
        Task<ApiResponse<List<NotificationItemDto>>> GetNotificationsAsync(int page, int limit);
        Task<ApiResponse<int>> GetUnreadNotificationCountAsync();
        Task<ApiResponse<object>> MarkNotificationReadAsync(Guid id);
        Task<ApiResponse<object>> MarkAllNotificationsReadAsync();
        Task<ApiResponse<object>> CreateReportAsync(CreateReportDto dto);
    }
}
