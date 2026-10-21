using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserLanguageRepository : IBaseRepository<UserLanguage>
    {
        Task<List<string>> GetLanguageCodesAsync(Guid userId);
    }
}
