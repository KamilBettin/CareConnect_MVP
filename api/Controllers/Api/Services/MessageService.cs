using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CareConnect_MVP.Data;
using CareConnect_MVP.Models;
using CareConnect_MVP.DTOs;
using Microsoft.EntityFrameworkCore;
using Microsoft.AspNetCore.Authorization.Infrastructure;

namespace CareConnect_MVP.Services
{
    public class MessageService : IMessageService
    {
        private readonly CareConnectContext _db;

        public MessageService(CareConnectContext db)
        {
            _db = db;
        }

        public async Task<List<MessageDto>> GetMessagesForUserAsync(int userId)
        {
            var messages = await _db.Messages
                .Include(m => m.Sender)
                .Include(m => m.Receiver)
                .Where(m => m.SenderUserId == userId || m.ReceiverUserId == userId)
                .OrderByDescending(m => m.SentAt)
                .ToListAsync();

            return messages.Select(m => new MessageDto
            {
                MessageId = m.MessageId,
                ParentMessageId = m.ParentMessageId,
                Subject = m.Subject,
                Body = m.Body,
                SentAt = m.SentAt,
                SenderName = m.Sender?.FullName ?? m.SenderName ?? string.Empty,
                SenderUserId = m.SenderUserId,
                SenderRole = m.Sender?.Role,
                SenderEmail = m.Sender?.Email,
                ReceiverName = m.Receiver?.FullName ?? string.Empty,
                IsSentByMe = m.SenderUserId == userId,
                IsSeen = m.IsSeen
            }).ToList();
        }

        public async Task<MessageDto> SendMessageFromClientToAdminAsync(int senderUserId, SendMessageRequest req)
        {
            var admin = await _db.Users.FirstOrDefaultAsync(u => u.Role == "Admin");
            if (admin == null) throw new Exception("No admin user found.");

            var sender = await _db.Users.FindAsync(senderUserId);
            if (sender == null) throw new Exception("Sender not found.");

            var msg = new Message
            {
                Subject = req.Subject,
                Body = req.Body,
                SentAt = DateTime.UtcNow,
                SenderUserId = senderUserId,
                ReceiverUserId = admin.UserId,
                ParentMessageId = null,
                IsSeen = false
            };

            _db.Messages.Add(msg);
            await _db.SaveChangesAsync();

            return new MessageDto
            {
                MessageId = msg.MessageId,
                ParentMessageId = msg.ParentMessageId,
                Subject = msg.Subject,
                Body = msg.Body,
                SentAt = msg.SentAt,
                SenderName = sender.FullName,
                ReceiverName = admin.FullName,
                IsSentByMe = true,
                IsSeen = msg.IsSeen
            };
        }

        public async Task<MessageDto> ReplyToMessageAsync(int parentMessageId, string body, int adminUserId)
        {
            var parent = await _db.Messages
                .Include(m => m.Sender)
                .Include(m => m.Receiver)
                .FirstOrDefaultAsync(m => m.MessageId == parentMessageId);

            if (parent == null)
                throw new Exception("Parent message not found.");

            var admin = await _db.Users.FindAsync(adminUserId)
                        ?? throw new Exception("Admin user not found.");

            var receiverUserId = parent.SenderUserId;
            var receiver = await _db.Users.FindAsync(receiverUserId)
                        ?? throw new Exception("Receiver user not found.");

            var reply = new Message
            {
                ParentMessageId = parentMessageId,
                Subject = $"RE: {parent.Subject}",
                Body = body,
                SentAt = DateTime.UtcNow,
                SenderUserId = adminUserId,
                ReceiverUserId = receiverUserId,
                IsSeen = false
            };

            _db.Messages.Add(reply);
            await _db.SaveChangesAsync();

            return new MessageDto
            {
                MessageId = reply.MessageId,
                ParentMessageId = reply.ParentMessageId,
                Subject = reply.Subject,
                Body = reply.Body,
                SentAt = reply.SentAt,
                SenderName = admin.FullName,
                ReceiverName = receiver.FullName,
                IsSentByMe = true,
                IsSeen = reply.IsSeen
            };
        }

        public async Task<List<MessageDto>> GetMessagesForAdminAsync(int adminUserId)
        {
            // Example: all messages where admin is receiver
            var messages = await _db.Messages
                .Include(m => m.Sender)
                .Include(m => m.Receiver)
                .Where(m => m.ReceiverUserId == adminUserId)
                .OrderByDescending(m => m.SentAt)
                .ToListAsync();

            return messages.Select(m => new MessageDto
            {
                MessageId = m.MessageId,
                ParentMessageId = m.ParentMessageId, 
                Subject = m.Subject,
                Body = m.Body,
                SentAt = m.SentAt,
                SenderName = m.Sender?.FullName ?? m.SenderName ?? string.Empty,
                ReceiverName = m.Receiver?.FullName ?? string.Empty,
                IsSentByMe = m.SenderUserId == adminUserId,
                IsSeen = m.IsSeen
            }).ToList();
        }

        public async Task DeleteMessageAsync(int messageId, int userId)
        {
            var msg = await _db.Messages.FirstOrDefaultAsync(m => m.MessageId == messageId && (m.SenderUserId == userId || m.ReceiverUserId == userId));
            if (msg == null) throw new Exception("Message not found or access denied.");

            _db.Messages.Remove(msg);
            await _db.SaveChangesAsync();
        }

        public async Task MarkMessageAsSeenAsync(int messageId, int userId)
        {
            var msg = await _db.Messages.FirstOrDefaultAsync(m =>
                m.MessageId == messageId && (m.ReceiverUserId == userId || m.SenderUserId == userId));
            if (msg == null) throw new Exception("Message not found or access denied.");
            msg.IsSeen = true;
            await _db.SaveChangesAsync();
        }

        // Any admin sees all client-admin conversations
        public async Task<List<MessageDto>> GetAllClientMessagesAsync()
        {
            // Get all admin IDs
            var adminIds = await _db.Users
                .Where(u => u.Role == "Admin")
                .Select(u => u.UserId)
                .ToListAsync();

            // Return any message where either side is an admin
            var messages = await _db.Messages
                .Include(m => m.Sender)
                .Include(m => m.Receiver)
                .Where(m => adminIds.Contains(m.SenderUserId) || adminIds.Contains(m.ReceiverUserId))
                .OrderByDescending(m => m.SentAt)
                .ToListAsync();

            // For an admin-wide feed, mark admin-authored as "sent by me" for styling;
            // the UI shouldn’t rely on this being relative to the current admin.
            return messages.Select(m => new MessageDto
            {
                MessageId = m.MessageId,
                ParentMessageId = m.ParentMessageId,
                Subject = m.Subject,
                Body = m.Body,
                SentAt = m.SentAt,
                SenderName = m.Sender?.FullName ?? m.SenderName ?? string.Empty,
                ReceiverName = m.Receiver?.FullName ?? string.Empty,
                IsSentByMe = m.Sender?.Role == "Admin",
                IsSeen = m.IsSeen
            }).ToList();
        }
    }
}