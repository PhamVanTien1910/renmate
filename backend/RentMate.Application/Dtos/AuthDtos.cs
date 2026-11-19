using RentMate.Domain.Enums;
using System.Text.Json.Serialization;

namespace RentMate.Application.Dtos
{
    public class LoginRequestDto
    {
        public string Email { get; set; } = null!;
        public string Password { get; set; } = null!;
    }

    public class RegisterRequestDto
    {
        [JsonPropertyName("idToken")]
        public string? IdToken { get; set; }

        [JsonPropertyName("id_token")]
        public string? IdTokenSnakeCase { set { if (!string.IsNullOrEmpty(value)) IdToken = value; } }

        [JsonPropertyName("accessToken")]
        public string? AccessToken { get; set; }

        [JsonPropertyName("access_token")]
        public string? AccessTokenSnakeCase { set { if (!string.IsNullOrEmpty(value)) AccessToken = value; } }

        [JsonPropertyName("fullName")]
        public string? FullName { get; set; }

        [JsonPropertyName("full_name")]
        public string? FullNameSnakeCase { set { if (!string.IsNullOrEmpty(value)) FullName = value; } }

        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Password { get; set; }

        [JsonPropertyName("avatarUrl")]
        public string? AvatarUrl { get; set; }

        [JsonPropertyName("avatar_url")]
        public string? AvatarUrlSnakeCase { set { if (!string.IsNullOrEmpty(value)) AvatarUrl = value; } }

        [JsonPropertyName("confirmPassword")]
        public string? ConfirmPassword { get; set; }

        [JsonPropertyName("confirm_password")]
        public string? ConfirmPasswordSnakeCase { set { if (!string.IsNullOrEmpty(value)) ConfirmPassword = value; } }

        public string? Role { get; set; }
    }

    public class GoogleAuthRequestDto
    {
        [JsonPropertyName("idToken")]
        public string? IdToken { get; set; }

        [JsonPropertyName("id_token")]
        public string? IdTokenSnakeCase { set { if (!string.IsNullOrEmpty(value)) IdToken = value; } }

        [JsonPropertyName("accessToken")]
        public string? AccessToken { get; set; }

        [JsonPropertyName("access_token")]
        public string? AccessTokenSnakeCase { set { if (!string.IsNullOrEmpty(value)) AccessToken = value; } }

        public string? Email { get; set; }

        [JsonPropertyName("fullName")]
        public string? FullName { get; set; }

        [JsonPropertyName("full_name")]
        public string? FullNameSnakeCase { set { if (!string.IsNullOrEmpty(value)) FullName = value; } }

        [JsonPropertyName("avatarUrl")]
        public string? AvatarUrl { get; set; }

        [JsonPropertyName("avatar_url")]
        public string? AvatarUrlSnakeCase { set { if (!string.IsNullOrEmpty(value)) AvatarUrl = value; } }

        public string? Role { get; set; }
    }

    public class UserResponseDto
    {
        public Guid Id { get; set; }
        public string Email { get; set; } = null!;
        public string FullName { get; set; } = null!;
        public string? Phone { get; set; }
        public string? AvatarUrl { get; set; }
        public string Gender { get; set; } = "OTHER";
        public short? BirthYear { get; set; }
        public string Role { get; set; } = "TENANT";
        public string Status { get; set; } = "ACTIVE";
        public bool IsVip { get; set; }
        public DateTime? VipExpiresAt { get; set; }
        public DateTime CreatedAt { get; set; }

        // Snake_case aliases for frontend compatibility
        [JsonPropertyName("full_name")]
        public string full_name => FullName;

        [JsonPropertyName("avatar_url")]
        public string? avatar_url => AvatarUrl;

        [JsonPropertyName("birth_year")]
        public short? birth_year => BirthYear;

        [JsonPropertyName("is_vip")]
        public bool is_vip => IsVip;

        [JsonPropertyName("vip_expires_at")]
        public DateTime? vip_expires_at => VipExpiresAt;

        [JsonPropertyName("created_at")]
        public DateTime created_at => CreatedAt;
    }

    public class AuthResponseDto
    {
        public bool Success { get; set; } = true;
        public string Message { get; set; } = "Thành công";
        public string AccessToken { get; set; } = null!;
        public string Token => AccessToken;
        public UserResponseDto User { get; set; } = null!;
    }

    public class UpdateProfileDto
    {
        [JsonPropertyName("fullName")]
        public string? FullName { get; set; }

        [JsonPropertyName("full_name")]
        public string? FullNameSnake { set { if (!string.IsNullOrEmpty(value)) FullName = value; } }

        public string? Phone { get; set; }

        [JsonPropertyName("avatarUrl")]
        public string? AvatarUrl { get; set; }

        [JsonPropertyName("avatar_url")]
        public string? AvatarUrlSnake { set { if (!string.IsNullOrEmpty(value)) AvatarUrl = value; } }

        public string? Gender { get; set; }

        [JsonPropertyName("birthYear")]
        public short? BirthYear { get; set; }

        [JsonPropertyName("birth_year")]
        public short? BirthYearSnake { set { if (value.HasValue) BirthYear = value; } }
    }

    public class ChangePasswordRequestDto
    {
        [JsonPropertyName("currentPassword")]
        public string CurrentPassword { get; set; } = null!;

        [JsonPropertyName("current_password")]
        public string? CurrentPasswordSnake { set { if (!string.IsNullOrEmpty(value)) CurrentPassword = value; } }

        [JsonPropertyName("newPassword")]
        public string NewPassword { get; set; } = null!;

        [JsonPropertyName("new_password")]
        public string? NewPasswordSnake { set { if (!string.IsNullOrEmpty(value)) NewPassword = value; } }

        [JsonPropertyName("confirmNewPassword")]
        public string? ConfirmNewPassword { get; set; }

        [JsonPropertyName("confirm_new_password")]
        public string? ConfirmNewPasswordSnake { set { if (!string.IsNullOrEmpty(value)) ConfirmNewPassword = value; } }
    }
}
