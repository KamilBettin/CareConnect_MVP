using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Security.Cryptography;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text;

namespace CareConnect_MVP.Models
{
    
    public class Message
    {
        public int MessageId { get; set; }

        public int SenderUserId { get; set; } // Just store the sender's ID
        public int ReceiverUserId { get; set; }
        
        public string Subject { get; set; } = string.Empty;
        public string Body { get; set; } = string.Empty;
        public DateTime SentAt { get; set; }
        public string SenderName { get; set; } = string.Empty;

        // Navigationsfelt
        [ForeignKey("SenderUserId")]
        public User? Sender { get; set; }

        [ForeignKey("ReceiverUserId")]
        public User? Receiver { get; set; }

        // Reply to message
        public int? ParentMessageId { get; set; } // null if original message, set if reply

        public bool IsSeen { get; set; } = false;
    }
}