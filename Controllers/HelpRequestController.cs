using CharityPlatformAPI.DTOs;
using CharityPlatformAPI.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Xml;

namespace CharityPlatformAPI.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class HelpRequestController : ControllerBase
    {
        private readonly CharityContext _context;
        public HelpRequestController(CharityContext context)
        {
            _context = context;
        }

        //Створює новий запис
        [HttpPost]
        public async Task<ActionResult> CreateHelpRequest(HelpRequestCreateDTO dto)
        {
            var beneficiary = await _context.Beneficiaries.FindAsync(dto.BeneficiaryId);

            if (beneficiary == null)
            {
                return NotFound(new { message = "Такого бенефіціара немає." });
            }

            if (beneficiary.Status != null && beneficiary.Status.ToLower() == "заблокований")
            {
                return BadRequest(new { message = "Ваш обліковий запис бенефіціара заблоковано назавжди. Створення нових запитів недоступне." });
            }

            var newRequest = new HelpRequest
            {
                BeneficiaryId = dto.BeneficiaryId,
                NeedDescription = dto.NeedDescription,
                DeliveryAddress = dto.DeliveryAddress,
                DocumentPath = dto.DocumentPath,
                Status = "нове"
            };
            _context.HelpRequests.Add(newRequest);
            await _context.SaveChangesAsync();
            return Ok(new { message = "Запит успішно створено!" });
        }

        //ПОКАЗУЄ СПИСОК ЗАПИТІВ
        [HttpGet]
        public async Task<ActionResult> GetAllHelpRequests()
        {
            // ОНОВЛЕННЯ: Додано підзапит для отримання ProjectId
            var list = await _context.HelpRequests
                .Select(x => new HelpRequestResponseDTO
                {
                    RequestId = x.RequestId,
                    BeneficiaryId = x.BeneficiaryId,
                    EmployeeId = x.EmployeeId,
                    RegistrationDate = x.RegistrationDate,
                    NeedDescription = x.NeedDescription,
                    DocumentPath = x.DocumentPath,
                    DeliveryAddress = x.DeliveryAddress,
                    Status = x.Status,
                    ProjectId = _context.Projects.Where(p => p.RequestId == x.RequestId).Select(p => p.ProjectId).FirstOrDefault()
                }).ToListAsync();
            return Ok(list);
        }

        // пошук запиту за ід
        [HttpGet("{id}")]
        public async Task<ActionResult> GetHelpRequestById(int id)
        {
            var request = await _context.HelpRequests.FindAsync(id);

            if (request == null)
            {
                return NotFound("Запит з таким ID не знайдено.");
            }

            // ОНОВЛЕННЯ: Додано пошук ProjectId
            var projectId = await _context.Projects
                .Where(p => p.RequestId == request.RequestId)
                .Select(p => p.ProjectId)
                .FirstOrDefaultAsync();

            var responseDto = new HelpRequestResponseDTO
            {
                RequestId = request.RequestId,
                BeneficiaryId = request.BeneficiaryId,
                EmployeeId = request.EmployeeId,
                RegistrationDate = request.RegistrationDate,
                NeedDescription = request.NeedDescription,
                DocumentPath = request.DocumentPath,
                DeliveryAddress = request.DeliveryAddress,
                Status = request.Status,
                ProjectId = projectId > 0 ? projectId : null // Якщо проєкт є, передаємо його ID
            };
            return Ok(responseDto);
        }

        // пошук запиту за ід бенефіціара
        [HttpGet("beneficiary/{beneficiaryId}")]
        public async Task<ActionResult> GetRequestsByBeneficiaryId(int beneficiaryId)
        {
            // ОНОВЛЕННЯ: Гарантовано підтягуємо ProjectId для профілю
            var list = await _context.HelpRequests
                .Where(x => x.BeneficiaryId == beneficiaryId)
                .Select(x => new HelpRequestResponseDTO
                {
                    RequestId = x.RequestId,
                    BeneficiaryId = x.BeneficiaryId,
                    EmployeeId = x.EmployeeId,
                    RegistrationDate = x.RegistrationDate,
                    NeedDescription = x.NeedDescription,
                    DocumentPath = x.DocumentPath,
                    DeliveryAddress = x.DeliveryAddress,
                    Status = x.Status,
                    // Шукаємо, чи є проєкт, прив'язаний до цієї заявки
                    ProjectId = _context.Projects.Where(p => p.RequestId == x.RequestId).Select(p => (int?)p.ProjectId).FirstOrDefault()
                }).ToListAsync();

            return Ok(list);
        }

        //оновити статус запиту
        [HttpPut("{id}/status")]
        public async Task<ActionResult> UpdateHelpRequestStatus(int id, HelpRequestStatusUpdateDTO dto)
        {
            var request = await _context.HelpRequests.FindAsync(id);
            if (request == null)
            {
                return NotFound(new { message = "Запит з таким ID не знайдено." });
            }

            bool employeeExists = await _context.Employees.AnyAsync(e => e.EmployeeId == dto.EmployeeId);
            if (!employeeExists)
            {
                return BadRequest(new { message = $"Працівника з ID {dto.EmployeeId} не знайдено. Неможливо призначити заявку." });
            }

            request.Status = dto.Status;
            request.EmployeeId = dto.EmployeeId;

            await _context.SaveChangesAsync();
            return Ok(new { message = "Статус запиту успішно оновлено!" });
        }
    }
}