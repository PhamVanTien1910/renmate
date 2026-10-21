using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class InterestRepository : BaseRepository<Interest>, IInterestRepository
    {
        public InterestRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
