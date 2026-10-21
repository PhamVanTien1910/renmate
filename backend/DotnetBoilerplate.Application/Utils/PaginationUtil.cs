using DotnetBoilerplate.Application.Dtos;

namespace DotnetBoilerplate.Application.Utils
{
    public static class PaginationUtil
    {
        public static (int Page, int Limit) Normalize(int page, int limit)
        {
            return (Math.Max(1, page), Math.Max(1, limit));
        }

        public static PaginationMeta ToMeta(int page, int limit, int total)
        {
            return new PaginationMeta
            {
                Page = page,
                Limit = limit,
                Total = total,
                Pages = (int)Math.Ceiling(total / (double)limit)
            };
        }
    }
}
