using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IUserVipPurchaseRepository : IBaseRepository<UserVipPurchase>
    {
        // Newest first, with package loaded.
        Task<List<UserVipPurchase>> ListWithPackageAsync(Specification<UserVipPurchase> spec, int take);
    }
}
