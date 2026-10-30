using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IUserInterestRepository : IBaseRepository<UserInterest>
    {
        Task<List<string>> GetInterestNamesAsync(Guid userId);
    }
}
