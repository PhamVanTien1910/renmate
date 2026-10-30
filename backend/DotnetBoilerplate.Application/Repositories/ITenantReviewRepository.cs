using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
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
