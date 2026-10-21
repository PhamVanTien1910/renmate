using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserVipPurchaseRepository : IBaseRepository<UserVipPurchase>
    {
        /// <summary>Newest first, with package loaded.</summary>
        Task<List<UserVipPurchase>> ListWithPackageAsync(Specification<UserVipPurchase> spec, int take);
    }
}
