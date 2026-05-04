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
	[Authorize] // any authenticated user;client, caregiver, admin
        public class ProfileController : ControllerBase
        {
            private readonly IUserProfileService _svc;

            public ProfileController(IUserProfileService svc)
            {
                _svc = svc;
            }


            [HttpGet]
            public async Task<ActionResult<UserProfileDto>> Get()
            {
                var uid = User.GetUserIdOrThrow();
                var dto = await _svc.GetAsync(uid);
                if (dto == null) return NotFound();
                return Ok(dto);
            }

            [HttpPut]
            public async Task<ActionResult<UserProfileDto>> Update([FromBody] UpdateUserProfileRequest body)
            {
                var uid = User.GetUserIdOrThrow();
                var result = await _svc.UpdateAsync(uid, body);
                if (result.error != null) return BadRequest(new { error = result.error });
                return Ok(result.dto);
            }

            [Authorize(Roles = "Admin")]
            [HttpGet("{id}")]
            public async Task<ActionResult<UserProfileDto>> GetById(int id)
            {
                var dto = await _svc.GetAsync(id);
                if (dto == null) return NotFound();
                return Ok(dto);
            }

            [Authorize(Roles = "Admin")]
            [HttpPut("{id}")]
            public async Task<ActionResult<UserProfileDto>> UpdateById(int id, [FromBody] UpdateUserProfileRequest body)
            {
                var result = await _svc.UpdateAsync(id, body);
                if (result.error != null) return BadRequest(new { error = result.error });
                return Ok(result.dto);
            }
        }
    }
