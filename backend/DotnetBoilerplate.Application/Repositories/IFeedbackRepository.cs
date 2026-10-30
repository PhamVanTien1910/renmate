using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IFeedbackRepository : IBaseRepository<Feedback>
    {
        // Newest matching feedback with its author loaded.
        Task<Feedback?> GetFirstWithUserAsync(Specification<Feedback>? spec = null);
        // Newest first, with authors loaded.
        Task<PaginatedResult<Feedback>> GetPagedWithUserAsync(Specification<Feedback> spec, int page, int limit);
    }
}
