using AutoMapper;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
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
