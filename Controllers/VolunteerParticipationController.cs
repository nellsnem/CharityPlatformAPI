using CharityPlatformAPI.DTOs;
using CharityPlatformAPI.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace CharityPlatformAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class VolunteerParticipationController : ControllerBase
    {
        private readonly CharityContext _context;

        public VolunteerParticipationController(CharityContext context)
        {
            _context = context;
        }

        // СТВОРИТИ УЧАСТЬ ВОЛОНТЕРА
        [HttpPost]
        public async Task<ActionResult> CreateParticipation(ParticipationCreateDTO dto)
        {
            var volunteer = await _context.Volunteers.FindAsync(dto.VolunteerId);
            if (volunteer == null)
            {
                return NotFound(new { message = "Волонтера не знайдено." });
            }

            if (volunteer.Status != null && volunteer.Status.ToLower() == "заблокований")
            {
                return BadRequest(new { message = "Ваш обліковий запис волонтера заблоковано назавжди." });
            }

            bool alreadyJoined = await _context.VolunteerParticipations
                .AnyAsync(p => p.EventId == dto.EventId && p.VolunteerId == dto.VolunteerId);
            if (alreadyJoined)
            {
                return BadRequest(new { message = "Ви вже зареєстровані на цей захід." });
            }

            var newParticipation = new VolunteerParticipation
            {
                EventId = dto.EventId,
                VolunteerId = dto.VolunteerId,
                EmployeeId = dto.EmployeeId,
                StatusPresence = "зареєстровано",
                HoursWorked = 0
            };

            _context.VolunteerParticipations.Add(newParticipation);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Волонтера успішно зареєстровано на захід!" });
        }

        // ЗНАЙТИ ВСІ ЗАПИСИ
        [HttpGet]
        public async Task<ActionResult> GetAllParticipations()
        {
            var list = await _context.VolunteerParticipations
                .Select(x => new ParticipationResponseDTO
                {
                    ParticipationId = x.ParticipationId,
                    EventId = x.EventId,
                    VolunteerId = x.VolunteerId,
                    EmployeeId = x.EmployeeId,
                    StatusPresence = x.StatusPresence,
                    HoursWorked = x.HoursWorked
                }).ToListAsync();

            return Ok(list);
        }

        // ЗНАЙТИ УЧАСТЬ ЗА АЙДІ
        [HttpGet("{id}")]
        public async Task<ActionResult> GetParticipationById(int id)
        {
            var p = await _context.VolunteerParticipations.FindAsync(id);

            if (p == null)
            {
                return NotFound(new { message = "Запис про участь не знайдено." });
            }

            var responseDto = new ParticipationResponseDTO
            {
                ParticipationId = p.ParticipationId,
                EventId = p.EventId,
                VolunteerId = p.VolunteerId,
                EmployeeId = p.EmployeeId,
                StatusPresence = p.StatusPresence,
                HoursWorked = p.HoursWorked
            };

            return Ok(responseDto);
        }

        // ЗНАЙТИ ВОЛОНТЕРІВ ЗА АЙДІ ЗАХОДУ
        [HttpGet("event/{eventId}")]
        public async Task<ActionResult> GetParticipationsByEventId(int eventId)
        {
            var participations = await _context.VolunteerParticipations
                .Where(p => p.EventId == eventId)
                .Select(x => new ParticipationResponseDTO
                {
                    ParticipationId = x.ParticipationId,
                    EventId = x.EventId,
                    VolunteerId = x.VolunteerId,
                    EmployeeId = x.EmployeeId,
                    StatusPresence = x.StatusPresence,
                    HoursWorked = x.HoursWorked
                }).ToListAsync();

            if (participations.Count == 0)
            {
                return NotFound(new { message = "На цей захід ще не зареєстровано жодного волонтера." });
            }

            return Ok(participations);
        }

        // ОНОВИТИ СТАТУС, ГОДИНИ ТА ПЕРЕРАХУВАТИ РЕЙТИНГ ВОЛОНТЕРА
        [HttpPut("{id}")]
        public async Task<ActionResult> UpdateParticipation(int id, ParticipationUpdateDTO dto)
        {
            var p = await _context.VolunteerParticipations.FindAsync(id);
            if (p == null)
            {
                return NotFound(new { message = "Запис про участь не знайдено." });
            }

            p.StatusPresence = dto.StatusPresence;
            // Якщо волонтер не прийшов або лише зареєстрований — години обнуляємо
            p.HoursWorked = dto.StatusPresence == "був присутній" ? (dto.HoursWorked ?? 0) : 0;

            // Фіксуємо ID координатора, який проставив відмітку
            if (dto.EmployeeId.HasValue)
            {
                p.EmployeeId = dto.EmployeeId.Value;
            }

            await _context.SaveChangesAsync();

            // Перераховуємо загальний рейтинг волонтера на основі всіх його годин
            decimal newRating = 0;
            var volunteer = await _context.Volunteers.FindAsync(p.VolunteerId);
            if (volunteer != null)
            {
                var totalHours = await _context.VolunteerParticipations
                    .Where(vp => vp.VolunteerId == p.VolunteerId && vp.StatusPresence == "був присутній")
                    .SumAsync(vp => vp.HoursWorked ?? 0);

                // Захист від переповнення numeric(4, 2) у PostgreSQL (макс. 99.99)
                volunteer.Rating = Math.Min(totalHours, 99.99m);
                newRating = volunteer.Rating.Value;

                await _context.SaveChangesAsync();
            }

            return Ok(new
            {
                message = $"Дані збережено! Оновлений рейтинг волонтера №{p.VolunteerId}: {newRating}",
                newRating = newRating
            });


        }

        // СКАСУВАТИ РЕЄСТРАЦІЮ ВОЛОНТЕРА НА ЗАХІД
        [HttpDelete("{id}")]
        public async Task<ActionResult> DeleteParticipation(int id)
        {
            var participation = await _context.VolunteerParticipations.FindAsync(id);

            if (participation == null)
            {
                return NotFound(new { message = "Запис про реєстрацію не знайдено." });
            }

            var ev = await _context.Events.FindAsync(participation.EventId);
            if (ev != null)
            {
                var project = await _context.Projects.FindAsync(ev.ProjectId);
                if (project?.Status != null && project.Status.ToLower() == "завершено")
                {
                    return BadRequest(new { message = "Неможливо скасувати реєстрацію: проєкт уже завершено." });
                }
            }

            if (participation.StatusPresence != null &&
                participation.StatusPresence.ToLower() != "зареєстровано")
            {
                return BadRequest(new { message = "Неможливо скасувати запис, оскільки координатор уже зафіксував вашу присутність." });
            }

            _context.VolunteerParticipations.Remove(participation);
            await _context.SaveChangesAsync();

            return Ok(new { message = "Реєстрацію скасовано, місце звільнено." });
        }
    }
}