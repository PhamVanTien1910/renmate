using System.Text.Json;
using System.Text.Json.Serialization;

namespace RentMate.Api.Json
{
    /// <summary>
    /// Ensures PostgreSQL "timestamp without time zone" values (saved as UTC via DateTime.UtcNow
    /// and materialized by Npgsql with DateTimeKind.Unspecified) are serialized with a 'Z' suffix.
    /// </summary>
    public sealed class UtcDateTimeJsonConverter : JsonConverter<DateTime>
    {
        public override DateTime Read(ref Utf8JsonReader reader, Type typeToConvert, JsonSerializerOptions options)
        {
            return reader.GetDateTime();
        }

        public override void Write(Utf8JsonWriter writer, DateTime value, JsonSerializerOptions options)
        {
            var utc = value.Kind switch
            {
                DateTimeKind.Utc => value,
                DateTimeKind.Local => value.ToUniversalTime(),
                _ => DateTime.SpecifyKind(value, DateTimeKind.Utc),
            };
            writer.WriteStringValue(utc);
        }
    }
}
