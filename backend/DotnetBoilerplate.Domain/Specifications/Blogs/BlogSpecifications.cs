using System;
using System.Linq.Expressions;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;

namespace DotnetBoilerplate.Domain.Specifications.Blogs
{
    public class BlogPostIdSpecification : Specification<BlogPost>
    {
        private readonly Guid _id;

        public BlogPostIdSpecification(Guid id)
        {
            _id = id;
        }

        public override Expression<Func<BlogPost, bool>> ToExpression()
        {
            return p => p.Id == _id;
        }
    }

    public class BlogPostBySlugSpecification : Specification<BlogPost>
    {
        private readonly string _slug;

        public BlogPostBySlugSpecification(string slug)
        {
            _slug = slug.Trim().ToLower();
        }

        public override Expression<Func<BlogPost, bool>> ToExpression()
        {
            return p => p.Slug.ToLower() == _slug;
        }
    }

    public class BlogPostByStatusSpecification : Specification<BlogPost>
    {
        private readonly BlogPostStatusEnum _status;

        public BlogPostByStatusSpecification(BlogPostStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<BlogPost, bool>> ToExpression()
        {
            return p => p.Status == _status;
        }
    }

    public class BlogPostSearchSpecification : Specification<BlogPost>
    {
        private readonly string _keyword;

        public BlogPostSearchSpecification(string keyword)
        {
            _keyword = keyword.Trim().ToLower();
        }

        public override Expression<Func<BlogPost, bool>> ToExpression()
        {
            return p => p.Title.ToLower().Contains(_keyword) ||
                        (p.Excerpt != null && p.Excerpt.ToLower().Contains(_keyword)) ||
                        p.Content.ToLower().Contains(_keyword);
        }
    }

    public class BlogPostCategorySpecification : Specification<BlogPost>
    {
        private readonly string _category;

        public BlogPostCategorySpecification(string category)
        {
            _category = category.Trim().ToLower();
        }

        public override Expression<Func<BlogPost, bool>> ToExpression()
        {
            return p => p.Category != null &&
                        (p.Category.Slug.ToLower() == _category || p.Category.Name.ToLower() == _category);
        }
    }

    public class BlogPostTagSpecification : Specification<BlogPost>
    {
        private readonly string _tag;

        public BlogPostTagSpecification(string tag)
        {
            _tag = tag.Trim().ToLower();
        }

        public override Expression<Func<BlogPost, bool>> ToExpression()
        {
            return p => p.PostTags.Any(pt => pt.Tag.Slug.ToLower() == _tag || pt.Tag.Name.ToLower() == _tag);
        }
    }

    public class BlogCategoryByNameSpecification : Specification<BlogCategory>
    {
        private readonly string _name;

        public BlogCategoryByNameSpecification(string name)
        {
            _name = name.Trim().ToLower();
        }

        public override Expression<Func<BlogCategory, bool>> ToExpression()
        {
            return c => c.Name.ToLower() == _name || c.Slug.ToLower() == _name;
        }
    }

    public class BlogTagByNameSpecification : Specification<BlogTag>
    {
        private readonly string _name;

        public BlogTagByNameSpecification(string name)
        {
            _name = name.Trim().ToLower();
        }

        public override Expression<Func<BlogTag, bool>> ToExpression()
        {
            return t => t.Name.ToLower() == _name || t.Slug.ToLower() == _name;
        }
    }
}
