using CharityPlatformAPI.DTOs;
using CharityPlatformAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CharityPlatformAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class EventController : ControllerBase
    {
        private readonly CharityContext _context;

        public EventController(CharityContext context)
        {
            _context = context;
        }

        // СТВОРИТИ ЗАХІД 
        [HttpPost]
        public async Task<ActionResult> CreateEvent(EventCreateDTO dto)
        {

            var project = await _context.Projects.FindAsync(dto.ProjectId);
            if (project == null)
            {
                return NotFound(new { message = "Проєкт не знайдено." });
            }

            bool hasPendingContracts = await _context.Contracts
                .AnyAsync(c => c.ProjectId == dto.ProjectId && c.Status == "чинний");

            if (hasPendingContracts)
            {
                return BadRequest(new { message = "Неможливо створити захід! По цьому проєкту є незавершені закупівлі. Дочекайтеся виконання всіх договорів (статус 'виконано')." });
            }

            var newEvent = new Event
            {
                ProjectId = dto.ProjectId,
                EmployeeId = dto.EmployeeId,
                Title = dto.Title,
                EventDate = dto.EventDate.ToUniversalTime(),
                Location = dto.Location,
                Description = dto.Description
            };

            _context.Events.Add(newEvent);
            if (project.Status == "зібрано" || project.Status == "активний")
            {
                project.Status = "захід";
            }
            await _context.SaveChangesAsync();

            return Ok(new { message = "Захід успішно створено! Товар в наявності, статус проєкту змінено на 'захід'." });
        }

        // ЗНАЙТИ ВСІ ЗАХОДИ
        [HttpGet]
        public async Task<ActionResult> GetAllEvents()
        {
            var list = await _context.Events
                .Include(e => e.Project) 
                .Select(x => new EventResponseDTO
                {
                    EventId = x.EventId,
                    ProjectId = x.ProjectId,
                    EmployeeId = x.EmployeeId,
                    Title = x.Title,
                    EventDate = x.EventDate,
                    Location = x.Location,
                    Description = x.Description,
                    ProjectStatus = x.Project != null ? x.Project.Status : null
                }).ToListAsync();

            return Ok(list);
        }

        // ЗНАЙТИ ЗАХІД ЗА АЙДІ
        [HttpGet("{id}")]
        public async Task<ActionResult> GetEventById(int id)
        {
            var ev = await _context.Events
                .Include(e => e.Project)
                .FirstOrDefaultAsync(e => e.EventId == id);

            if (ev == null)
            {
                return NotFound(new { message = "Захід з таким ID не знайдено." });
            }

            var responseDto = new EventResponseDTO
            {
                EventId = ev.EventId,
                ProjectId = ev.ProjectId,
                EmployeeId = ev.EmployeeId,
                Title = ev.Title,
                EventDate = ev.EventDate,
                Location = ev.Location,
                Description = ev.Description,
                ProjectStatus = ev.Project != null ? ev.Project.Status : null
            };

            return Ok(responseDto);
        }

        // ЗНАЙТИ ЗАХОДИ ЗА АЙДІ ПРОЄКТУ
        [HttpGet("project/{projectId}")]
        public async Task<ActionResult> GetEventsByProjectId(int projectId)
        {
            var events = await _context.Events
                .Include(e => e.Project) 
                .Where(e => e.ProjectId == projectId)
                .Select(x => new EventResponseDTO
                {
                    EventId = x.EventId,
                    ProjectId = x.ProjectId,
                    EmployeeId = x.EmployeeId,
                    Title = x.Title,
                    EventDate = x.EventDate,
                    Location = x.Location,
                    Description = x.Description,
                    ProjectStatus = x.Project != null ? x.Project.Status : null
                }).ToListAsync();

            if (events.Count == 0)
            {
                return NotFound(new { message = "Заходів для цього проєкту не знайдено." });
            }

            return Ok(events);
        }

        // ОНОВИТИ ЗАХІД (назву, час, місце або опис)
        [HttpPut("{id}")]
        public async Task<ActionResult> UpdateEvent(int id, EventUpdateDTO dto)
        {
            var ev = await _context.Events.FindAsync(id);
            if (ev == null)
            {
                return NotFound(new { message = "Захід з таким ID не знайдено." });
            }

            ev.Title = dto.Title;
            ev.EventDate = dto.EventDate.ToUniversalTime();
            ev.Location = dto.Location;
            ev.Description = dto.Description;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Дані заходу успішно оновлено!" });
        }
        // ЗАВЕРШИТИ ПРОЄКТ
        [HttpPut("project/{projectId}/complete")]
        public async Task<ActionResult> CompleteProject(int projectId)
        {
            var project = await _context.Projects.FindAsync(projectId);
            if (project == null)
            {
                return NotFound(new { message = "Проєкт не знайдено." });
            }

            var today = DateOnly.FromDateTime(DateTime.Now);
            if (project.StartDate.HasValue && today < project.StartDate.Value)
            {
                today = project.StartDate.Value;
            }

            project.Status = "завершено";
            project.EndDate = today;

            await _context.SaveChangesAsync();
            return Ok(new { message = $"Проєкт №{projectId} успішно завершено ({today:dd.MM.yyyy})!" });
        }  
    }
}