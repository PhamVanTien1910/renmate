using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRoommateMatchRepository : IBaseRepository<RoommateMatch>
    {
        /// <summary>Newest first, with requester and target loaded.</summary>
        Task<List<RoommateMatch>> GetWithUsersAsync(Specification<RoommateMatch> spec);
    }
}
