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
    public class PaymentOrderRepository : BaseRepository<PaymentOrder>, IPaymentOrderRepository
    {
        public PaymentOrderRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<PaginatedResult<PaymentOrder>> GetPagedWithUserAsync(Specification<PaymentOrder>? spec, int page, int limit)
        {
            return WithUser()
                .ApplySpecification(spec)
                .OrderByDescending(o => o.CreatedAt)
                .ToPaginatedResultAsync(page, limit);
        }

        public Task<List<PaymentOrder>> ListWithUserAsync(Specification<PaymentOrder>? spec, int take)
        {
            return WithUser()
                .ApplySpecification(spec)
                .OrderByDescending(o => o.CreatedAt)
                .Take(take)
                .ToListAsync();
        }

        public async Task<List<FinanceAggregateRow>> GetAggregatesAsync(Specification<PaymentOrder>? spec = null)
        {
            var rows = await _dbSet.AsNoTracking()
                .ApplySpecification(spec)
                .GroupBy(o => new { o.Purpose, o.Status })
                .Select(g => new { g.Key.Purpose, g.Key.Status, Count = g.Count(), Amount = g.Sum(o => o.Amount) })
                .ToListAsync();

            return rows.Select(r => new FinanceAggregateRow
            {
                Type = r.Purpose.ToString(),
                Status = r.Status.ToString(),
                Count = r.Count,
                Amount = r.Amount
            }).ToList();
        }

        private IQueryable<PaymentOrder> WithUser()
        {
            return _dbSet.AsNoTracking().Include(o => o.User);
        }
    }
}
