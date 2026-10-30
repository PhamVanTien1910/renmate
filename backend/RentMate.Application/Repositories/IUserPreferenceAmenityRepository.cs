using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface IUserPreferenceAmenityRepository : IBaseRepository<UserPreferenceAmenity>
    {
        Task<List<UserPreferenceAmenity>> GetWithAmenityAsync(Specification<UserPreferenceAmenity> spec);
    }
}
