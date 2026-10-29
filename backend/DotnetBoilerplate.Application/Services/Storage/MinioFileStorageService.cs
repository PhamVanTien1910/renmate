using System;
using System.IO;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.Extensions.Options;
using Minio;
using Minio.DataModel.Args;

namespace DotnetBoilerplate.Application.Services.Storage
{
    public class MinioFileStorageService : IFileStorageService
    {
        private readonly IMinioClient _client;
        private readonly StorageSettings _settings;
        private readonly SemaphoreSlim _bucketLock = new(1, 1);
        private bool _bucketReady;

        public MinioFileStorageService(IOptions<StorageSettings> options)
        {
            _settings = options.Value;
            _client = new MinioClient()
                .WithEndpoint(_settings.Endpoint)
                .WithCredentials(_settings.AccessKey, _settings.SecretKey)
                .WithSSL(_settings.UseSsl)
                .Build();
        }

        public async Task<string> UploadAsync(Stream content, long length, string fileName, string contentType, string folder, CancellationToken cancellationToken = default)
        {
            await EnsureBucketAsync(cancellationToken);

            var extension = Path.GetExtension(fileName).ToLowerInvariant();
            var objectName = $"{folder.Trim('/')}/{DateTime.UtcNow:yyyy/MM}/{Guid.NewGuid():N}{extension}";

            await _client.PutObjectAsync(new PutObjectArgs()
                .WithBucket(_settings.BucketName)
                .WithObject(objectName)
                .WithStreamData(content)
                .WithObjectSize(length)
                .WithContentType(string.IsNullOrWhiteSpace(contentType) ? "application/octet-stream" : contentType), cancellationToken);

            return $"{_settings.PublicUrl.TrimEnd('/')}/{_settings.BucketName}/{objectName}";
        }

        /// <summary>Creates the bucket on first use and lets anyone read objects, so the returned URLs work in &lt;img&gt;.</summary>
        private async Task EnsureBucketAsync(CancellationToken cancellationToken)
        {
            if (_bucketReady) return;
            await _bucketLock.WaitAsync(cancellationToken);
            try
            {
                if (_bucketReady) return;

                var bucket = _settings.BucketName;
                var exists = await _client.BucketExistsAsync(new BucketExistsArgs().WithBucket(bucket), cancellationToken);
                if (!exists)
                {
                    await _client.MakeBucketAsync(new MakeBucketArgs().WithBucket(bucket), cancellationToken);
                }

                var policy = $$"""
                {
                  "Version": "2012-10-17",
                  "Statement": [{
                    "Effect": "Allow",
                    "Principal": { "AWS": ["*"] },
                    "Action": ["s3:GetObject"],
                    "Resource": ["arn:aws:s3:::{{bucket}}/*"]
                  }]
                }
                """;
                await _client.SetPolicyAsync(new SetPolicyArgs().WithBucket(bucket).WithPolicy(policy), cancellationToken);

                _bucketReady = true;
            }
            finally
            {
                _bucketLock.Release();
            }
        }
    }
}
