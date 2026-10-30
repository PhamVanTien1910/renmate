using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class VipPackageRepository : BaseRepository<VipPackage>, IVipPackageRepository
    {
        public VipPackageRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
