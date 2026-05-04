using System.Collections.Generic;
using System.Threading.Tasks;
using CareConnect_MVP.Models;

namespace CareConnect_MVP.DAL
{
    public interface IMessageRepository
    {
        Task AddMessageAsync(Message message);
        Task<List<Message>> GetMessagesBySenderIdAsync(int senderId);
        Task DeleteMessageAsync(int messageId);

    }
}