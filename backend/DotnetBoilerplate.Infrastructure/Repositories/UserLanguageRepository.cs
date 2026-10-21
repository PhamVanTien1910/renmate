using AutoMapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications.Lifestyles;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace DotnetBoilerplate.Infrastructure.Repositories
{
    public class UserLanguageRepository : BaseRepository<UserLanguage>, IUserLanguageRepository
    {
        public UserLanguageRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<List<string>> GetLanguageCodesAsync(Guid userId)
        {
            return _dbSet
                .AsNoTracking()
                .ApplySpecification(new UserLanguageByUserSpecification(userId))
                .Select(ul => ul.Language.Code)
                .ToListAsync();
        }
    }
}
