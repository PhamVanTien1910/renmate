using DotnetBoilerplate.Application.Repositories;
using DotnetBoilerplate.Domain.Entities;
using DotnetBoilerplate.Domain.Enums;
using DotnetBoilerplate.Domain.Specifications.Wallets;

namespace DotnetBoilerplate.Application.Services.Wallets
{
    /// <summary>Wallet balance helpers shared by wallet, VIP and finance services. Callers save changes.</summary>
    public static class WalletOperations
    {
        public const string RefTypePaymentOrder = "PAYMENT_ORDER";
        public const string RefTypeWithdrawal = "WALLET_WITHDRAWAL";

        /// <summary>Loads the user's wallet, or adds a new empty one to the context.</summary>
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

        /// <summary>
        /// Credits a wallet with a SUCCESS REFUND transaction.
        /// <paramref name="refundForTxnId"/> links the refund to the wallet transaction it reverses, when there is one.
        /// </summary>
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
    }
}
