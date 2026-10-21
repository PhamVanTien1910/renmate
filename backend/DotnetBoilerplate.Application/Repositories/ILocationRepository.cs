using System.Collections.Generic;
using System.Threading.Tasks;
using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface ILocationRepository : IBaseRepository<Location>
    {
        Task<List<string>> GetDistinctCitiesAsync();
    }
}
