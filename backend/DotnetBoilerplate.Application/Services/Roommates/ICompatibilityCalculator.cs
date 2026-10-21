using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Services.Roommates
{
    /// <summary>Scores how well two lifestyle profiles match.</summary>
    public interface ICompatibilityCalculator
    {
        decimal Calculate(LifestyleProfile? a, LifestyleProfile? b);
        List<string> GetHighlights(LifestyleProfile? a, LifestyleProfile? b);
    }
}
