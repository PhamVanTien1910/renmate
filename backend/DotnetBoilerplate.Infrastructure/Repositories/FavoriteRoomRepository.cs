using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class FavoriteRoomRepository : BaseRepository<FavoriteRoom>, IFavoriteRoomRepository
    {
        public FavoriteRoomRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<List<FavoriteRoom>> GetWithRoomAsync(Specification<FavoriteRoom> spec)
        {
            return _dbSet
                .AsNoTracking()
                .Include(f => f.Room)
                    .ThenInclude(r => r.Rental)
                        .ThenInclude(ren => ren.Location)
                .Include(f => f.Room)
                    .ThenInclude(r => r.Images)
                .ApplySpecification(spec)
                .OrderByDescending(f => f.CreatedAt)
                .ToListAsync();
        }
    }
}
