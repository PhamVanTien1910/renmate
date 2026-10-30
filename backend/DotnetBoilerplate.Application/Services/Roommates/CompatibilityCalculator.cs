using DotnetBoilerplate.Domain.Entities;
using N = DotnetBoilerplate.Application.Services.Roommates.LifestyleValueNormalizer;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    public class CompatibilityCalculator : ICompatibilityCalculator
    {
        // Score when nothing can be compared (either side has no lifestyle profile).
        private const decimal UnknownScore = 50.0m;
        private const decimal DefaultWeight = 5m;
        private const decimal MaxWeight = 10m;

        public decimal Calculate(LifestyleProfile? a, LifestyleProfile? b)
        {
            return Calculate(a, b, null, null, null);
        }

        public decimal Calculate(
            LifestyleProfile? a,
            LifestyleProfile? b,
            IReadOnlyCollection<string>? interestsA,
            IReadOnlyCollection<string>? interestsB,
            IReadOnlyDictionary<string, decimal>? weights)
        {
            if (a == null || b == null) return UnknownScore;

            // Each criterion yields a similarity in [0, 1], or null when one side left it blank
            var criteria = new (string Key, decimal? Similarity)[]
            {
                ("smoking", Same(a.Smoking, b.Smoking)),
                ("drinking", Same(a.Drinking, b.Drinking)),
                ("pets_allowed", Same(a.PetsAllowed, b.PetsAllowed)),
                ("work_from_home", Same(a.WorkFromHome, b.WorkFromHome)),
                ("sleep_schedule", Closeness(N.SleepScheduleLevel(a.SleepSchedule), N.SleepScheduleLevel(b.SleepSchedule))),
                ("cleanliness", Closeness(N.CleanlinessLevel(a.Cleanliness), N.CleanlinessLevel(b.Cleanliness))),
                ("noise_tolerance", Closeness(N.NoiseToleranceLevel(a.NoiseTolerance), N.NoiseToleranceLevel(b.NoiseTolerance))),
                ("guest_frequency", Closeness(N.GuestFrequencyLevel(a.GuestFrequency), N.GuestFrequencyLevel(b.GuestFrequency))),
                ("cooking_frequency", Closeness(N.CookingFrequencyLevel(a.CookingFrequency), N.CookingFrequencyLevel(b.CookingFrequency))),
                ("social_level", Closeness(N.SocialLevel(a.SocialLevel), N.SocialLevel(b.SocialLevel))),
                ("interests", Overlap(interestsA, interestsB)),
            };

            decimal weighted = 0, totalWeight = 0;
            foreach (var (key, similarity) in criteria)
            {
                if (similarity == null) continue;
                var weight = WeightFor(weights, key);
                weighted += weight * similarity.Value;
                totalWeight += weight;
            }

            return totalWeight == 0 ? UnknownScore : Math.Round(weighted / totalWeight * 100m, 1);
        }

        public List<string> GetHighlights(LifestyleProfile? a, LifestyleProfile? b)
        {
            var highlights = new List<string>();
            if (a != null && b != null)
            {
                if (a.Smoking == b.Smoking) highlights.Add(a.Smoking ? "Cùng hút thuốc" : "Cùng không hút thuốc");
                if (a.PetsAllowed == b.PetsAllowed) highlights.Add(a.PetsAllowed ? "Cùng thích nuôi thú cưng" : "Cùng không nuôi thú cưng");
                if (Closeness(N.SleepScheduleLevel(a.SleepSchedule), N.SleepScheduleLevel(b.SleepSchedule)) == 1m) highlights.Add("Giờ giấc sinh hoạt giống nhau");
                if (Closeness(N.CleanlinessLevel(a.Cleanliness), N.CleanlinessLevel(b.Cleanliness)) == 1m) highlights.Add("Mức độ giữ gìn vệ sinh tương đồng");
                if (Closeness(N.NoiseToleranceLevel(a.NoiseTolerance), N.NoiseToleranceLevel(b.NoiseTolerance)) == 1m) highlights.Add("Mức chịu ồn tương đồng");
            }
            return highlights;
        }

        private static decimal WeightFor(IReadOnlyDictionary<string, decimal>? weights, string key)
        {
            if (weights == null || !weights.TryGetValue(key, out var weight)) return DefaultWeight;
            return Math.Clamp(weight, 0m, MaxWeight);
        }

        private static decimal Same(bool a, bool b) => a == b ? 1m : 0m;

        // 1 for the same level, falling linearly to 0 at opposite ends of the scale
        private static decimal? Closeness((int Value, int Max)? a, (int Value, int Max)? b)
        {
            if (a == null || b == null) return null;
            return 1m - (decimal)Math.Abs(a.Value.Value - b.Value.Value) / a.Value.Max;
        }

        // Jaccard overlap of interest names (case/diacritic-insensitive)
        private static decimal? Overlap(IReadOnlyCollection<string>? a, IReadOnlyCollection<string>? b)
        {
            if (a == null || b == null || a.Count == 0 || b.Count == 0) return null;
            var setA = a.Select(N.Normalize).Where(s => s.Length > 0).ToHashSet();
            var setB = b.Select(N.Normalize).Where(s => s.Length > 0).ToHashSet();
            var union = setA.Union(setB).Count();
            return union == 0 ? null : (decimal)setA.Intersect(setB).Count() / union;
        }
    }
}
