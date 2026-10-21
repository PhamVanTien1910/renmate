using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRoommateMatchRepository : IBaseRepository<RoommateMatch>
    {
        Task<List<RoommateMatch>> GetByUserWithUsersAsync(Guid userId);
        Task<RoommateMatch?> GetBetweenAsync(Guid userA, Guid userB);
    }
}
