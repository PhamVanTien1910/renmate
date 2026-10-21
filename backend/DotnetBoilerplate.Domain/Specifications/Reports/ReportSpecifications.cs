using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using System.Linq.Expressions;

namespace DotnetBoilerplate.Domain.Specifications.Reports
{
    public class ReportIdSpecification : Specification<Report>
    {
        private readonly Guid _id;

        public ReportIdSpecification(Guid id)
        {
            _id = id;
        }

        public override Expression<Func<Report, bool>> ToExpression()
        {
            return report => report.Id == _id;
        }
    }

    public class ReportStatusSpecification : Specification<Report>
    {
        private readonly ReportStatusEnum _status;

        public ReportStatusSpecification(ReportStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<Report, bool>> ToExpression()
        {
            return report => report.Status == _status;
        }
    }

    /// <summary>Reports that have already been handled (status other than PENDING).</summary>
    public class ReportHandledSpecification : Specification<Report>
    {
        public override Expression<Func<Report, bool>> ToExpression()
        {
            return report => report.Status != ReportStatusEnum.PENDING;
        }
    }

    public class ReportTargetTypeSpecification : Specification<Report>
    {
        private readonly ReportTargetTypeEnum _targetType;

        public ReportTargetTypeSpecification(ReportTargetTypeEnum targetType)
        {
            _targetType = targetType;
        }

        public override Expression<Func<Report, bool>> ToExpression()
        {
            return report => report.TargetType == _targetType;
        }
    }
}
