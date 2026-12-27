using System.Text.RegularExpressions;

namespace RentMate.Application.Utils
{
    public static partial class LocationTextNormalizer
    {
        [GeneratedRegex(@"^(?:thành\s*phố|tp\.?|tỉnh|quận|huyện|thị\s*xã|phường|xã)\s+", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant)]
        private static partial Regex AdminPrefixRegex();

        public static string? StripAdminPrefix(string? value)
        {
            if (string.IsNullOrWhiteSpace(value)) return null;
            var normalized = AdminPrefixRegex().Replace(value.Trim(), string.Empty).Trim();
            return string.IsNullOrWhiteSpace(normalized) ? value.Trim() : normalized;
        }
    }
}
