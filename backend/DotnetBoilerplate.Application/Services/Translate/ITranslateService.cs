using System.Threading.Tasks;
using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Services.Translate
{
    public interface ITranslateService
    {
        Task<ApiResponse<TranslateResultDto>> TranslateBatchAsync(TranslateRequestDto dto);
    }
}
