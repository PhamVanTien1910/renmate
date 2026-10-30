namespace DotnetBoilerplate.Application.Services.Finance
{
    // Date helpers for finance filters (the database stores UTC timestamps).
    public static class FinanceTime
    {
        public const int DefaultRangeDays = 30;

        public static DateTime? ToUtc(DateTime? value)
        {
            if (value == null) return null;
            return value.Value.Kind switch
            {
                DateTimeKind.Utc => value.Value,
                DateTimeKind.Local => value.Value.ToUniversalTime(),
                _ => DateTime.SpecifyKind(value.Value, DateTimeKind.Utc)
            };
        }

        // Exclusive upper bound: a date-only value ("2026-10-21") covers that whole day.
        public static DateTime? ToExclusiveEnd(DateTime? value)
        {
            var utc = ToUtc(value);
            if (utc == null) return null;
            return utc.Value.TimeOfDay == TimeSpan.Zero ? utc.Value.AddDays(1) : utc.Value;
        }

        // [from, to) in UTC; defaults to the last 30 days.
        public static (DateTime From, DateTime To) ResolveRange(DateTime? from, DateTime? to)
        {
            var end = ToExclusiveEnd(to) ?? DateTime.UtcNow;
            var start = ToUtc(from) ?? end.AddDays(-DefaultRangeDays);
            if (start > end)
            {
                (start, end) = (end, start);
            }
            return (start, end);
        }
    }
}
