using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class LifestyleProfileRepository : BaseRepository<LifestyleProfile>, ILifestyleProfileRepository
    {
        public LifestyleProfileRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
