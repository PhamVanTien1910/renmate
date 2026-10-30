using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Repositories
{
    public class RoomRepository : BaseRepository<Room>, IRoomRepository
    {
        public RoomRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<PaginatedResult<Room>> GetPagedWithDetailsAsync(Specification<Room> spec, Func<IQueryable<Room>, IOrderedQueryable<Room>> orderBy, int page, int limit)
        {
            var query = _dbSet
                .AsNoTracking()
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Location)
                .Include(r => r.Images)
                .Include(r => r.Amenities)
                    .ThenInclude(ra => ra.Amenity)
                .ApplySpecification(spec);

            return orderBy(query).ToPaginatedResultAsync(page, limit);
        }

        public Task<Room?> GetDetailAsync(Guid roomId)
        {
            return _dbSet
                .AsNoTracking()
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Location)
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Owner)
                .Include(r => r.Images)
                .Include(r => r.Feedbacks)
                .Include(r => r.Amenities)
                    .ThenInclude(ra => ra.Amenity)
                .FirstOrDefaultAsync(r => r.Id == roomId);
        }

        public Task<List<Room>> GetWithLocationAndImagesAsync(int take)
        {
            return _dbSet
                .AsNoTracking()
                .Include(r => r.Rental)
                    .ThenInclude(ren => ren.Location)
                .Include(r => r.Images)
                .Take(take)
                .ToListAsync();
        }
        public Task<int> CountByOwnerAsync(Guid ownerId)
        {
            return _dbSet.CountAsync(r => r.Rental.OwnerId == ownerId);
        }
    }
}
