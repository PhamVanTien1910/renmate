using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Reports
{
    public interface IReportService
    {
        Task<ApiResponse<object>> CreateReportAsync(CreateReportDto dto);
    }
}
