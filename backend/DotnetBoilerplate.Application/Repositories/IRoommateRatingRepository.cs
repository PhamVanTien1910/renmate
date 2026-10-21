using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRoommateRatingRepository : IBaseRepository<RoommateRating>
    {
        Task<bool> ExistsAsync(Guid reviewerId, Guid targetId, Guid rentalPeriodId);
    }
}
