using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class RoommateRatingRepository : BaseRepository<RoommateRating>, IRoommateRatingRepository
    {
        public RoommateRatingRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
