using RentMate.Application.Dtos;
using RentMate.Application.Exceptions;
using RentMate.Application.Mapper;
using RentMate.Application.Repositories;
using RentMate.Application.Services.CurrentUser;
using RentMate.Domain.Entities;
using RentMate.Domain.Enums;
using RentMate.Domain.Specifications;
using RentMate.Domain.Specifications.Messages;
using Microsoft.AspNetCore.Http;
using System.Globalization;

namespace RentMate.Application.Services.Messages
{
    public class MessageService : IMessageService
    {
        private const int DefaultThreadLimit = 50;
        private const int MaxThreadLimit = 100;
        private const int MaxContentLength = 5000;
        private const string TextType = "TEXT";
        private const string SentStatus = "SENT";

        private readonly IUnitOfWork _unitOfWork;
        private readonly IMessageRepository _messageRepository;
        private readonly IUserRepository _userRepository;
        private readonly ICurrentUserService _currentUserService;
        private readonly IChatRealtimeNotifier _chatRealtimeNotifier;

        public MessageService(
            IUnitOfWork unitOfWork,
            IMessageRepository messageRepository,
            IUserRepository userRepository,
            ICurrentUserService currentUserService,
            IChatRealtimeNotifier chatRealtimeNotifier)
        {
            _unitOfWork = unitOfWork;
            _messageRepository = messageRepository;
            _userRepository = userRepository;
            _currentUserService = currentUserService;
            _chatRealtimeNotifier = chatRealtimeNotifier;
        }

        public async Task<ApiResponse<ChatMessageDto>> SendMessageAsync(SendMessageDto dto)
        {
            var userId = _currentUserService.UserId;
            var content = dto.Content?.Trim();

            if (dto.ReceiverId == null || dto.ReceiverId == Guid.Empty)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Thiếu người nhận tin nhắn");
            }
            if (string.IsNullOrEmpty(content))
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Nội dung tin nhắn không được để trống");
            }
            if (content.Length > MaxContentLength)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, $"Tin nhắn không được vượt quá {MaxContentLength} ký tự");
            }

            var receiverId = dto.ReceiverId.Value;
            if (receiverId == userId)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Không thể gửi tin nhắn cho chính mình");
            }

            var receiver = await _userRepository.GetByIdAsync(receiverId)
                ?? throw new NotFoundExceptions("Không tìm thấy người nhận");
            if (receiver.Status == UserStatusEnum.BANNED)
            {
                throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Không thể gửi tin nhắn cho tài khoản đã bị khóa");
            }

            var sender = await _userRepository.GetByIdAsync(userId)
                ?? throw new NotFoundExceptions("Không tìm thấy người dùng");

            var message = new Message
            {
                Id = Guid.NewGuid(),
                SenderId = userId,
                ReceiverId = receiverId,
                Content = content,
                MessageType = TextType,
                Status = SentStatus,
                CreatedAt = DateTime.UtcNow
            };

            await _messageRepository.AddAsync(message);
            await _unitOfWork.SaveChangesAsync();

            var senderDto = message.ToChatMessageDto(userId, sender);
            var receiverDto = message.ToChatMessageDto(receiverId, sender);
            try
            {
                await _chatRealtimeNotifier.NotifyNewMessageAsync(userId, receiverId, senderDto, receiverDto);
            }
            catch
            {
                // Realtime push failure must not fail a persisted message.
            }

            return ApiResponse<ChatMessageDto>.Ok(senderDto, "Gửi tin nhắn thành công");
        }

        public async Task<ApiResponse<List<ConversationItemDto>>> GetConversationsAsync()
        {
            var userId = _currentUserService.UserId;

            var latestMessages = await _messageRepository.GetLatestPerConversationAsync(userId);
            if (latestMessages.Count == 0)
            {
                return ApiResponse<List<ConversationItemDto>>.Ok(new List<ConversationItemDto>());
            }

            var unreadBySender = await _messageRepository.CountUnreadBySenderAsync(userId);
            var peerIds = latestMessages.Select(m => PeerOf(m, userId)).ToList();
            var peers = (await _userRepository.ToListAsync(new UserIdInSpecification(peerIds)))
                .ToDictionary(u => u.Id);

            var conversations = latestMessages
                .Where(m => peers.ContainsKey(PeerOf(m, userId)))
                .Select(m =>
                {
                    var peerId = PeerOf(m, userId);
                    return new ConversationItemDto
                    {
                        Peer = peers[peerId].ToChatPeerDto(),
                        LastMessage = m.ToChatLastMessageDto(userId),
                        UnreadCount = unreadBySender.GetValueOrDefault(peerId)
                    };
                })
                .ToList();

            return ApiResponse<List<ConversationItemDto>>.Ok(conversations);
        }

        public async Task<ApiResponse<ChatThreadDto>> GetThreadAsync(Guid peerId, int limit, string? before)
        {
            var userId = _currentUserService.UserId;
            limit = limit <= 0 ? DefaultThreadLimit : Math.Min(limit, MaxThreadLimit);

            var peer = await _userRepository.GetByIdAsync(peerId)
                ?? throw new NotFoundExceptions("Không tìm thấy người dùng");

            Specification<Message> spec = new MessageBetweenUsersSpecification(userId, peerId);
            if (!string.IsNullOrWhiteSpace(before))
            {
                if (!DateTime.TryParse(before, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var beforeUtc))
                {
                    throw new CustomExceptions(StatusCodes.Status400BadRequest, ErrorCodeEnums.InvalidInput, "Tham số 'before' không hợp lệ");
                }
                spec = spec.And(new MessageCreatedBeforeSpecification(beforeUtc));
            }

            // Fetch one extra row to know whether older messages exist
            var newestFirst = await _messageRepository.ToListAsync(
                spec,
                orderBy: q => q.OrderByDescending(m => m.CreatedAt),
                page: 1,
                size: limit + 1);

            var hasMore = newestFirst.Count > limit;
            var page = newestFirst.Take(limit).OrderBy(m => m.CreatedAt).ToList();

            // Opening the thread marks the peer's messages to me as read
            var markedRead = await _messageRepository.MarkAsReadAsync(peerId, userId);
            if (markedRead > 0)
            {
                foreach (var m in page.Where(m => m.SenderId == peerId && m.ReceiverId == userId))
                {
                    m.Status = "READ";
                }

                try
                {
                    await _chatRealtimeNotifier.NotifyMessagesReadAsync(userId, peerId);
                }
                catch
                {
                }
            }

            var me = await _userRepository.GetByIdAsync(userId);
            var messages = page
                .Select(m => m.ToChatMessageDto(userId, m.SenderId == userId ? me : peer))
                .ToList();

            var thread = new ChatThreadDto
            {
                Peer = peer.ToChatPeerDto(),
                Messages = messages,
                HasMore = hasMore,
                NextCursor = hasMore && page.Count > 0
                    ? DateTime.SpecifyKind(page[0].CreatedAt, DateTimeKind.Utc).ToString("o", CultureInfo.InvariantCulture)
                    : null
            };

            return ApiResponse<ChatThreadDto>.Ok(thread);
        }

        public async Task<int> MarkThreadReadAsync(Guid readerId, Guid peerId)
        {
            if (readerId == Guid.Empty || peerId == Guid.Empty || readerId == peerId)
            {
                return 0;
            }

            var markedRead = await _messageRepository.MarkAsReadAsync(peerId, readerId);
            if (markedRead > 0)
            {
                try
                {
                    await _chatRealtimeNotifier.NotifyMessagesReadAsync(readerId, peerId);
                }
                catch
                {
                }
            }

            return markedRead;
        }

        private static Guid PeerOf(Message message, Guid userId)
        {
            return message.SenderId == userId ? message.ReceiverId : message.SenderId;
        }
    }
}
