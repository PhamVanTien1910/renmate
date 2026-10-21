using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface ITenantReviewRepository : IBaseRepository<TenantReview>
    {
        /// <summary>Newest first, with reviewer, reviewee and rental period (room) loaded.</summary>
        Task<List<TenantReview>> GetWithRelationsAsync(Specification<TenantReview> spec);

        /// <summary>Newest matching review with reviewer, reviewee and rental period (room) loaded.</summary>
        Task<TenantReview?> GetFirstWithRelationsAsync(Specification<TenantReview> spec);

        /// <summary>Oldest first (moderation queue order), with relations loaded.</summary>
        Task<PaginatedResult<TenantReview>> GetPagedWithRelationsAsync(Specification<TenantReview> spec, int page, int limit);
    }
}
