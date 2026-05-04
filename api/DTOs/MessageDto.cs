using System;
using System.ComponentModel.DataAnnotations;
using System.Xml.Serialization;
namespace CareConnect_MVP.DTOs
{
    public class MessageDto
    {
        public int MessageId { get; set; }
        public string Subject { get; set; } = string.Empty;

        [Required, StringLength(2000)]
        public string Body { get; set; } = string.Empty;
        public DateTime SentAt { get; set; }
        public string SenderName { get; set; } = string.Empty;
        public string ReceiverName { get; set; } = string.Empty;
        public bool IsSentByMe { get; set; }
        public int? ParentMessageId { get; set; }
        public bool IsSeen { get; set; }
        public int SenderUserId { get; set; }
        public string? SenderRole { get; set; }   // e.g., "Admin" or "Client"
        public string? SenderEmail { get; set; }  // to show/email-filter
    }

    public class SendMessageRequest
    {
        [Required, StringLength(100, MinimumLength = 3)]
        public string Subject { get; set; } = string.Empty;
        [Required, StringLength(1000, MinimumLength = 3)]
        public string Body { get; set; } = string.Empty;
    }
    public class MessageReplyDto
    {
        [Range(1, int.MaxValue, ErrorMessage = "ParentMessageId must be a positive integer.")]
        public int ParentMessageId { get; set; }

        [Required(ErrorMessage = "Reply body is required.")]
        [StringLength(1000, MinimumLength = 3, ErrorMessage = "Reply must be between 3 and 1000 characters.")]
        public string Body { get; set; } = string.Empty;
    }
    public class MarkSeenRequest
    {

        [Range(1, int.MaxValue, ErrorMessage = "MessageId must be a positive integer.")]
        public int MessageId { get; set; }
    }
}
