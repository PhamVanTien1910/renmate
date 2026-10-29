using System.IO;
using System.Threading;
using System.Threading.Tasks;

namespace DotnetBoilerplate.Application.Services.Storage
{
    public interface IFileStorageService
    {
        /// <summary>Stores the stream under {folder}/{guid}{ext} and returns its public URL.</summary>
        Task<string> UploadAsync(Stream content, long length, string fileName, string contentType, string folder, CancellationToken cancellationToken = default);
    }
}
