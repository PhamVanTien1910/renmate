using RentMate.Application.Repositories;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications.Finance;
using RentMate.Domain.Specifications.Wallets;

namespace RentMate.Application.Services.Wallets
{
    // Wallet balance helpers shared by wallet, VIP and finance services. Callers save changes.
    public static class WalletOperations
    {
        public const string RefTypePaymentOrder = "PAYMENT_ORDER";
        public const string RefTypeWithdrawal = "WALLET_WITHDRAWAL";
        public const string RefTypeLandlordPreorder = "LANDLORD_PREORDER";
        public const int DefaultCommissionRateBps = 500;

        // Loads the user's wallet, or adds a new empty one to the context.
        public static async Task<(Wallet Wallet, bool IsNew)> GetOrCreateWalletAsync(this IWalletRepository walletRepository, Guid userId)
        {
            var wallet = await walletRepository.FristOrDefaultAsync(new WalletByUserSpecification(userId));
            if (wallet != null) return (wallet, false);

            wallet = new Wallet
            {
                Id = Guid.NewGuid(),
                UserId = userId,
                Balance = 0m,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            await walletRepository.AddAsync(wallet);
            return (wallet, true);
        }

        // Credits a wallet with a REFUND transaction, linked to the reversed transaction if any.
        public static async Task<WalletTransaction> CreditRefundAsync(
            IWalletRepository walletRepository,
            IWalletTransactionRepository transactionRepository,
            Guid userId,
            decimal amount,
            string description,
            string? refType,
            Guid? refId,
            Guid? refundForTxnId = null)
        {
            var (wallet, isNew) = await walletRepository.GetOrCreateWalletAsync(userId);
            wallet.Balance += amount;
            wallet.UpdatedAt = DateTime.UtcNow;
            if (!isNew)
            {
                walletRepository.Update(wallet);
            }

            var tx = new WalletTransaction
            {
                Id = Guid.NewGuid(),
                WalletId = wallet.Id,
                TransactionType = TransactionTypeEnum.REFUND,
                Amount = amount,
                Status = TransactionStatusEnum.SUCCESS,
                Description = description,
                RefType = refType,
                RefId = refId,
                RefundForTxnId = refundForTxnId,
                CreatedAt = DateTime.UtcNow
            };
            await transactionRepository.AddAsync(tx);
            return tx;
        }

        /// <summary>
        /// Idempotently credits the landlord's wallet (net of platform fee) and records the
        /// corresponding wallet transaction and platform ledger entry for a paid preorder.
        /// </summary>
        public static async Task<bool> CreditLandlordPreorderAsync(
            IWalletRepository walletRepository,
            IWalletTransactionRepository transactionRepository,
            IPlatformLedgerEntryRepository platformLedgerRepository,
            Preorder preorder,
            Guid landlordId,
            string? roomName)
        {
            if (preorder.PaymentStatus != PreorderPaymentEnum.PAID || preorder.DepositAmount <= 0)
            {
                return false;
            }

            if (preorder.PayoutAt != null)
            {
                return false;
            }

            var alreadyCredited = await transactionRepository.ExistsAsync(
                new WalletTransactionByRefSpecification(RefTypeLandlordPreorder, new[] { preorder.Id }));
            if (alreadyCredited)
            {
                return false;
            }

            var rateBps = preorder.CommissionRateBps > 0 ? preorder.CommissionRateBps : DefaultCommissionRateBps;
            var platformFee = Math.Round(preorder.DepositAmount * rateBps / 10000m, 0, MidpointRounding.AwayFromZero);
            var landlordPayout = preorder.DepositAmount - platformFee;

            preorder.CommissionRateBps = rateBps;
            preorder.PlatformFeeAmount = platformFee;
            preorder.LandlordPayoutAmount = landlordPayout;
            preorder.PayoutAt = DateTime.UtcNow;

            var (landlordWallet, isNew) = await walletRepository.GetOrCreateWalletAsync(landlordId);
            landlordWallet.Balance += landlordPayout;
            landlordWallet.UpdatedAt = DateTime.UtcNow;
            if (!isNew)
            {
                walletRepository.Update(landlordWallet);
            }

            var label = string.IsNullOrWhiteSpace(roomName) ? "phòng trọ" : $"phòng {roomName}";
            var feePct = (rateBps / 100m).ToString("0.##");
            await transactionRepository.AddAsync(new WalletTransaction
            {
                Id = Guid.NewGuid(),
                WalletId = landlordWallet.Id,
                TransactionType = TransactionTypeEnum.PREORDER,
                Amount = landlordPayout,
                Status = TransactionStatusEnum.SUCCESS,
                Description = $"Nhận tiền đặt cọc {label} (đã trừ {feePct}% phí nền tảng)",
                RefType = RefTypeLandlordPreorder,
                RefId = preorder.Id,
                CreatedAt = DateTime.UtcNow
            });

            if (platformFee > 0)
            {
                var feeRecorded = await platformLedgerRepository.ExistsAsync(
                    new PlatformLedgerByRefSpecification("PLATFORM_FEE", "PREORDER", new[] { preorder.Id }));
                if (!feeRecorded)
                {
                    await platformLedgerRepository.AddAsync(new PlatformLedgerEntry
                    {
                        Id = Guid.NewGuid(),
                        EntryType = "PLATFORM_FEE",
                        Amount = platformFee,
                        RefType = "PREORDER",
                        RefId = preorder.Id,
                        CreatedBy = preorder.UserId,
                        CreatedAt = DateTime.UtcNow
                    });
                }
            }

            return true;
        }
    }
}
