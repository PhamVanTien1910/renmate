namespace DotnetBoilerplate.Application.Services.Storage
{
    // Bound from the "Storage" section of appsettings (env: Storage__Endpoint, ...).
    public class StorageSettings
    {
        // host:port the API uses to reach MinIO, e.g. "minio:9000" inside docker.
        public string Endpoint { get; set; } = "localhost:9000";
        public string AccessKey { get; set; } = "minioadmin";
        public string SecretKey { get; set; } = "minioadmin";
        public bool UseSsl { get; set; }
        public string BucketName { get; set; } = "rentmate";

        // Base URL the browser uses to load files, e.g. "http://localhost:9100".
        public string PublicUrl { get; set; } = "http://localhost:9000";

        public long MaxImageBytes { get; set; } = 10 * 1024 * 1024;
        public long MaxFileBytes { get; set; } = 20 * 1024 * 1024;
    }
}
