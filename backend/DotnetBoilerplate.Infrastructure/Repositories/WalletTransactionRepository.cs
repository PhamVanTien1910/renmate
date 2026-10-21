using AutoMapper;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class WalletTransactionRepository : BaseRepository<WalletTransaction>, IWalletTransactionRepository
    {
        public WalletTransactionRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<PaginatedResult<WalletTransaction>> GetPagedWithWalletUserAsync(
            Specification<WalletTransaction>? spec,
            Func<IQueryable<WalletTransaction>, IOrderedQueryable<WalletTransaction>> orderBy,
            int page, int limit)
        {
            return orderBy(WithWalletUser().ApplySpecification(spec))
                .ToPaginatedResultAsync(page, limit);
        }

        public Task<List<WalletTransaction>> ListWithWalletUserAsync(Specification<WalletTransaction>? spec, int take)
        {
            return WithWalletUser()
                .ApplySpecification(spec)
                .OrderByDescending(t => t.CreatedAt)
                .Take(take)
                .ToListAsync();
        }

        public async Task<List<FinanceAggregateRow>> GetAggregatesAsync(Specification<WalletTransaction>? spec = null)
        {
            var rows = await _dbSet.AsNoTracking()
                .ApplySpecification(spec)
                .GroupBy(t => new { t.TransactionType, t.Status })
                .Select(g => new { g.Key.TransactionType, g.Key.Status, Count = g.Count(), Amount = g.Sum(t => t.Amount) })
                .ToListAsync();

            return rows.Select(r => new FinanceAggregateRow
            {
                Type = r.TransactionType.ToString(),
                Status = r.Status.ToString(),
                Count = r.Count,
                Amount = r.Amount
            }).ToList();
        }

        private IQueryable<WalletTransaction> WithWalletUser()
        {
            return _dbSet.AsNoTracking().Include(t => t.Wallet).ThenInclude(w => w.User);
        }
    }
}
