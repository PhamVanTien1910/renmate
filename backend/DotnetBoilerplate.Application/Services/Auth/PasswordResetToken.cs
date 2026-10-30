using DotnetBoilerplate.Domain.Entities;
using Microsoft.Extensions.Configuration;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;

namespace DotnetBoilerplate.Application.Services.Auth
{
    // Stateless reset token: a short-lived JWT signed with a key derived from JwtSettings:Secret, so it can't be
    // swapped with an access token. It embeds a password-hash fingerprint, so it stops working once used.
    public static class PasswordResetToken
    {
        public static readonly TimeSpan Lifetime = TimeSpan.FromMinutes(15);

        private const string Purpose = "password-reset";
        private const string Issuer = "rentmate";
        private const string Audience = "rentmate-password-reset";
        private const string UserIdClaim = "uid";
        private const string FingerprintClaim = "pwd";

        private static readonly JwtSecurityTokenHandler Handler = new() { MapInboundClaims = false };

        public static (string Token, DateTime ExpiresAt) Create(User user, IConfiguration configuration)
        {
            var expiresAt = DateTime.UtcNow.Add(Lifetime);
            var descriptor = new SecurityTokenDescriptor
            {
                Subject = new ClaimsIdentity(new[]
                {
                    new Claim(UserIdClaim, user.Id.ToString()),
                    new Claim(FingerprintClaim, Fingerprint(user.PasswordHash)),
                    new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString("N"))
                }),
                Issuer = Issuer,
                Audience = Audience,
                NotBefore = DateTime.UtcNow,
                Expires = expiresAt,
                SigningCredentials = new SigningCredentials(GetKey(configuration), SecurityAlgorithms.HmacSha256)
            };
            return (Handler.WriteToken(Handler.CreateToken(descriptor)), expiresAt);
        }

        // User id from a valid, unexpired token; null otherwise. Check the fingerprint with MatchesPassword.
        public static (Guid UserId, string Fingerprint)? Read(string token, IConfiguration configuration)
        {
            if (string.IsNullOrWhiteSpace(token)) return null;
            try
            {
                var principal = Handler.ValidateToken(token, new TokenValidationParameters
                {
                    ValidateIssuerSigningKey = true,
                    IssuerSigningKey = GetKey(configuration),
                    ValidateIssuer = true,
                    ValidIssuer = Issuer,
                    ValidateAudience = true,
                    ValidAudience = Audience,
                    ValidateLifetime = true,
                    ClockSkew = TimeSpan.FromSeconds(30)
                }, out _);

                var uid = principal.FindFirst(UserIdClaim)?.Value;
                var fp = principal.FindFirst(FingerprintClaim)?.Value;
                if (!Guid.TryParse(uid, out var userId) || string.IsNullOrEmpty(fp)) return null;
                return (userId, fp);
            }
            catch (Exception)
            {
                return null;
            }
        }

        public static bool MatchesPassword(string fingerprint, string passwordHash)
        {
            var expected = Encoding.ASCII.GetBytes(Fingerprint(passwordHash));
            var actual = Encoding.ASCII.GetBytes(fingerprint);
            return CryptographicOperations.FixedTimeEquals(expected, actual);
        }

        private static string Fingerprint(string passwordHash)
        {
            var hash = SHA256.HashData(Encoding.UTF8.GetBytes(passwordHash ?? ""));
            return Convert.ToHexString(hash, 0, 12).ToLowerInvariant();
        }

        private static SymmetricSecurityKey GetKey(IConfiguration configuration)
        {
            var secret = configuration.GetSection("JwtSettings:Secret")?.Value ?? "secret";
            var derived = HMACSHA256.HashData(Encoding.UTF8.GetBytes(secret), Encoding.UTF8.GetBytes(Purpose));
            return new SymmetricSecurityKey(derived);
        }
    }
}
