using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Infrastructure.Migrations.Data;

namespace RentMate.Infrastructure.Repositories
{
    public class ReportRepository : BaseRepository<Report>, IReportRepository
    {
        public ReportRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
