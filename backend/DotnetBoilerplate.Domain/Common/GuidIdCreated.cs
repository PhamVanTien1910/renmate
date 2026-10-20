namespace DotnetBoilerplate.Domain.Common
{
    public abstract class GuidIdCreated
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
