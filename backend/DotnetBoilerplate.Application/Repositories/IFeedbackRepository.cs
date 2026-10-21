using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IFeedbackRepository : IBaseRepository<Feedback>
    {
        Task<Feedback?> GetByUserAndRoomAsync(Guid userId, Guid roomId);
        Task<List<Feedback>> GetByUserForBookingsAsync(Guid userId, List<Guid> rentalPeriodIds, List<Guid> roomIds);
        /// <summary>Feedback for the rental period, preferring the given user's own.</summary>
        Task<Feedback?> GetByRentalPeriodWithUserAsync(Guid rentalPeriodId, Guid preferredUserId);
        /// <summary>Feedback for the room, preferring the given user's own.</summary>
        Task<Feedback?> GetByRoomWithUserAsync(Guid roomId, Guid preferredUserId);
        /// <summary>Latest feedback, preferring the given user's own.</summary>
        Task<Feedback?> GetLatestWithUserAsync(Guid preferredUserId);
        Task<PaginatedResult<Feedback>> GetVisibleForRoomAsync(Guid roomId, Guid viewerId, int page, int limit);
    }
}
