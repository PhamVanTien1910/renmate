using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IWalletRepository : IBaseRepository<Wallet>
    {
        /// <summary>Newest first, with owner loaded.</summary>
        Task<PaginatedResult<Wallet>> GetPagedWithUserAsync(Specification<Wallet>? spec, int page, int limit);
        Task<Wallet?> GetWithUserAsync(Guid walletId);
        Task<WalletBalanceStats> GetBalanceStatsAsync();
    }
}
