using RentMate.Domain.Entities;
using RentMate.Domain.Specifications;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RentMate.Application.Repositories
{
    public interface IUserRepository : IBaseRepository<User>
    {
        Task<List<User>> GetWithLifestyleAsync(Specification<User> spec, int take);
        // First matching user with lifestyle & preference loaded.
        Task<User?> GetFirstWithProfileAsync(Specification<User>? spec = null);
        // User with wallet, rentals, lifestyle, preference and preorders (admin detail view).
        Task<User?> GetAdminDetailAsync(Guid userId);
    }
}
