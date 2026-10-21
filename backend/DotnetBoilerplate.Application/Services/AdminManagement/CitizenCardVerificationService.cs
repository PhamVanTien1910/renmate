using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Exceptions;
using DotnetBoilerplate.Application.Mapper;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Utils;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications;
using DotnetBoilerplate.Domain.Specifications.Verifications;
using Microsoft.AspNetCore.Http;

namespace DotnetBoilerplate.Application.Services.AdminManagement
{
    public class CitizenCardVerificationService : ICitizenCardVerificationService
    {
        private const int MaxLimit = 100;
        private const int MaxNoteLength = 1000;

        private readonly IUnitOfWork _unitOfWork;
        private readonly ICitizenCardVerificationRepository _verificationRepository;
        private readonly INotificationRepository _notificationRepository;
        private readonly ICurrentUserService _currentUserService;

        public CitizenCardVerificationService(
            IUnitOfWork unitOfWork,
            ICitizenCardVerificationRepository verificationRepository,
            INotificationRepository notificationRepository,
            ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _verificationRepository = verificationRepository;
            _notificationRepository = notificationRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<List<CitizenCardVerificationItemDto>>> GetVerificationsAsync(int page, int limit, string? status, string? search)
        {
            _currentUserService.EnsureRole(UserRoleEnum.ADMIN, UserRoleEnum.MODERATOR);
            (page, limit) = PaginationUtil.Normalize(page, limit);
            limit = Math.Min(limit, MaxLimit);

            Specification<CitizenCardVerification>? spec = null;
            if (Enum.TryParse<CitizenCardStatusEnum>(status, true, out var statusEnum))
            {
                spec = new CitizenCardStatusSpecification(statusEnum);
            }
            if (!string.IsNullOrWhiteSpace(search))
            {
                var keywordSpec = new CitizenCardKeywordSpecification(search);
                spec = spec == null ? keywordSpec : spec.And(keywordSpec);
            }

            var result = await _verificationRepository.GetPagedWithUserAsync(spec, page, limit);
            var dtos = (result.Data ?? Enumerable.Empty<CitizenCardVerification>())
                .Select(c => c.ToCitizenCardVerificationItemDto())
                .ToList();
            return ApiResponse<List<CitizenCardVerificationItemDto>>.Ok(dtos, pagination: PaginationUtil.ToMeta(page, limit, result.Total));
        }

        public async Task<ApiResponse<CitizenCardVerificationItemDto>> ReviewAsync(Guid verificationId, ReviewCitizenCardDto dto)
        {
            var reviewerId = _currentUserService.EnsureRole(UserRoleEnum.ADMIN, UserRoleEnum.MODERATOR);
            if (!Enum.TryParse<CitizenCardStatusEnum>(dto.Status, true, out var decision) || decision == CitizenCardStatusEnum.PENDING)
            {
                throw InvalidInput("Trạng thái duyệt phải là VERIFIED hoặc REJECTED");
            }

            var note = string.IsNullOrWhiteSpace(dto.ReviewNote) ? null : dto.ReviewNote.Trim();
            if (note?.Length > MaxNoteLength)
            {
                throw InvalidInput($"Ghi chú không được vượt quá {MaxNoteLength} ký tự");
            }

            var verification = await _verificationRepository.GetByIdAsync(verificationId)
                ?? throw new NotFoundExceptions("Không tìm thấy yêu cầu xác minh CCCD");
            if (verification.Status != CitizenCardStatusEnum.PENDING)
            {
                throw InvalidInput("Yêu cầu xác minh CCCD này đã được xử lý");
            }

            verification.Status = decision;
            verification.ReviewNote = note;
            verification.ReviewedAt = DateTime.UtcNow;
            verification.ReviewedBy = reviewerId;
            _verificationRepository.Update(verification);

            var verified = decision == CitizenCardStatusEnum.VERIFIED;
            await _notificationRepository.AddAsync(NotificationFactory.Create(
                verification.UserId,
                verified ? "Xác minh CCCD thành công" : "Xác minh CCCD bị từ chối",
                verified
                    ? "Căn cước công dân của bạn đã được xác minh."
                    : $"Yêu cầu xác minh căn cước công dân của bạn bị từ chối.{(note != null ? $" Lý do: {note}" : string.Empty)}",
                verified ? "CITIZEN_CARD_VERIFIED" : "CITIZEN_CARD_REJECTED",
                "CITIZEN_CARD_VERIFICATION",
                verification.Id));

            await _unitOfWork.SaveChangesAsync();

            var updated = await _verificationRepository.GetFirstWithUserAsync(new CitizenCardIdSpecification(verification.Id));
            var message = verified ? "Đã xác minh CCCD" : "Đã từ chối CCCD";
            return ApiResponse<CitizenCardVerificationItemDto>.Ok((updated ?? verification).ToCitizenCardVerificationItemDto(), message);
        }

        private static CustomExceptions InvalidInput(string message)
        {
            return new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, message);
        }
    }
}
