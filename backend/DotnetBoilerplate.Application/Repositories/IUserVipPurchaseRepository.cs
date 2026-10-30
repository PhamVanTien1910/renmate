using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserVipPurchaseRepository : IBaseRepository<UserVipPurchase>
    {
        // Newest first, with package loaded.
        Task<List<UserVipPurchase>> ListWithPackageAsync(Specification<UserVipPurchase> spec, int take);
    }
}
