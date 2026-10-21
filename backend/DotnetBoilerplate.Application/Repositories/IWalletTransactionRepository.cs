using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IWalletTransactionRepository : IBaseRepository<WalletTransaction>
    {
        /// <summary>With wallet and wallet owner loaded.</summary>
        Task<PaginatedResult<WalletTransaction>> GetPagedWithWalletUserAsync(
            Specification<WalletTransaction>? spec,
            Func<IQueryable<WalletTransaction>, IOrderedQueryable<WalletTransaction>> orderBy,
            int page, int limit);

        /// <summary>With wallet and wallet owner loaded, newest first, capped at <paramref name="take"/>.</summary>
        Task<List<WalletTransaction>> ListWithWalletUserAsync(Specification<WalletTransaction>? spec, int take);

        /// <summary>Count and amount sum grouped by type and status (Type = TransactionTypeEnum name).</summary>
        Task<List<FinanceAggregateRow>> GetAggregatesAsync(Specification<WalletTransaction>? spec = null);
    }
}
