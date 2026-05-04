using System.Collections.Generic;
using System.Threading.Tasks;
using CareConnect_MVP.DTOs;

namespace CareConnect_MVP.Services
{
    public interface IMessageService
    {
        /// <summary>
        /// Gets all messages (sent or received) for a user.
        /// </summary>
        Task<List<MessageDto>> GetMessagesForUserAsync(int userId);

        /// <summary>
        /// Sends a message from a client user to the admin.
        /// </summary>
        Task<MessageDto> SendMessageFromClientToAdminAsync(int senderUserId, SendMessageRequest req);

        /// <summary>
        /// Admin replies to a client message.
        /// </summary>
        Task<MessageDto> ReplyToMessageAsync(int parentMessageId, string body, int adminUserId);

        /// <summary>
        /// Gets all messages sent to the admin (for admin inbox).
        /// </summary>
        Task<List<MessageDto>> GetMessagesForAdminAsync(int adminUserId);

        /// <summary>
        /// Deletes a message by its ID.
        /// </summary>
        Task DeleteMessageAsync(int messageId, int userId);
        Task MarkMessageAsSeenAsync(int messageId, int userId);

        /// <summary>
        /// Returns all client-originated messages (and admin replies) visible to any admin.
        /// </summary>
        Task<List<MessageDto>> GetAllClientMessagesAsync();
    }
}