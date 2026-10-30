using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Admin
{
    public class SystemSettingKeysSpecification : Specification<SystemSetting>
    {
        private readonly List<string> _keys;
        public SystemSettingKeysSpecification(IEnumerable<string> keys)
        {
            _keys = keys.ToList();
        }
        public override Expression<Func<SystemSetting, bool>> ToExpression()
        {
            return s => _keys.Contains(s.Key);
        }
    }
}
