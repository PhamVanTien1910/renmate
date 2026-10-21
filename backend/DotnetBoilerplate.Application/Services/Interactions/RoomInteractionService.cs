using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Interactions;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Infrastructure.Migrations.Data;

namespace DotnetBoilerplate.Infrastructure.Services.Interactions
{
    public class RoomInteractionService : IRoomInteractionService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public RoomInteractionService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<object>> RecordInteractionAsync(InteractionDto dto)
        {
            var room = await _context.Rooms.FindAsync(dto.RoomId);
            if (room != null)
            {
                room.SearchCount += 1;
            }

            // Anonymous visitors only bump the counter; no per-user record
            var userId = _currentUserService.CurrentUserId;
            if (userId.HasValue)
            {
                await _context.UserRoomInteractions.AddAsync(new UserRoomInteraction
                {
                    Id = Guid.NewGuid(),
                    UserId = userId.Value,
                    RoomId = dto.RoomId,
                    InteractionType = dto.InteractionType ?? "view",
                    CreatedAt = DateTime.UtcNow
                });
            }

            await _context.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { recorded = true });
        }
    }
}
