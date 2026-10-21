using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    public class CompatibilityCalculator : ICompatibilityCalculator
    {
        private const decimal DefaultScore = 80.0m;
        private const int BaseScore = 60;
        private const int MaxScore = 98;

        public decimal Calculate(LifestyleProfile? a, LifestyleProfile? b)
        {
            if (a == null || b == null) return DefaultScore;

            int score = BaseScore;
            if (a.Smoking == b.Smoking) score += 10;
            if (a.Drinking == b.Drinking) score += 5;
            if (a.PetsAllowed == b.PetsAllowed) score += 10;
            if (a.Cleanliness == b.Cleanliness) score += 10;
            if (a.SleepSchedule == b.SleepSchedule) score += 5;

            return Math.Min(MaxScore, score);
        }

        public List<string> GetHighlights(LifestyleProfile? a, LifestyleProfile? b)
        {
            var highlights = new List<string>();
            if (a != null && b != null)
            {
                if (a.Smoking == b.Smoking) highlights.Add("Cùng thói quen không hút thuốc");
                if (a.PetsAllowed == b.PetsAllowed) highlights.Add("Đồng thuận về nuôi thú cưng");
                if (a.Cleanliness == b.Cleanliness) highlights.Add("Mức độ giữ gìn vệ sinh tương đồng");
            }
            if (highlights.Count == 0) highlights.Add("Phong cách sống hài hòa");
            return highlights;
        }
    }
}
