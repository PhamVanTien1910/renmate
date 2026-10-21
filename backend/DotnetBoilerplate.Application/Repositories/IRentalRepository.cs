using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Payloads;
namespace DotnetBoilerplate.Application.Repositories
{
    public interface IRentalRepository : IBaseRepository<Rental>
    {
        Task<PaginatedResult<Rental>> GetAvailableRentalsAsync(string? district, string? city, string? search, int page, int limit);
        Task<Rental?> GetPublicDetailAsync(Guid rentalId);
    }
}
