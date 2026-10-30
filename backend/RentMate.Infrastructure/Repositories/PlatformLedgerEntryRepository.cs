using AutoMapper;
using RentMate.Application.Dtos;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Repositories
{
    public class PlatformLedgerEntryRepository : BaseRepository<PlatformLedgerEntry>, IPlatformLedgerEntryRepository
    {
        public PlatformLedgerEntryRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public async Task<CountAmountDto> GetTotalsAsync(Specification<PlatformLedgerEntry>? spec = null)
        {
            var query = _dbSet.AsNoTracking().ApplySpecification(spec);
            return new CountAmountDto
            {
                Count = await query.CountAsync(),
                Amount = await query.SumAsync(e => (decimal?)e.Amount) ?? 0m
            };
        }
    }
}
