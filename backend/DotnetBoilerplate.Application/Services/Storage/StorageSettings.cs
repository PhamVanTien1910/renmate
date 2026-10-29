namespace DotnetBoilerplate.Application.Services.Storage
{
    /// <summary>Bound from the "Storage" section of appsettings (env: Storage__Endpoint, ...).</summary>
    public class StorageSettings
    {
        /// <summary>host:port the API uses to reach MinIO, e.g. "minio:9000" inside docker.</summary>
        public string Endpoint { get; set; } = "localhost:9000";
        public string AccessKey { get; set; } = "minioadmin";
        public string SecretKey { get; set; } = "minioadmin";
        public bool UseSsl { get; set; }
        public string BucketName { get; set; } = "rentmate";

        /// <summary>Base URL the browser uses to load files, e.g. "http://localhost:9100".</summary>
        public string PublicUrl { get; set; } = "http://localhost:9000";

        public long MaxImageBytes { get; set; } = 10 * 1024 * 1024;
        public long MaxFileBytes { get; set; } = 20 * 1024 * 1024;
    }
}
