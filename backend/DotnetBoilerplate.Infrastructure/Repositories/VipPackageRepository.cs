using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class VipPackageRepository : BaseRepository<VipPackage>, IVipPackageRepository
    {
        public VipPackageRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
