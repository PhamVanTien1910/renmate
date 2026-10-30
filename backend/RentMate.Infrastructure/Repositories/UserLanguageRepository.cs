using AutoMapper;
using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Specifications.Lifestyles;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;

namespace RentMate.Infrastructure.Repositories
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
