using RentMate.Domain.Entities;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications;

namespace RentMate.Application.Repositories
{
    public interface ICitizenCardVerificationRepository : IBaseRepository<CitizenCardVerification>
    {
        // Newest submissions first, owner (User) loaded.
        Task<PaginatedResult<CitizenCardVerification>> GetPagedWithUserAsync(Specification<CitizenCardVerification>? spec, int page, int limit);
        Task<CitizenCardVerification?> GetFirstWithUserAsync(Specification<CitizenCardVerification> spec);
    }
}
