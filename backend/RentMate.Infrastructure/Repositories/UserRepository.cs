using AutoMapper;
using RentMate.Domain.Entities;
using RentMate.Application.Repositories;
using RentMate.Domain.Specifications;
using RentMate.Infrastructure.Migrations.Data;
using Microsoft.EntityFrameworkCore;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace RentMate.Infrastructure.Repositories
{
    public class UserRepository : BaseRepository<User> , IUserRepository
    {
        public UserRepository(DataContext dataContext, IMapper mapper) : base(dataContext, mapper) { }

        public Task<List<User>> GetWithLifestyleAsync(Specification<User> spec, int take)
        {
            return _dbSet
                .AsNoTracking()
                .Include(u => u.LifestyleProfile)
                .ApplySpecification(spec)
                .Take(take)
                .ToListAsync();
        }

        public Task<User?> GetFirstWithProfileAsync(Specification<User>? spec = null)
        {
            return _dbSet
                .AsNoTracking()
                .Include(u => u.LifestyleProfile)
                .Include(u => u.Preference)
                .ApplySpecification(spec)
                .FirstOrDefaultAsync();
        }

        public Task<User?> GetAdminDetailAsync(Guid userId)
        {
            return _dbSet
                .AsNoTracking()
                .Include(u => u.Wallet)
                .Include(u => u.OwnedRentals)
                    .ThenInclude(r => r.Rooms)
                .Include(u => u.LifestyleProfile)
                .Include(u => u.Preference)
                    .ThenInclude(p => p!.PreferredDistricts)
                .Include(u => u.Preorders)
                .AsSplitQuery()
                .FirstOrDefaultAsync(u => u.Id == userId);
        }
    }
}
