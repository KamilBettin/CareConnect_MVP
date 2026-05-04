using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CareConnect_MVP.Data;
using CareConnect_MVP.Models;
using Microsoft.EntityFrameworkCore;

namespace CareConnect_MVP.DAL
{
    public class MessageRepository : IMessageRepository
    {
        private readonly CareConnectContext _context;
        private readonly ILogger<MessageRepository> _logger;

        public MessageRepository(CareConnectContext context, ILogger<MessageRepository> logger)
        {
            _context = context;
            _logger = logger;
        }

        public async Task AddMessageAsync(Message message)
        {
            // Guard: basic server-side validation for required fields
            if (message == null || message.SenderUserId <= 0 || message.ReceiverUserId <= 0 || string.IsNullOrWhiteSpace(message.Body))
            {
                _logger.LogWarning("Invalid message payload");
                throw new ArgumentException("Invalid message payload");
            }

            await _context.Messages.AddAsync(message);
            await _context.SaveChangesAsync();
            _logger.LogInformation("Message created: MessageId={MessageId}, Sender={Sender}, Receiver={Receiver}",
                message.MessageId, message.SenderUserId, message.ReceiverUserId);
        }

        public async Task<List<Message>> GetMessagesBySenderIdAsync(int senderId)
        {
            if (senderId <= 0)
            {
                _logger.LogWarning("Invalid senderId: {SenderId}", senderId);
                throw new ArgumentException("Invalid senderId");
            }

            return await _context.Messages
                .Where(m => m.SenderUserId == senderId)
                .OrderByDescending(m => m.SentAt)
                .ToListAsync();
        }

        public async Task DeleteMessageAsync(int messageId)
        {
            if (messageId <= 0)
            {
                _logger.LogWarning("Invalid messageId: {MessageId}", messageId);
                throw new ArgumentException("Invalid messageId");
            }

            var message = await _context.Messages.FindAsync(messageId);
            if (message == null)
            {
                _logger.LogWarning("Message not found for deletion: {MessageId}", messageId);
                throw new KeyNotFoundException($"Message with ID {messageId} not found.");
            }

            _context.Messages.Remove(message);
            await _context.SaveChangesAsync();
            _logger.LogInformation("Message deleted: {MessageId}", messageId);
        }
    }
}