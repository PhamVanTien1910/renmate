using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class RentalRepository : BaseRepository<Rental>, IRentalRepository
    {
        public RentalRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<PaginatedResult<Rental>> GetPagedWithDetailsAsync(Specification<Rental> spec, int page, int limit)
        {
            return _dbSet
                .AsNoTracking()
                .Include(r => r.Location)
                .Include(r => r.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Images)
                .Include(r => r.Owner)
                .ApplySpecification(spec)
                .OrderByDescending(r => r.CreatedAt)
                .ToPaginatedResultAsync(page, limit);
        }

        public Task<Rental?> GetPublicDetailAsync(Guid rentalId)
        {
            return _dbSet
                .AsNoTracking()
                .Include(r => r.Location)
                .Include(r => r.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Images)
                .Include(r => r.Rooms)
                    .ThenInclude(rm => rm.Amenities)
                        .ThenInclude(ra => ra.Amenity)
                .Include(r => r.Owner)
                .FirstOrDefaultAsync(r => r.Id == rentalId);
        }
    }
}
