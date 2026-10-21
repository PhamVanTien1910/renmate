using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
using DotnetBoilerplate.Domain.Specifications;

namespace DotnetBoilerplate.Application.Repositories
{
    public interface ICitizenCardVerificationRepository : IBaseRepository<CitizenCardVerification>
    {
        /// <summary>Newest submissions first, owner (User) loaded.</summary>
        Task<PaginatedResult<CitizenCardVerification>> GetPagedWithUserAsync(Specification<CitizenCardVerification>? spec, int page, int limit);
        Task<CitizenCardVerification?> GetFirstWithUserAsync(Specification<CitizenCardVerification> spec);
    }
}
