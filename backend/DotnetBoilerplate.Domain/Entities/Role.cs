using DotnetBoilerplate.Domain.Common;

namespace DotnetBoilerplate.Domain.Entities
{
    public class Role : IntergerIdTrackable
    {
        public string Name { get; set; } = null!;
    }
}
