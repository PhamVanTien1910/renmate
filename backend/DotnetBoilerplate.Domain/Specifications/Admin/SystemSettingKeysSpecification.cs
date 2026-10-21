using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Admin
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
