using System.Collections.Generic;
using System.Threading.Tasks;
using RentMate.Domain.Entities;

namespace RentMate.Application.Repositories
{
    public interface ILocationRepository : IBaseRepository<Location>
    {
        Task<List<string>> GetDistinctCitiesAsync();
    }
}
