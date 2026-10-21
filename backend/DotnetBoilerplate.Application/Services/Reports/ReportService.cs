using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Application.Services.Reports
{
    public class ReportService : IReportService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IReportRepository _reportRepository;
        private readonly ICurrentUserService _currentUserService;

        public ReportService(IUnitOfWork unitOfWork, IReportRepository reportRepository, ICurrentUserService currentUserService)
        {
            _unitOfWork = unitOfWork;
            _reportRepository = reportRepository;
            _currentUserService = currentUserService;
        }

        public async Task<ApiResponse<object>> CreateReportAsync(CreateReportDto dto)
        {
            var userId = _currentUserService.GetEffectiveUserId();
            if (!Enum.TryParse<ReportTargetTypeEnum>(dto.TargetType, true, out var targetType))
            {
                targetType = ReportTargetTypeEnum.ROOM;
            }

            var report = new Report
            {
                Id = Guid.NewGuid(),
                ReporterId = userId,
                TargetType = targetType,
                TargetId = dto.TargetId,
                Reason = dto.Reason,
                Description = dto.Description,
                Status = ReportStatusEnum.PENDING,
                CreatedAt = DateTime.UtcNow
            };

            await _reportRepository.AddAsync(report);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<object>.Ok(new { reportId = report.Id }, "Gửi báo cáo vi phạm thành công");
        }
    }
}
