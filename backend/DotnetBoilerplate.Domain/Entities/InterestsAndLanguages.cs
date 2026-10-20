namespace DotnetBoilerplate.Domain.Entities
{
    public class Interest
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = null!;
        public string? Category { get; set; }

        public virtual ICollection<UserInterest> UserInterests { get; set; } = new List<UserInterest>();
    }

    public class UserInterest
    {
        public Guid UserId { get; set; }
        public Guid InterestId { get; set; }

        public virtual User User { get; set; } = null!;
        public virtual Interest Interest { get; set; } = null!;
    }

    public class Language
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Code { get; set; } = null!;
        public string Name { get; set; } = null!;

        public virtual ICollection<UserLanguage> UserLanguages { get; set; } = new List<UserLanguage>();
    }

    public class UserLanguage
    {
        public Guid UserId { get; set; }
        public Guid LanguageId { get; set; }

        public virtual User User { get; set; } = null!;
        public virtual Language Language { get; set; } = null!;
    }
}
