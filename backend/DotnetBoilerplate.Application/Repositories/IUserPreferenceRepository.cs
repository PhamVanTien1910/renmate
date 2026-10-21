using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserPreferenceRepository : IBaseRepository<UserPreference>
    {
        Task<UserPreference?> GetByUserIdAsync(Guid userId);
    }
}
