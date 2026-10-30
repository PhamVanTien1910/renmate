using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface ITenantReviewRepository : IBaseRepository<TenantReview>
    {
        // Newest first, with reviewer, reviewee and rental period (room) loaded.
        Task<List<TenantReview>> GetWithRelationsAsync(Specification<TenantReview> spec);

        // Newest matching review with reviewer, reviewee and rental period (room) loaded.
        Task<TenantReview?> GetFirstWithRelationsAsync(Specification<TenantReview> spec);

        // Oldest first (moderation queue order), with relations loaded.
        Task<PaginatedResult<TenantReview>> GetPagedWithRelationsAsync(Specification<TenantReview> spec, int page, int limit);
    }
}
