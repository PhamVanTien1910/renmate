using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class RoomRentalPeriodRepository : BaseRepository<RoomRentalPeriod>, IRoomRentalPeriodRepository
    {
        public RoomRentalPeriodRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<List<RoomRentalPeriod>> GetWithRoomDetailsAsync(Specification<RoomRentalPeriod> spec)
        {
            return _dbSet
                .AsNoTracking()
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                        .ThenInclude(ren => ren.Location)
                .Include(p => p.Room)
                    .ThenInclude(r => r.Rental)
                        .ThenInclude(ren => ren.Owner)
                .Include(p => p.Room)
                    .ThenInclude(r => r.Images)
                .ApplySpecification(spec)
                .OrderByDescending(p => p.StartDate)
                .ToListAsync();
        }
    }
}
