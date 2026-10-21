using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Services.Interactions
{
    public class RoomInteractionService : IRoomInteractionService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IRoomRepository _roomRepository;
        private readonly IUserRoomInteractionRepository _interactionRepository;
        private readonly ICurrentUserService _currentUserService;

        public RoomInteractionService(
            IUnitOfWork unitOfWork,
            IRoomRepository roomRepository,
            IUserRoomInteractionRepository interactionRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _roomRepository = roomRepository;
            _interactionRepository = interactionRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<object>> RecordInteractionAsync(InteractionDto dto)
        {
            var room = await _roomRepository.GetByIdAsync(dto.RoomId);
            if (room != null)
            {
                room.SearchCount += 1;
            }

            // Anonymous visitors only bump the counter; no per-user record
            var userId = _currentUserService.CurrentUserId;
            if (userId.HasValue)
            {
                await _interactionRepository.AddAsync(new UserRoomInteraction
                {
                    Id = Guid.NewGuid(),
                    UserId = userId.Value,
                    RoomId = dto.RoomId,
                    InteractionType = dto.InteractionType ?? "view",
                    CreatedAt = DateTime.UtcNow
                });
            }

            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { recorded = true });
        }
    }
}
