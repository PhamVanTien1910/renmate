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
    public class PreorderRepository : BaseRepository<Preorder>, IPreorderRepository
    {
        public PreorderRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<PaginatedResult<Preorder>> GetPagedWithRoomAsync(Specification<Preorder> spec, int page, int limit)
        {
            return _dbSet
                .AsNoTracking()
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                .ApplySpecification(spec)
                .OrderByDescending(p => p.CreatedAt)
                .ToPaginatedResultAsync(page, limit);
        }

        public async Task<CountAmountDto> GetDepositTotalsAsync(Specification<Preorder>? spec = null)
        {
            var query = _dbSet.AsNoTracking().ApplySpecification(spec);
            return new CountAmountDto
            {
                Count = await query.CountAsync(),
                Amount = await query.SumAsync(p => (decimal?)p.DepositAmount) ?? 0m
            };
        }
    }
}
