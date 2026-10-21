using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserPreferenceAmenityRepository : IBaseRepository<UserPreferenceAmenity>
    {
        Task<List<UserPreferenceAmenity>> GetByPreferenceIdWithAmenityAsync(Guid preferenceId);
    }
}
