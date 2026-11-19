using AutoMapper;
using BCrypt.Net;
using RentMate.Application.Dtos;
using RentMate.Application.Exceptions;
using RentMate.Application.Repositories;
using RentMate.Application.Services.CurrentUser;
using RentMate.Application.Utils;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Payloads;
using RentMate.Domain.Specifications.Users;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using System.Text;
using Google.Apis.Auth;
using System.Net.Http.Headers;
using System.Net.Http.Json;

namespace RentMate.Application.Services.Auth
{
    public class AuthService : IAuthService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly IUserRepository _userRepository;
        private readonly IConfiguration _configuration;
        private readonly ICurrentUserService _currentUserService;
        private readonly ILogger<AuthService> _logger;

        private const string ForgotPasswordMessage = "Nếu email tồn tại trong hệ thống, hướng dẫn đặt lại mật khẩu đã được gửi. Vui lòng kiểm tra hộp thư.";

        public AuthService(
            IUnitOfWork unitOfWork,
            IConfiguration configuration,
            IUserRepository userRepository,
            ICurrentUserService currentUserService,
            ILogger<AuthService> logger)
        {
            _unitOfWork = unitOfWork;
            _userRepository = userRepository;
            _configuration = configuration;
            _currentUserService = currentUserService;
            _logger = logger;
        }

        public async Task<AuthResponseDto> LoginUserAsync(LoginRequestDto dto)
        {
            var email = (dto.Email ?? "").Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(email))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Email không được để trống.");
            }

            var user = await _userRepository.FristOrDefaultAsync(new UserEmailSpecification(email));
            if (user == null || !BCrypt.Net.BCrypt.Verify(dto.Password, user.PasswordHash))
            {
                throw new CustomExceptions(StatusCodes.Status401Unauthorized, ErrorCodeEnums.IncorrectEmailOrPassword, "Sai email hoặc mật khẩu.");
            }

            if (user.Status == UserStatusEnum.BANNED || user.Status == UserStatusEnum.SUSPENDED)
            {
                throw new CustomExceptions(StatusCodes.Status403Forbidden, ErrorCodeEnums.AccountBanned, "Tài khoản của bạn đang bị tạm khóa.");
            }

            var tokenPayload = JwtUtil.GennerateAccessToken(user, _configuration);
            return new AuthResponseDto
            {
                Success = true,
                Message = "Đăng nhập thành công",
                AccessToken = tokenPayload.Access ?? "",
                User = MapToUserResponse(user)
            };
        }

        public async Task<AuthResponseDto> RegisterUserAsync(RegisterRequestDto dto)
        {
            var email = (dto.Email ?? "").Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(email))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Email không được để trống.");
            }

            if (string.IsNullOrWhiteSpace(dto.Password))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Mật khẩu không được để trống.");
            }

            if (await _userRepository.ExistsAsync(new UserEmailSpecification(email)))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.EmailAlreadyExists, "Email này đã được sử dụng. Vui lòng đăng nhập hoặc chọn email khác.");
            }

            var role = UserRoleEnum.TENANT;
            if (!string.IsNullOrWhiteSpace(dto.Role) && dto.Role.Trim().Equals("LANDLORD", StringComparison.OrdinalIgnoreCase))
            {
                role = UserRoleEnum.LANDLORD;
            }

            var user = new User
            {
                Id = Guid.NewGuid(),
                Email = email,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.Password),
                FullName = string.IsNullOrWhiteSpace(dto.FullName) ? email.Split('@')[0] : dto.FullName.Trim(),
                Phone = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim(),
                Role = role,
                Status = UserStatusEnum.ACTIVE,
                Gender = "OTHER",
                IsVip = false,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _userRepository.AddAsync(user);
            await _unitOfWork.SaveChangesAsync();

            var tokenPayload = JwtUtil.GennerateAccessToken(user, _configuration);
            return new AuthResponseDto
            {
                Success = true,
                Message = "Đăng ký tài khoản thành công",
                AccessToken = tokenPayload.Access ?? "",
                User = MapToUserResponse(user)
            };
        }

        public async Task<AuthResponseDto> RegisterOAuthAsync(RegisterRequestDto dto)
        {
            string? email = dto.Email;
            string? fullName = dto.FullName;
            string? avatarUrl = dto.AvatarUrl;

            // 1. If Google ID Token is provided, verify it cryptographically with Google
            if (!string.IsNullOrWhiteSpace(dto.IdToken))
            {
                try
                {
                    var settings = new GoogleJsonWebSignature.ValidationSettings();
                    var clientId = _configuration["Authentication:Google:ClientId"]
                                   ?? _configuration["Google:ClientId"]
                                   ?? _configuration["VITE_GOOGLE_CLIENT_ID"];
                    if (!string.IsNullOrWhiteSpace(clientId))
                    {
                        settings.Audience = new[] { clientId };
                    }

                    var payload = await GoogleJsonWebSignature.ValidateAsync(dto.IdToken, settings);
                    email = payload.Email;
                    fullName = string.IsNullOrWhiteSpace(fullName) ? payload.Name : fullName;
                    avatarUrl = string.IsNullOrWhiteSpace(avatarUrl) ? payload.Picture : avatarUrl;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Google ID token validation failed");
                    throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Mã xác thực Google ID Token không hợp lệ hoặc đã hết hạn.");
                }
            }
            // 2. If Google Access Token is provided, fetch profile from Google userinfo API
            else if (!string.IsNullOrWhiteSpace(dto.AccessToken))
            {
                try
                {
                    using var http = new HttpClient();
                    http.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", dto.AccessToken);
                    var googleRes = await http.GetAsync("https://www.googleapis.com/oauth2/v3/userinfo");
                    if (!googleRes.IsSuccessStatusCode)
                    {
                        throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Google Access Token không hợp lệ.");
                    }

                    var googleInfo = await googleRes.Content.ReadFromJsonAsync<GoogleUserInfoResponse>();
                    if (googleInfo != null && !string.IsNullOrWhiteSpace(googleInfo.Email))
                    {
                        email = googleInfo.Email;
                        fullName = string.IsNullOrWhiteSpace(fullName) ? googleInfo.Name : fullName;
                        avatarUrl = string.IsNullOrWhiteSpace(avatarUrl) ? googleInfo.Picture : avatarUrl;
                    }
                }
                catch (CustomExceptions)
                {
                    throw;
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to fetch userinfo with Google Access Token");
                    throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Không thể xác thực tài khoản với Google.");
                }
            }

            var normalizedEmail = (email ?? "").Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(normalizedEmail))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Email không được để trống.");
            }

            var user = await _userRepository.FristOrDefaultAsync(new UserEmailSpecification(normalizedEmail));
            if (user != null)
            {
                if (string.IsNullOrWhiteSpace(user.AvatarUrl) && !string.IsNullOrWhiteSpace(avatarUrl))
                {
                    user.AvatarUrl = avatarUrl.Trim();
                    await _unitOfWork.SaveChangesAsync();
                }

                var tokenPayload = JwtUtil.GennerateAccessToken(user, _configuration);
                return new AuthResponseDto
                {
                    Success = true,
                    Message = "Đăng nhập Google thành công",
                    AccessToken = tokenPayload.Access ?? "",
                    User = MapToUserResponse(user)
                };
            }

            var role = UserRoleEnum.TENANT;
            if (!string.IsNullOrWhiteSpace(dto.Role) && dto.Role.Trim().Equals("LANDLORD", StringComparison.OrdinalIgnoreCase))
            {
                role = UserRoleEnum.LANDLORD;
            }

            var generatedPassword = Guid.NewGuid().ToString("N") + "!Aa1";
            user = new User
            {
                Id = Guid.NewGuid(),
                Email = normalizedEmail,
                PasswordHash = BCrypt.Net.BCrypt.HashPassword(generatedPassword),
                FullName = string.IsNullOrWhiteSpace(fullName) ? normalizedEmail.Split('@')[0] : fullName.Trim(),
                Phone = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim(),
                AvatarUrl = string.IsNullOrWhiteSpace(avatarUrl) ? null : avatarUrl.Trim(),
                Role = role,
                Status = UserStatusEnum.ACTIVE,
                Gender = "OTHER",
                IsVip = false,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };

            await _userRepository.AddAsync(user);
            await _unitOfWork.SaveChangesAsync();

            var token = JwtUtil.GennerateAccessToken(user, _configuration);
            return new AuthResponseDto
            {
                Success = true,
                Message = "Đăng ký tài khoản thành công",
                AccessToken = token.Access ?? "",
                User = MapToUserResponse(user)
            };
        }

        public async Task<AuthResponseDto> RefreshTokenAsync()
        {
            var uid = _currentUserService.CurrentUserId;
            if (!uid.HasValue)
            {
                throw new CustomExceptions(StatusCodes.Status401Unauthorized, ErrorCodeEnums.NotLogedIn, "Chưa đăng nhập.");
            }

            var user = await _userRepository.GetByIdAsync(uid.Value);
            if (user == null)
            {
                throw new CustomExceptions(StatusCodes.Status404NotFound, ErrorCodeEnums.NotFound, "Không tìm thấy người dùng.");
            }

            var token = JwtUtil.GennerateAccessToken(user, _configuration);
            return new AuthResponseDto
            {
                Success = true,
                Message = "Làm mới phiên làm việc thành công",
                AccessToken = token.Access ?? "",
                User = MapToUserResponse(user)
            };
        }

        public async Task<UserResponseDto> GetProfileAsync(Guid? userId = null)
        {
            var uid = userId ?? _currentUserService.CurrentUserId;
            if (!uid.HasValue)
            {
                throw new CustomExceptions(StatusCodes.Status401Unauthorized, ErrorCodeEnums.NotLogedIn, "Chưa đăng nhập.");
            }

            var user = await _userRepository.GetByIdAsync(uid.Value);
            if (user == null)
            {
                throw new CustomExceptions(StatusCodes.Status404NotFound, ErrorCodeEnums.NotFound, "Không tìm thấy thông tin người dùng.");
            }

            return MapToUserResponse(user);
        }

        public async Task<UserResponseDto> UpdateProfileAsync(UpdateProfileDto dto, Guid? userId = null)
        {
            var uid = userId ?? _currentUserService.CurrentUserId;
            if (!uid.HasValue)
            {
                throw new CustomExceptions(StatusCodes.Status401Unauthorized, ErrorCodeEnums.NotLogedIn, "Chưa đăng nhập.");
            }

            var user = await _userRepository.GetByIdAsync(uid.Value);
            if (user == null)
            {
                throw new CustomExceptions(StatusCodes.Status404NotFound, ErrorCodeEnums.NotFound, "Không tìm thấy người dùng.");
            }

            if (!string.IsNullOrWhiteSpace(dto.FullName))
                user.FullName = dto.FullName.Trim();

            if (dto.Phone != null)
                user.Phone = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim();

            if (dto.AvatarUrl != null)
                user.AvatarUrl = string.IsNullOrWhiteSpace(dto.AvatarUrl) ? null : dto.AvatarUrl.Trim();

            if (!string.IsNullOrWhiteSpace(dto.Gender))
                user.Gender = dto.Gender.Trim();

            if (dto.BirthYear.HasValue)
                user.BirthYear = dto.BirthYear.Value;

            user.UpdatedAt = DateTime.UtcNow;
            _userRepository.Update(user);
            await _unitOfWork.SaveChangesAsync();

            return MapToUserResponse(user);
        }

        public async Task<bool> ChangePasswordAsync(ChangePasswordRequestDto dto, Guid? userId = null)
        {
            var uid = userId ?? _currentUserService.CurrentUserId;
            if (!uid.HasValue)
            {
                throw new CustomExceptions(StatusCodes.Status401Unauthorized, ErrorCodeEnums.NotLogedIn, "Chưa đăng nhập.");
            }

            var user = await _userRepository.GetByIdAsync(uid.Value);
            if (user == null)
            {
                throw new CustomExceptions(StatusCodes.Status404NotFound, ErrorCodeEnums.NotFound, "Không tìm thấy người dùng.");
            }

            if (!BCrypt.Net.BCrypt.Verify(dto.CurrentPassword, user.PasswordHash))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidPassword, "Mật khẩu hiện tại không chính xác.");
            }

            if (string.IsNullOrWhiteSpace(dto.NewPassword) || dto.NewPassword.Length < 6)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidPassword, "Mật khẩu mới phải có tối thiểu 6 ký tự.");
            }

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(dto.NewPassword);
            user.UpdatedAt = DateTime.UtcNow;
            _userRepository.Update(user);
            await _unitOfWork.SaveChangesAsync();

            return true;
        }

        public string SuggestPassword()
        {
            const string upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
            const string lower = "abcdefghijkmnpqrstuvwxyz";
            const string digits = "23456789";
            const string special = "!@#$%^&*";

            var sb = new StringBuilder();
            sb.Append(upper[RandomNumberGenerator.GetInt32(upper.Length)]);
            sb.Append(lower[RandomNumberGenerator.GetInt32(lower.Length)]);
            sb.Append(digits[RandomNumberGenerator.GetInt32(digits.Length)]);
            sb.Append(special[RandomNumberGenerator.GetInt32(special.Length)]);

            const string all = upper + lower + digits + special;
            for (int i = 0; i < 8; i++)
            {
                sb.Append(all[RandomNumberGenerator.GetInt32(all.Length)]);
            }

            // Shuffle
            var chars = sb.ToString().ToCharArray();
            for (int i = chars.Length - 1; i > 0; i--)
            {
                int j = RandomNumberGenerator.GetInt32(i + 1);
                (chars[i], chars[j]) = (chars[j], chars[i]);
            }

            return new string(chars);
        }

        public async Task<ApiResponse<PasswordResetDebugDto?>> ForgotPasswordAsync(ForgotPasswordRequestDto dto, bool includeResetLink)
        {
            var email = (dto.Email ?? "").Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(email))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Email không được để trống.");
            }

            // Same response whether or not the account exists (no user enumeration)
            var user = await _userRepository.FristOrDefaultAsync(new UserEmailSpecification(email));
            if (user == null || user.Status == UserStatusEnum.BANNED)
            {
                return ApiResponse<PasswordResetDebugDto?>.Ok(null, ForgotPasswordMessage);
            }

            var (token, expiresAt) = PasswordResetToken.Create(user, _configuration);
            var frontendUrl = (_configuration["App:FrontendUrl"] ?? _configuration["FrontendUrl"] ?? "http://localhost:5173").TrimEnd('/');
            var resetLink = $"{frontendUrl}/reset-password?token={Uri.EscapeDataString(token)}";

            // No email sender is configured in this backend: the link is logged instead
            _logger.LogInformation("Password reset requested for user {UserId}. Reset link (valid until {ExpiresAt:o}): {ResetLink}", user.Id, expiresAt, resetLink);

            var debug = includeResetLink ? new PasswordResetDebugDto { ResetLink = resetLink, ExpiresAt = expiresAt } : null;
            return ApiResponse<PasswordResetDebugDto?>.Ok(debug, ForgotPasswordMessage);
        }

        public async Task<ApiResponse<object?>> ResetPasswordAsync(ResetPasswordRequestDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Token))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Link đặt lại mật khẩu không hợp lệ hoặc thiếu.");
            }

            var newPassword = dto.NewPassword ?? "";
            if (newPassword.Length < 8 || !newPassword.Any(char.IsUpper) || !newPassword.Any(char.IsDigit) || newPassword.All(char.IsLetterOrDigit))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidPassword, "Mật khẩu cần ít nhất 8 ký tự, 1 chữ in hoa, 1 chữ số và 1 ký tự đặc biệt.");
            }
            if (newPassword != dto.ConfirmPassword)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidPassword, "Xác nhận mật khẩu không khớp.");
            }

            const string invalidTokenMessage = "Link đặt lại mật khẩu không hợp lệ hoặc đã hết hạn. Vui lòng yêu cầu link mới.";
            var claims = PasswordResetToken.Read(dto.Token, _configuration);
            if (claims == null)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, invalidTokenMessage);
            }

            var user = await _userRepository.GetByIdAsync(claims.Value.UserId);
            if (user == null || !PasswordResetToken.MatchesPassword(claims.Value.Fingerprint, user.PasswordHash))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, invalidTokenMessage);
            }

            user.PasswordHash = BCrypt.Net.BCrypt.HashPassword(newPassword);
            user.UpdatedAt = DateTime.UtcNow;
            _userRepository.Update(user);
            await _unitOfWork.SaveChangesAsync();

            return ApiResponse<object?>.Ok(null, "Đặt lại mật khẩu thành công. Vui lòng đăng nhập bằng mật khẩu mới.");
        }

        private static UserResponseDto MapToUserResponse(User user)
        {
            return new UserResponseDto
            {
                Id = user.Id,
                Email = user.Email,
                FullName = user.FullName,
                Phone = user.Phone,
                AvatarUrl = user.AvatarUrl,
                Gender = user.Gender,
                BirthYear = user.BirthYear,
                Role = user.Role.ToString(),
                Status = user.Status.ToString(),
                IsVip = user.IsVip,
                VipExpiresAt = user.VipExpiresAt,
                CreatedAt = user.CreatedAt
            };
        }

        // Legacy compatibility
        public async Task<TokenPayLoad> LoginAsync(TokenObtainPairDto tokenObtainPairDto)
        {
            var res = await LoginUserAsync(new LoginRequestDto
            {
                Email = tokenObtainPairDto.Email!,
                Password = tokenObtainPairDto.Password!
            });
            return new TokenPayLoad { Access = res.AccessToken };
        }

        public async Task<UserDto> RegisterAsync(RegistrationDto registrationDto)
        {
            var res = await RegisterUserAsync(new RegisterRequestDto
            {
                Email = registrationDto.Email!,
                FullName = registrationDto.FullName!,
                Password = registrationDto.Password!,
                ConfirmPassword = registrationDto.ConfirmPassword
            });
            return new UserDto
            {
                Id = res.User.Id.ToString(),
                FullName = res.User.FullName,
                Email = res.User.Email
            };
        }
    }

    public class GoogleUserInfoResponse
    {
        [System.Text.Json.Serialization.JsonPropertyName("email")]
        public string? Email { get; set; }

        [System.Text.Json.Serialization.JsonPropertyName("name")]
        public string? Name { get; set; }

        [System.Text.Json.Serialization.JsonPropertyName("picture")]
        public string? Picture { get; set; }

        [System.Text.Json.Serialization.JsonPropertyName("sub")]
        public string? Sub { get; set; }
    }
}
