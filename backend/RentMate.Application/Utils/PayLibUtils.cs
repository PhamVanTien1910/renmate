using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
using System.Threading.Tasks;

namespace RentMate.Application.Utils
{
    public class PayLibUtils
    {
        public const string DefaultProductionFrontendUrl = "https://renmate.vercel.app";

        public static String HmacSHA512(string key, String inputData)
        {
            var hash = new StringBuilder();
            byte[] keyBytes = Encoding.UTF8.GetBytes(key);
            byte[] inputBytes = Encoding.UTF8.GetBytes(inputData);
            using (var hmac = new HMACSHA512(keyBytes))
            {
                byte[] hashValue = hmac.ComputeHash(inputBytes);
                foreach (var theByte in hashValue)
                {
                    hash.Append(theByte.ToString("x2"));
                }
            }

            return hash.ToString();
        }
        public static string GetIpAddress(HttpContext httpContext)
        {
            string ipAddress = httpContext.Request.Headers["X-Forwarded-For"].FirstOrDefault();

            if (string.IsNullOrEmpty(ipAddress) || (ipAddress.ToLower() == "unknown") || ipAddress.Length > 45)
            {
                ipAddress = httpContext.Connection.RemoteIpAddress?.ToString();
            }

            return ipAddress;
        }

        /// <summary>
        /// Resolves the public backend VNPay callback URL, honoring explicit non-localhost overrides,
        /// configured App:BackendUrl, and reverse-proxy forwarded headers (Codespaces/Render).
        /// </summary>
        public static string GetVnpayCallbackUrl(HttpContext? httpContext, IConfiguration configuration, string? explicitReturnUrl = null)
        {
            var forwardedHost = httpContext?.Request.Headers["X-Forwarded-Host"].FirstOrDefault()?.Split(',')[0].Trim();
            var requestHost = !string.IsNullOrWhiteSpace(forwardedHost)
                ? forwardedHost
                : httpContext?.Request.Host.Value;
            var isLocalRequest = string.IsNullOrWhiteSpace(requestHost)
                || requestHost.StartsWith("localhost", StringComparison.OrdinalIgnoreCase)
                || requestHost.StartsWith("127.0.0.1", StringComparison.OrdinalIgnoreCase);

            if (!string.IsNullOrWhiteSpace(explicitReturnUrl)
                && Uri.TryCreate(explicitReturnUrl.Trim(), UriKind.Absolute, out var explicitUri))
            {
                var explicitIsLocal = explicitUri.Host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
                    || explicitUri.Host.Equals("127.0.0.1", StringComparison.OrdinalIgnoreCase);
                if (!explicitIsLocal || isLocalRequest)
                {
                    return explicitReturnUrl.Trim();
                }
            }

            var configuredBackend = configuration["App:BackendUrl"] ?? configuration["BackendUrl"];
            if (!string.IsNullOrWhiteSpace(configuredBackend))
            {
                return $"{configuredBackend.TrimEnd('/')}/vnpay/callback";
            }

            if (!string.IsNullOrWhiteSpace(requestHost))
            {
                var forwardedProto = httpContext?.Request.Headers["X-Forwarded-Proto"].FirstOrDefault()?.Split(',')[0].Trim();
                var scheme = !string.IsNullOrWhiteSpace(forwardedProto)
                    ? forwardedProto
                    : (httpContext?.Request.Scheme ?? "http");

                if (requestHost.Contains(".app.github.dev", StringComparison.OrdinalIgnoreCase)
                    || requestHost.Contains(".onrender.com", StringComparison.OrdinalIgnoreCase))
                {
                    scheme = "https";
                }

                return $"{scheme}://{requestHost}/vnpay/callback";
            }

            return "http://localhost:5283/vnpay/callback";
        }

        /// <summary>
        /// Resolves the frontend base URL used for post-payment redirects.
        /// </summary>
        public static string GetFrontendBaseUrl(HttpContext? httpContext, IConfiguration configuration)
        {
            var configured = configuration["App:FrontendUrl"] ?? configuration["FrontendUrl"];
            if (!string.IsNullOrWhiteSpace(configured))
            {
                return configured.TrimEnd('/');
            }

            var host = httpContext?.Request.Headers["X-Forwarded-Host"].FirstOrDefault()?.Split(',')[0].Trim()
                ?? httpContext?.Request.Host.Value
                ?? string.Empty;

            if (host.StartsWith("localhost", StringComparison.OrdinalIgnoreCase)
                || host.StartsWith("127.0.0.1", StringComparison.OrdinalIgnoreCase))
            {
                return "http://localhost:5173";
            }

            return DefaultProductionFrontendUrl;
        }
    }
}
