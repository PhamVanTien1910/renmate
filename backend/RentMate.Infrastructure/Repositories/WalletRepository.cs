using AutoMapper;
using RentMate.Application.Dtos;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Repositories
{
    public class WalletRepository : BaseRepository<Wallet>, IWalletRepository
    {
        public WalletRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<PaginatedResult<Wallet>> GetPagedWithUserAsync(Specification<Wallet>? spec, int page, int limit)
        {
            return _dbSet.AsNoTracking()
                .Include(w => w.User)
                .ApplySpecification(spec)
                .OrderByDescending(w => w.CreatedAt)
                .ToPaginatedResultAsync(page, limit);
        }

        public Task<Wallet?> GetWithUserAsync(Guid walletId)
        {
            return _dbSet.AsNoTracking()
                .Include(w => w.User)
                .FirstOrDefaultAsync(w => w.Id == walletId);
        }

        public async Task<WalletBalanceStats> GetBalanceStatsAsync()
        {
            var stats = await _dbSet.AsNoTracking()
                .GroupBy(_ => 1)
                .Select(g => new WalletBalanceStats
                {
                    TotalWallets = g.Count(),
                    TotalBalance = g.Sum(w => w.Balance),
                    AvgBalance = g.Average(w => w.Balance),
                    MaxBalance = g.Max(w => w.Balance)
                })
                .FirstOrDefaultAsync();
            return stats ?? new WalletBalanceStats();
        }
    }
}
