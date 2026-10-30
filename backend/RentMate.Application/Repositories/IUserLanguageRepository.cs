using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IUserLanguageRepository : IBaseRepository<UserLanguage>
    {
        Task<List<string>> GetLanguageCodesAsync(Guid userId);
    }
}
