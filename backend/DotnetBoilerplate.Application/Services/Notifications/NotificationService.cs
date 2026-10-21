using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Notifications;

namespace DotnetBoilerplate.Application.Services.Notifications
{
    public class NotificationService : INotificationService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly INotificationRepository _notificationRepository;
        private readonly ICurrentUserService _currentUserService;

        public NotificationService(IUnitOfWork unitOfWork, INotificationRepository notificationRepository, ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _notificationRepository = notificationRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<NotificationItemDto>>> GetNotificationsAsync(int page, int limit)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            (page, limit) = PaginationUtil.Normalize(page, limit);

            var spec = new NotificationByUserSpecification(userId);
            var total = await _notificationRepository.CountAsync(spec);
            var items = await _notificationRepository.ToListAsync(
                spec,
                orderBy: q => q.OrderByDescending(n => n.CreatedAt),
                page: page,
                size: limit);

            var dtos = items.Select(n => new NotificationItemDto
            {
                Id = n.Id,
                Title = n.Title,
                Body = n.Body,
                Type = n.Type,
                Status = n.Status,
                CreatedAt = n.CreatedAt
            }).ToList();

            return ApiResponse<List<NotificationItemDto>>.Ok(dtos, pagination: PaginationUtil.ToMeta(page, limit, total));
        }

        public async Task<ApiResponse<int>> GetUnreadNotificationCountAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var count = await _notificationRepository.CountAsync(UnreadOf(userId));

            return ApiResponse<int>.Ok(count);
        }

        public async Task<ApiResponse<object>> MarkNotificationReadAsync(Guid id)
        {
            var n = await _notificationRepository.GetByIdAsync(id);
            if (n != null)
            {
                n.Status = NotificationFactory.Read;
                await _unitOfWork.SaveChangesAsync();
            }
            return ApiResponse<object>.Ok(new { id = id.ToString(), status = NotificationFactory.Read });
        }

        public async Task<ApiResponse<object>> MarkAllNotificationsReadAsync()
        {
            var userId = _currentUserService.GetEffectiveUserId();
            var unread = await _notificationRepository.ToListAsync(UnreadOf(userId));

            foreach (var n in unread)
            {
                n.Status = NotificationFactory.Read;
                _notificationRepository.Update(n);
            }
            await _unitOfWork.SaveChangesAsync();
            return ApiResponse<object>.Ok(new { updatedCount = unread.Count });
        }

        private static Specification<Notification> UnreadOf(Guid userId)
        {
            return new NotificationByUserSpecification(userId)
                .And(new NotificationStatusSpecification(NotificationFactory.Unread));
        }
    }
}
