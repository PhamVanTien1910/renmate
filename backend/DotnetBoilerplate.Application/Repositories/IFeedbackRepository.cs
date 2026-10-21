using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IFeedbackRepository : IBaseRepository<Feedback>
    {
        /// <summary>Newest matching feedback with its author loaded.</summary>
        Task<Feedback?> GetFirstWithUserAsync(Specification<Feedback>? spec = null);
        /// <summary>Newest first, with authors loaded.</summary>
        Task<PaginatedResult<Feedback>> GetPagedWithUserAsync(Specification<Feedback> spec, int page, int limit);
    }
}
