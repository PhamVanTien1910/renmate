using System.Globalization;
using DotnetBoilerplate.Application.Dtos;
using DotnetBoilerplate.Domain.Entities;

namespace DotnetBoilerplate.Application.Mapper
{
    /// <summary>Entity → DTO mappings for wallet, VIP and admin finance services.</summary>
    public static class FinanceDtoMapper
    {
        /// <summary>Money as an invariant decimal string (admin pages declare these fields as strings).</summary>
        public static string ToMoneyString(this decimal amount)
        {
            return amount.ToString("0.##", CultureInfo.InvariantCulture);
        }

        public static AdminWalletUserDto? ToAdminWalletUserDto(this User? user)
        {
            if (user == null) return null;
            return new AdminWalletUserDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                AvatarUrl = user.AvatarUrl,
                Role = user.Role.ToString(),
                Status = user.Status.ToString()
            };
        }

        public static AdminWalletItemDto ToAdminWalletItemDto(this Wallet wallet)
        {
            return new AdminWalletItemDto
            {
                Id = wallet.Id,
                UserId = wallet.UserId,
                Balance = wallet.Balance.ToMoneyString(),
                CreatedAt = wallet.CreatedAt,
                User = wallet.User.ToAdminWalletUserDto()
            };
        }

        public static AdminWalletRefDto ToAdminWalletRefDto(this Wallet wallet)
        {
            return new AdminWalletRefDto
            {
                Id = wallet.Id,
                Balance = wallet.Balance.ToMoneyString(),
                User = wallet.User.ToAdminWalletUserDto()
            };
        }

        public static AdminWalletTransactionDto ToAdminWalletTransactionDto(this WalletTransaction t)
        {
            return new AdminWalletTransactionDto
            {
                Id = t.Id,
                WalletId = t.WalletId,
                TransactionType = t.TransactionType.ToString(),
                Status = t.Status.ToString(),
                Amount = t.Amount.ToMoneyString(),
                Description = t.Description,
                CreatedAt = t.CreatedAt,
                PayosOrderCode = null,
                PaidAt = null,
                RefType = t.RefType,
                RefId = t.RefId
            };
        }

        public static PendingWithdrawalItemDto ToPendingWithdrawalItemDto(this WalletTransaction t, DateTime now, int slaHours, decimal priorityThreshold)
        {
            var waitingHours = WaitingHours(t.CreatedAt, now);
            return new PendingWithdrawalItemDto
            {
                Id = t.Id,
                WalletId = t.WalletId,
                Amount = t.Amount.ToMoneyString(),
                Status = t.Status.ToString(),
                TransactionType = t.TransactionType.ToString(),
                Description = t.Description,
                CreatedAt = t.CreatedAt,
                WaitingHours = waitingHours,
                Priority = t.Amount >= priorityThreshold ? "HIGH" : "NORMAL",
                IsOverdue = waitingHours >= slaHours,
                Wallet = new AdminWalletRefDto
                {
                    Id = t.WalletId,
                    Balance = (t.Wallet?.Balance ?? 0m).ToMoneyString()
                },
                User = t.Wallet?.User.ToAdminWalletUserDto()
            };
        }

        public static BatchWithdrawalActionItemDto ToBatchActionItemDto(this WalletTransaction t)
        {
            return new BatchWithdrawalActionItemDto
            {
                TransactionId = t.Id,
                WalletId = t.WalletId,
                Amount = t.Amount.ToMoneyString()
            };
        }

        public static VipPackageDto ToVipPackageDto(this VipPackage p)
        {
            return new VipPackageDto
            {
                Id = p.Id,
                Name = p.Name,
                Description = p.Description,
                DurationDays = p.DurationDays,
                Price = p.Price,
                TargetRole = p.TargetRole.ToString(),
                IsActive = p.IsActive,
                CreatedAt = p.CreatedAt
            };
        }

        public static VipPurchaseHistoryDto ToVipPurchaseHistoryDto(this UserVipPurchase p)
        {
            return new VipPurchaseHistoryDto
            {
                Id = p.Id,
                PackageName = p.Package?.Name ?? "Gói VIP",
                DurationDays = p.Package?.DurationDays ?? (int)Math.Round((p.EndDate - p.StartDate).TotalDays),
                TargetRole = p.Package?.TargetRole.ToString(),
                StartDate = p.StartDate,
                EndDate = p.EndDate,
                PricePaid = p.PricePaid,
                CreatedAt = p.CreatedAt
            };
        }

        public static AdminVipUserDto? ToAdminVipUserDto(this User? user)
        {
            if (user == null) return null;
            return new AdminVipUserDto
            {
                Id = user.Id,
                FullName = user.FullName,
                Email = user.Email,
                Phone = user.Phone,
                Role = user.Role.ToString(),
                IsVip = user.IsVip,
                VipExpiresAt = user.VipExpiresAt
            };
        }

        public static AdminVipPurchaseDto ToAdminVipPurchaseDto(this PaymentOrder order, VipPackage? package, WalletTransaction? refundTx)
        {
            return new AdminVipPurchaseDto
            {
                Id = order.Id,
                OrderCode = order.OrderCode,
                UserId = order.UserId,
                Amount = order.Amount,
                Status = order.Status.ToString(),
                Purpose = order.Purpose.ToString(),
                PackageId = order.RefId,
                Package = package?.ToVipPackageDto(),
                Refund = new VipRefundInfoDto
                {
                    Status = order.RefundStatus,
                    Amount = order.RefundAmount,
                    Reason = order.RefundReason,
                    RequestedBy = order.RefundRequestedBy,
                    RequestedAt = refundTx?.CreatedAt,
                    CompletedAt = refundTx?.Status == Domain.Enums.TransactionStatusEnum.SUCCESS ? refundTx.CreatedAt : null,
                    RefundTxnRef = refundTx?.Id.ToString(),
                    RefundTransactionNo = refundTx?.Id.ToString()
                },
                CreatedAt = order.CreatedAt,
                UpdatedAt = order.UpdatedAt,
                User = order.User.ToAdminVipUserDto()
            };
        }

        public static PendingOrderUserDto ToPendingOrderUserDto(this User? user)
        {
            return new PendingOrderUserDto
            {
                Id = user?.Id,
                FullName = user?.FullName,
                Email = user?.Email,
                Phone = user?.Phone
            };
        }

        public static PendingOrderItemDto ToPendingOrderItemDto(this PaymentOrder o, DateTime now)
        {
            var waitingHours = WaitingHours(o.CreatedAt, now);
            return new PendingOrderItemDto
            {
                Id = o.Id,
                Source = "PAYMENT_ORDER",
                Purpose = o.Purpose.ToString(),
                Status = o.Status.ToString(),
                Amount = o.Amount,
                CreatedAt = o.CreatedAt,
                WaitingHours = waitingHours,
                AgingBucket = AgingBucket(o.CreatedAt, now),
                OrderCode = o.OrderCode,
                RefType = o.RefType,
                RefId = o.RefId,
                Description = null,
                User = o.User.ToPendingOrderUserDto()
            };
        }

        public static PendingOrderItemDto ToPendingOrderItemDto(this WalletTransaction t, DateTime now)
        {
            return new PendingOrderItemDto
            {
                Id = t.Id,
                Source = "WALLET_TRANSACTION",
                Purpose = "WITHDRAWAL",
                Status = t.Status.ToString(),
                Amount = t.Amount,
                CreatedAt = t.CreatedAt,
                WaitingHours = WaitingHours(t.CreatedAt, now),
                AgingBucket = AgingBucket(t.CreatedAt, now),
                OrderCode = null,
                RefType = t.RefType,
                RefId = t.RefId,
                WalletId = t.WalletId,
                Description = t.Description,
                User = t.Wallet?.User.ToPendingOrderUserDto() ?? new PendingOrderUserDto()
            };
        }

        public static ReconciliationOrderDto ToReconciliationOrderDto(this PaymentOrder o)
        {
            return new ReconciliationOrderDto
            {
                Id = o.Id,
                OrderCode = o.OrderCode,
                Amount = o.Amount.ToMoneyString(),
                Status = o.Status.ToString(),
                Purpose = o.Purpose.ToString(),
                RefType = o.RefType,
                RefId = o.RefId,
                CreatedAt = o.CreatedAt,
                UpdatedAt = o.UpdatedAt
            };
        }

        public static ReconciliationPreorderDto ToReconciliationPreorderDto(this Preorder p)
        {
            return new ReconciliationPreorderDto
            {
                Id = p.Id,
                UserId = p.UserId,
                RoomId = p.RoomId,
                Status = p.Status.ToString(),
                PaymentStatus = p.PaymentStatus.ToString(),
                RefundStatus = p.RefundStatus.ToString(),
                DepositAmount = p.DepositAmount.ToMoneyString(),
                CreatedAt = p.CreatedAt
            };
        }

        public static double WaitingHours(DateTime createdAt, DateTime now)
        {
            return Math.Round(Math.Max(0, (now - createdAt).TotalHours), 1);
        }

        public static string AgingBucket(DateTime createdAt, DateTime now)
        {
            var age = now - createdAt;
            if (age < TimeSpan.FromMinutes(30)) return "LT_30M";
            if (age < TimeSpan.FromHours(2)) return "FROM_30M_TO_2H";
            if (age < TimeSpan.FromHours(24)) return "FROM_2H_TO_24H";
            return "GE_24H";
        }
    }
}
