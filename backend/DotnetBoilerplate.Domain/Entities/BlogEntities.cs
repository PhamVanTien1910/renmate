using DotnetBoilerplate.Domain.Common;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Entities
{
    public class BlogCategory : GuidIdCreated
    {
        public string Name { get; set; } = null!;
        public string Slug { get; set; } = null!;

        public virtual ICollection<BlogPost> Posts { get; set; } = new List<BlogPost>();
    }

    public class BlogPost : GuidIdTrackable
    {
        public string Title { get; set; } = null!;
        public string Slug { get; set; } = null!;
        public string? Excerpt { get; set; }
        public string Content { get; set; } = null!;
        public string? CoverImageUrl { get; set; }
        public BlogPostStatusEnum Status { get; set; } = BlogPostStatusEnum.DRAFT;
        public Guid AuthorId { get; set; }
        public Guid? CategoryId { get; set; }
        public DateTime? PublishedAt { get; set; }

        public virtual User Author { get; set; } = null!;
        public virtual BlogCategory? Category { get; set; }
        public virtual ICollection<BlogPostTag> PostTags { get; set; } = new List<BlogPostTag>();
    }

    public class BlogTag
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Name { get; set; } = null!;
        public string Slug { get; set; } = null!;

        public virtual ICollection<BlogPostTag> PostTags { get; set; } = new List<BlogPostTag>();
    }

    public class BlogPostTag
    {
        public Guid PostId { get; set; }
        public Guid TagId { get; set; }

        public virtual BlogPost Post { get; set; } = null!;
        public virtual BlogTag Tag { get; set; } = null!;
    }
}
