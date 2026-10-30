using RentMate.Application.Dtos;
using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IWalletRepository : IBaseRepository<Wallet>
    {
        // Newest first, with owner loaded.
        Task<PaginatedResult<Wallet>> GetPagedWithUserAsync(Specification<Wallet>? spec, int page, int limit);
        Task<Wallet?> GetWithUserAsync(Guid walletId);
        Task<WalletBalanceStats> GetBalanceStatsAsync();
    }
}
