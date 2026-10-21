using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Reports
{
    public interface IReportService
    {
        Task<ApiResponse<object>> CreateReportAsync(CreateReportDto dto);
    }
}
