using System.Globalization;
using System.Text;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    /// <summary>
    /// Maps the two vocabularies stored in the database onto one scale: seeded data uses enum-like
    /// codes ("MALE", "EARLY_BIRD", "HIGH") while the profile page saves Vietnamese labels
    /// ("Nam", "Sớm (trước 22h)", "Rất sạch").
    /// </summary>
    public static class LifestyleValueNormalizer
    {
        public const string Male = "MALE";
        public const string Female = "FEMALE";

        // Keys are diacritic-free lowercase (see Normalize). Values are positions on a 0..Max scale.
        private static readonly Dictionary<string, int> SleepSchedule = new()
        {
            ["early_bird"] = 0, ["early"] = 0, ["som (truoc 22h)"] = 0, ["som"] = 0,
            ["normal"] = 1, ["binh thuong (22h-0h)"] = 1, ["binh thuong"] = 1,
            ["night_owl"] = 2, ["late"] = 2, ["khuya (sau 0h)"] = 2, ["khuya"] = 2,
        };

        private static readonly Dictionary<string, int> Cleanliness = new()
        {
            ["low"] = 0, ["khong quan tam"] = 0,
            ["medium"] = 1, ["binh thuong"] = 1,
            ["high"] = 2, ["rat sach"] = 2,
        };

        // Shared by noise tolerance and social level: low / medium / high
        private static readonly Dictionary<string, int> LowMediumHigh = new()
        {
            ["low"] = 0, ["thap"] = 0, ["introvert"] = 0,
            ["medium"] = 1, ["trung binh"] = 1, ["balanced"] = 1,
            ["high"] = 2, ["cao"] = 2, ["extrovert"] = 2,
        };

        private static readonly Dictionary<string, int> GuestFrequency = new()
        {
            ["never"] = 0, ["khong bao gio"] = 0,
            ["rarely"] = 1, ["hiem"] = 1,
            ["sometimes"] = 2, ["thinh thoang"] = 2,
            ["often"] = 3, ["thuong xuyen"] = 3,
        };

        private static readonly Dictionary<string, int> CookingFrequency = new()
        {
            ["never"] = 0, ["khong nau"] = 0,
            ["rarely"] = 1, ["sometimes"] = 1, ["it"] = 1,
            ["daily"] = 2, ["often"] = 2, ["thuong xuyen"] = 2,
        };

        /// <summary>"MALE", "FEMALE", or null when unknown / undisclosed / other.</summary>
        public static string? NormalizeGender(string? gender)
        {
            return Normalize(gender) switch
            {
                "male" or "nam" => Male,
                "female" or "nu" => Female,
                _ => null
            };
        }

        public static (int Value, int Max)? SleepScheduleLevel(string? value) => Lookup(SleepSchedule, value, 2);
        public static (int Value, int Max)? CleanlinessLevel(string? value) => Lookup(Cleanliness, value, 2);
        public static (int Value, int Max)? NoiseToleranceLevel(string? value) => Lookup(LowMediumHigh, value, 2);
        public static (int Value, int Max)? SocialLevel(string? value) => Lookup(LowMediumHigh, value, 2);
        public static (int Value, int Max)? GuestFrequencyLevel(string? value) => Lookup(GuestFrequency, value, 3);
        public static (int Value, int Max)? CookingFrequencyLevel(string? value) => Lookup(CookingFrequency, value, 2);

        private static (int Value, int Max)? Lookup(Dictionary<string, int> scale, string? value, int max)
        {
            var key = Normalize(value);
            return key.Length > 0 && scale.TryGetValue(key, out var level) ? (level, max) : null;
        }

        /// <summary>Lowercase, trim, strip Vietnamese diacritics.</summary>
        public static string Normalize(string? text)
        {
            if (string.IsNullOrWhiteSpace(text)) return "";
            var decomposed = text.Trim().ToLowerInvariant().Replace('đ', 'd').Normalize(NormalizationForm.FormD);
            return new string(decomposed.Where(c => CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark).ToArray());
        }
    }
}
