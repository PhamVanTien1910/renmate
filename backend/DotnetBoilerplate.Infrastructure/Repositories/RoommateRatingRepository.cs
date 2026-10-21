using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class RoommateRatingRepository : BaseRepository<RoommateRating>, IRoommateRatingRepository
    {
        public RoommateRatingRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
