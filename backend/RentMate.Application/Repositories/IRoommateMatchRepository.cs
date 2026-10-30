using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IRoommateMatchRepository : IBaseRepository<RoommateMatch>
    {
        // Newest first, with requester and target loaded.
        Task<List<RoommateMatch>> GetWithUsersAsync(Specification<RoommateMatch> spec);
    }
}
