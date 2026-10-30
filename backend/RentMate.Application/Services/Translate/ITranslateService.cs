using System.Threading.Tasks;
using RentMate.Application.Dtos;

namespace RentMate.Application.Services.Translate
{
    public interface ITranslateService
    {
        Task<ApiResponse<TranslateResultDto>> TranslateBatchAsync(TranslateRequestDto dto);
    }
}
