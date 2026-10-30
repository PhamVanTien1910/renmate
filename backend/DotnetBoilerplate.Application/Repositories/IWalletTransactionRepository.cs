using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IWalletTransactionRepository : IBaseRepository<WalletTransaction>
    {
        // With wallet and wallet owner loaded.
        Task<PaginatedResult<WalletTransaction>> GetPagedWithWalletUserAsync(
            Specification<WalletTransaction>? spec,
            Func<IQueryable<WalletTransaction>, IOrderedQueryable<WalletTransaction>> orderBy,
            int page, int limit);

        // With wallet and wallet owner loaded, newest first, capped at take.
        Task<List<WalletTransaction>> ListWithWalletUserAsync(Specification<WalletTransaction>? spec, int take);

        // Count and amount sum grouped by type and status (Type = TransactionTypeEnum name).
        Task<List<FinanceAggregateRow>> GetAggregatesAsync(Specification<WalletTransaction>? spec = null);
    }
}
