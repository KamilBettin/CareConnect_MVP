using System;
using System.Security.Claims;
using System.Threading.Tasks;
using CareConnect_MVP.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CareConnect_MVP.DTOs;
using CareConnect_MVP.Extensions;

namespace CareConnect_MVP.Controllers.Api
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Client,Admin")]
    public class MessageApiController : ControllerBase
    {
        private readonly IMessageService _svc;

        public MessageApiController(IMessageService svc)
        {
            _svc = svc;
        }

        // Client and Admin can list their own messages
        [HttpGet]
        public async Task<IActionResult> GetMessages()
        {
            try
            {
                if (User.IsInRole("Admin"))
                {
                    // Fetch all client messages (threads or full messages based on your domain logic)
                    var allMessages = await _svc.GetAllClientMessagesAsync();
                    return Ok(allMessages);
                }

                var userId = User.GetUserIdOrThrow();
                var userMessages = await _svc.GetMessagesForUserAsync(userId);
                return Ok(userMessages);
            }
            catch (Exception ex)
            {
                // Use ProblemDetails for standardized error responses
                return Problem(
                    title: "Failed to fetch messages",
                    detail: ex.Message,
                    statusCode: StatusCodes.Status500InternalServerError
                );
            }
        }
        

        // POST Client sends message to Admin
        [HttpPost("send")]
        [Authorize(Roles = "Client")]
        public async Task<ActionResult> SendMessage([FromBody] SendMessageRequest req)
        {
            // Normalize inputs (defense-in-depth)
            req.Subject = (req.Subject ?? string.Empty).Trim(); 
            req.Body = (req.Body ?? string.Empty).Trim();
            // Re-check ModelState after trimming
            if (!ModelState.IsValid || string.IsNullOrWhiteSpace(req?.Subject) || string.IsNullOrWhiteSpace(req?.Body))
                return BadRequest(new ValidationProblemDetails {
                    Title = "Validation error",
                    Detail = "Subject and Body are required.",
                    Status = 400
                });
            var uid = User.GetUserIdOrThrow();
            var msg = await _svc.SendMessageFromClientToAdminAsync(uid, req);
            return Ok(msg);
        }

        // POST Admin replies to client message
        [HttpPost("reply")]
        [Authorize(Roles = "Admin")]
        public async Task<IActionResult> Reply([FromBody] MessageReplyDto req)
        {
            // Normalize input
            req.Body = (req.Body ?? string.Empty).Trim();
            // Re-check ModelState after trimming
            if (!ModelState.IsValid || string.IsNullOrWhiteSpace(req.Body))
            {
                return BadRequest(new ValidationProblemDetails(ModelState)
                {
                    Title = "Validation error",
                    Detail = "Invalid reply request.",
                    Status = 400
                });
            }

            var adminId = User.GetUserIdOrThrow();
            var msg = await _svc.ReplyToMessageAsync(req.ParentMessageId, req.Body, adminId);
            return Ok(msg);
        }


        // POST Mark message seen (sender or receiver may do it)
        [HttpPost("markSeen")]
        [Authorize(Roles ="Client,Admin")]
        public async Task<IActionResult> MarkSeen([FromBody] MarkSeenRequest req)
        {
           
        if (!ModelState.IsValid)
        {
            return BadRequest(new ValidationProblemDetails(ModelState)
            {
                Title = "Validation error",
                Detail = "Invalid mark-seen request.",
                Status = 400
            });
        }
            var uid = User.GetUserIdOrThrow();
            await _svc.MarkMessageAsSeenAsync(req.MessageId, uid);
            return NoContent();
        }

        // GET /api/MessageApi/diagnostics
        [HttpGet("diagnostics")]
        [Authorize(Roles ="Client,Admin")]
        public ActionResult Diagnostics()
        {
            var uid = User.GetUserIdOrThrow();
            return Ok(new { userId = uid });
        }
    }
}