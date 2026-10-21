using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class ReportRepository : BaseRepository<Report>, IReportRepository
    {
        public ReportRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }
    }
}
