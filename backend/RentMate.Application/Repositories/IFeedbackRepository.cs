using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IFeedbackRepository : IBaseRepository<Feedback>
    {
        // Newest matching feedback with its author loaded.
        Task<Feedback?> GetFirstWithUserAsync(Specification<Feedback>? spec = null);
        // Newest first, with authors loaded.
        Task<PaginatedResult<Feedback>> GetPagedWithUserAsync(Specification<Feedback> spec, int page, int limit);
    }
}
