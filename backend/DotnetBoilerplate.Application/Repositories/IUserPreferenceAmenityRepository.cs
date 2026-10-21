using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface IUserPreferenceAmenityRepository : IBaseRepository<UserPreferenceAmenity>
    {
        Task<List<UserPreferenceAmenity>> GetWithAmenityAsync(Specification<UserPreferenceAmenity> spec);
    }
}
