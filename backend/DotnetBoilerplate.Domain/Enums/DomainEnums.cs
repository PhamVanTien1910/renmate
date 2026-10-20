namespace DotnetBoilerplate.Domain.Enums
{
    public enum UserRoleEnum
    {
        ADMIN,
        MODERATOR,
        LANDLORD,
        TENANT,
        GUEST
    }

    public enum UserStatusEnum
    {
        ACTIVE,
        INACTIVE,
        SUSPENDED,
        BANNED
    }

    public enum CitizenCardStatusEnum
    {
        PENDING,
        VERIFIED,
        REJECTED
    }

    public enum PropertyTypeEnum
    {
        boarding_house,
        apartment,
        house,
        studio
    }

    public enum RentalStatusEnum
    {
        AVAILABLE,
        UNAVAILABLE,
        HIDDEN,
        VIOLATE,
        PENDING,
        SUSPEND
    }

    public enum RoomTypeEnum
    {
        PRIVATE,
        SHARED,
        STUDIO,
        APARTMENT
    }

    public enum RoomStatusEnum
    {
        PENDING,
        AVAILABLE,
        RENTED,
        MAINTENANCE
    }

    public enum DocumentTypeEnum
    {
        CCCD,
        SO_DO,
        GPKD,
        HOP_DONG,
        OTHER
    }

    public enum PreorderStatusEnum
    {
        PENDING,
        CONFIRMED,
        CANCELLED,
        EXPIRED
    }

    public enum PreorderPaymentEnum
    {
        UNPAID,
        PAID,
        REFUNDED
    }

    public enum PreorderRefundEnum
    {
        NOT_APPLICABLE,
        ELIGIBLE,
        REFUNDED,
        NOT_REFUNDABLE
    }

    public enum RentalPeriodStatusEnum
    {
        ACTIVE,
        COMPLETED,
        CANCELLED,
        OVERDUE
    }

    public enum TransactionTypeEnum
    {
        DEPOSIT,
        WITHDRAW,
        TRANSFER,
        PREORDER,
        REFUND,
        PAYMENT
    }

    public enum TransactionStatusEnum
    {
        PENDING,
        SUCCESS,
        FAILED,
        CANCELLED
    }

    public enum PaymentPurposeEnum
    {
        WALLET_TOPUP,
        PREORDER_DEPOSIT,
        VIP_PURCHASE
    }

    public enum ReviewStatusEnum
    {
        PENDING,
        APPROVED,
        REJECTED,
        HIDDEN
    }

    public enum ReportStatusEnum
    {
        PENDING,
        APPROVED,
        REJECTED,
        DISMISSED
    }

    public enum ReportTargetTypeEnum
    {
        USER,
        ROOM,
        RENTAL,
        REVIEW,
        BOOKING
    }

    public enum QueueStatusEnum
    {
        OPEN,
        IN_PROGRESS,
        RESOLVED,
        ESCALATED,
        EXPIRED
    }

    public enum MatchStatusEnum
    {
        PENDING,
        ACCEPTED,
        REJECTED,
        BLOCKED
    }

    public enum BlogPostStatusEnum
    {
        DRAFT,
        PUBLISHED,
        ARCHIVED
    }
}
