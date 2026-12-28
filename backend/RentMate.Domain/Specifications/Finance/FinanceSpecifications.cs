using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using System.Linq.Expressions;

namespace RentMate.Domain.Specifications.Finance
{
    // ==================== Payment orders ====================

    public class PaymentOrderPurposeSpecification : Specification<PaymentOrder>
    {
        private readonly PaymentPurposeEnum _purpose;

        public PaymentOrderPurposeSpecification(PaymentPurposeEnum purpose)
        {
            _purpose = purpose;
        }

        public override Expression<Func<PaymentOrder, bool>> ToExpression()
        {
            return o => o.Purpose == _purpose;
        }
    }

    public class PaymentOrderStatusSpecification : Specification<PaymentOrder>
    {
        private readonly TransactionStatusEnum _status;

        public PaymentOrderStatusSpecification(TransactionStatusEnum status)
        {
            _status = status;
        }

        public override Expression<Func<PaymentOrder, bool>> ToExpression()
        {
            return o => o.Status == _status;
        }
    }

    public class PaymentOrderRefundStatusSpecification : Specification<PaymentOrder>
    {
        private readonly string _refundStatus;

        public PaymentOrderRefundStatusSpecification(string refundStatus)
        {
            _refundStatus = refundStatus.Trim().ToUpper();
        }

        public override Expression<Func<PaymentOrder, bool>> ToExpression()
        {
            return o => o.RefundStatus == _refundStatus;
        }
    }

    // Created in [from, to) — either bound optional; bounds must be UTC.
    public class PaymentOrderCreatedRangeSpecification : Specification<PaymentOrder>
    {
        private readonly DateTime? _from;
        private readonly DateTime? _to;

        public PaymentOrderCreatedRangeSpecification(DateTime? from, DateTime? to)
        {
            _from = from;
            _to = to;
        }

        public override Expression<Func<PaymentOrder, bool>> ToExpression()
        {
            return o => (_from == null || o.CreatedAt >= _from) && (_to == null || o.CreatedAt < _to);
        }
    }

    public class PaymentOrderByCodeSpecification : Specification<PaymentOrder>
    {
        private readonly string _orderCode;

        public PaymentOrderByCodeSpecification(string orderCode)
        {
            _orderCode = orderCode.Trim();
        }

        public override Expression<Func<PaymentOrder, bool>> ToExpression()
        {
            return o => o.OrderCode == _orderCode;
        }
    }

    public class PaymentOrderByUserSpecification : Specification<PaymentOrder>
    {
        private readonly Guid _userId;

        public PaymentOrderByUserSpecification(Guid userId)
        {
            _userId = userId;
        }

        public override Expression<Func<PaymentOrder, bool>> ToExpression()
        {
            return o => o.UserId == _userId;
        }
    }

    public class PaymentOrderByRefIdSpecification : Specification<PaymentOrder>
    {
        private readonly Guid _refId;

        public PaymentOrderByRefIdSpecification(Guid refId)
        {
            _refId = refId;
        }

        public override Expression<Func<PaymentOrder, bool>> ToExpression()
        {
            return o => o.RefId == _refId;
        }
    }

    // Order code, buyer name, email or phone contains the keyword.
    public class PaymentOrderSearchSpecification : Specification<PaymentOrder>
    {
        private readonly string _keyword;

        public PaymentOrderSearchSpecification(string keyword)
        {
            _keyword = keyword.Trim().ToLower();
        }

        public override Expression<Func<PaymentOrder, bool>> ToExpression()
        {
            return o => o.OrderCode.ToLower().Contains(_keyword)
                || o.User.FullName.ToLower().Contains(_keyword)
                || o.User.Email.ToLower().Contains(_keyword)
                || (o.User.Phone != null && o.User.Phone.Contains(_keyword));
        }
    }

    // ==================== Platform ledger ====================

    public class PlatformLedgerCreatedRangeSpecification : Specification<PlatformLedgerEntry>
    {
        private readonly DateTime? _from;
        private readonly DateTime? _to;

        public PlatformLedgerCreatedRangeSpecification(DateTime? from, DateTime? to)
        {
            _from = from;
            _to = to;
        }

        public override Expression<Func<PlatformLedgerEntry, bool>> ToExpression()
        {
            return e => (_from == null || e.CreatedAt >= _from) && (_to == null || e.CreatedAt < _to);
        }
    }

    public class PlatformLedgerByRefSpecification : Specification<PlatformLedgerEntry>
    {
        private readonly string _entryType;
        private readonly string _refType;
        private readonly List<Guid> _refIds;

        public PlatformLedgerByRefSpecification(string entryType, string refType, IEnumerable<Guid> refIds)
        {
            _entryType = entryType;
            _refType = refType;
            _refIds = refIds.Distinct().ToList();
        }

        public override Expression<Func<PlatformLedgerEntry, bool>> ToExpression()
        {
            return e => e.EntryType == _entryType && e.RefType == _refType && _refIds.Contains(e.RefId);
        }
    }

    public class PlatformLedgerEntryTypeSpecification : Specification<PlatformLedgerEntry>
    {
        private readonly string _entryType;

        public PlatformLedgerEntryTypeSpecification(string entryType)
        {
            _entryType = entryType.Trim().ToUpperInvariant();
        }

        public override Expression<Func<PlatformLedgerEntry, bool>> ToExpression()
        {
            return e => e.EntryType == _entryType;
        }
    }

    // ==================== Preorders ====================

    // Created in [from, to) — either bound optional; bounds must be UTC.
    public class PreorderCreatedRangeSpecification : Specification<Preorder>
    {
        private readonly DateTime? _from;
        private readonly DateTime? _to;

        public PreorderCreatedRangeSpecification(DateTime? from, DateTime? to)
        {
            _from = from;
            _to = to;
        }

        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return p => (_from == null || p.CreatedAt >= _from) && (_to == null || p.CreatedAt < _to);
        }
    }

    public class PreorderByIdsSpecification : Specification<Preorder>
    {
        private readonly List<Guid> _ids;

        public PreorderByIdsSpecification(IEnumerable<Guid> ids)
        {
            _ids = ids.Distinct().ToList();
        }

        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return p => _ids.Contains(p.Id);
        }
    }

    // Still waiting for payment: PENDING + UNPAID.
    public class PreorderAwaitingPaymentSpecification : Specification<Preorder>
    {
        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return p => p.Status == PreorderStatusEnum.PENDING && p.PaymentStatus == PreorderPaymentEnum.UNPAID;
        }
    }

    // Cancelled/expired but the deposit was paid and is still neither refunded nor marked non-refundable.
    public class PreorderClosedPaidNotRefundedSpecification : Specification<Preorder>
    {
        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return p => (p.Status == PreorderStatusEnum.CANCELLED || p.Status == PreorderStatusEnum.EXPIRED)
                && p.PaymentStatus == PreorderPaymentEnum.PAID
                && p.RefundStatus != PreorderRefundEnum.REFUNDED
                && p.RefundStatus != PreorderRefundEnum.NOT_REFUNDABLE;
        }
    }

    // Confirmed and paid deposits — the ones the platform earns a commission on.
    public class PreorderConfirmedPaidSpecification : Specification<Preorder>
    {
        public override Expression<Func<Preorder, bool>> ToExpression()
        {
            return p => p.Status == PreorderStatusEnum.CONFIRMED && p.PaymentStatus == PreorderPaymentEnum.PAID;
        }
    }
}
