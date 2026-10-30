using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRoommateMatchRepository : IBaseRepository<RoommateMatch>
    {
        // Newest first, with requester and target loaded.
        Task<List<RoommateMatch>> GetWithUsersAsync(Specification<RoommateMatch> spec);
    }
}
