using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Application.Services.CurrentUser;
using DotnetBoilerplate.Application.Services.Reports;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Infrastructure.Migrations.Data;
using DotnetBoilerplate.Infrastructure.Services.Common;

namespace DotnetBoilerplate.Infrastructure.Services.Reports
{
    public class ReportService : IReportService
    {
        private readonly DataContext _context;
        private readonly ICurrentUserService _currentUserService;

        public ReportService(DataContext context, ICurrentUserService currentUserService)
        {
            _context = context;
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

            await _context.Reports.AddAsync(report);
            await _context.SaveChangesAsync();

            return ApiResponse<object>.Ok(new { reportId = report.Id }, "Gửi báo cáo vi phạm thành công");
        }
    }
}
