using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class LocationRepository : BaseRepository<Location>, ILocationRepository
    {
        public LocationRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public async Task<List<string>> GetDistinctCitiesAsync()
        {
            var cities = await _dbSet
                .AsNoTracking()
                .Select(l => l.City)
                .Where(c => !string.IsNullOrWhiteSpace(c))
                .Distinct()
                .OrderBy(c => c)
                .ToListAsync();

            if (cities.Count == 0)
            {
                cities = new List<string> { "Đà Nẵng", "Hà Nội", "Hồ Chí Minh" };
            }

            return cities;
        }
    }
}
