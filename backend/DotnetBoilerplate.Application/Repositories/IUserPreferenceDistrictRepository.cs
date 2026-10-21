using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserPreferenceDistrictRepository : IBaseRepository<UserPreferenceDistrict>
    {
        Task<List<UserPreferenceDistrict>> GetByPreferenceIdAsync(Guid preferenceId);
    }
}
