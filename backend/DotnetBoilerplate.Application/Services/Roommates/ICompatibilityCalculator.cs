using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    // Scores how well two lifestyle profiles match.
    public interface ICompatibilityCalculator
    {
        // 0–100 score with equal weights and no interests.
        decimal Calculate(LifestyleProfile? a, LifestyleProfile? b);

        // 0–100 weighted score; weights are keyed by criterion name (default 5, 0 = ignore).
        decimal Calculate(
            LifestyleProfile? a,
            LifestyleProfile? b,
            IReadOnlyCollection<string>? interestsA,
            IReadOnlyCollection<string>? interestsB,
            IReadOnlyDictionary<string, decimal>? weights);

        List<string> GetHighlights(LifestyleProfile? a, LifestyleProfile? b);
    }
}
