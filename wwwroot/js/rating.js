document.addEventListener('DOMContentLoaded', async () => {
    // Оновлюємо кнопку входу в навігації, якщо користувач уже авторизований
    const authLink = document.getElementById('auth-link');
    const userId = localStorage.getItem('userId');
    const userName = localStorage.getItem('userName');
    if (authLink && userId) {
        authLink.textContent = userName ? `кабінет (${userName.split(' ')[0]})` : 'кабінет';
        authLink.href = 'profile.html';
    }

    // Поточний місяць у форматі YYYY-MM
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonthIndex = now.getMonth();
    const currentMonthPrefix = `${currentYear}-${String(currentMonthIndex + 1).padStart(2, '0')}`;

    const monthNames = [
        'січень', 'лютий', 'березень', 'квітень', 'травень', 'червень',
        'липень', 'серпень', 'вересень', 'жовтень', 'листопад', 'грудень'
    ];
    const monthTitleEl = document.getElementById('current-month-title');
    if (monthTitleEl) {
        monthTitleEl.textContent = `${monthNames[currentMonthIndex]} ${currentYear}`;
    }

    const ratingBody = document.getElementById('volunteers-rating-body');

    try {
        const [projRes, finRes, evRes, partRes, volRes] = await Promise.all([
            fetch('/api/Project'),
            fetch('/api/Finance'),
            fetch('/api/Event'),
            fetch('/api/VolunteerParticipation'),
            fetch('/api/Volunteer')
        ]);

        const projects = projRes.ok ? await projRes.json() : [];
        const transactions = finRes.ok ? await finRes.json() : [];
        const events = evRes.ok ? await evRes.json() : [];
        const participations = partRes.ok ? await partRes.json() : [];
        const volunteers = volRes.ok ? await volRes.json() : [];

        const isCurrentMonth = (dateStr) => dateStr && String(dateStr).startsWith(currentMonthPrefix);

        // === 1. СТАТИСТИКА ЗА ПОТОЧНИЙ МІСЯЦЬ (ЛІВА КОЛОНКА) ===
        const completedProjectsAll = projects.filter(p => (p.status || '').toLowerCase() === 'завершено');
        const completedProjectsMonth = completedProjectsAll.filter(p =>
            isCurrentMonth(p.endDate) || (!p.endDate && isCurrentMonth(p.startDate))
        );

        const monthDonations = transactions.filter(t =>
            (t.type || '').toLowerCase() === 'надходження' && isCurrentMonth(t.transactionDate)
        );
        const monthDonationsSum = monthDonations.reduce((sum, t) => sum + Number(t.amount || 0), 0);

        const eventsMap = {};
        events.forEach(ev => { eventsMap[ev.eventId] = ev; });

        const monthEventsCount = events.filter(ev => isCurrentMonth(ev.eventDate)).length;

        let totalHoursMonth = 0;
        const hoursByVolunteer = {};

        participations.forEach(p => {
            const hrs = Number(p.hoursWorked || 0);
            if (hrs > 0) {
                hoursByVolunteer[p.volunteerId] = (hoursByVolunteer[p.volunteerId] || 0) + hrs;

                const ev = eventsMap[p.eventId];
                if (ev && isCurrentMonth(ev.eventDate)) {
                    totalHoursMonth += hrs;
                }
            }
        });

        const activeVolunteers = volunteers.filter(v => (v.status || '').toLowerCase() !== 'заблокований');

        document.getElementById('stat-projects-month').textContent = completedProjectsMonth.length;
        document.getElementById('stat-donations-month').textContent = `${monthDonationsSum.toLocaleString('uk-UA')} ₴`;
        document.getElementById('stat-hours-month').textContent = `${totalHoursMonth} год.`;
        document.getElementById('stat-events-month').textContent = monthEventsCount;

        // === 2. РЕЙТИНГ ВОЛОНТЕРІВ (ПРАВА КОЛОНКА) ===
        if (activeVolunteers.length === 0) {
            ratingBody.innerHTML = '<tr><td colspan="3">Активних волонтерів ще немає.</td></tr>';
            return;
        }

        const enrichedVolunteers = await Promise.all(activeVolunteers.map(async (v) => {
            let fullName = `Волонтер №${v.volunteerId}`;
            try {
                const userRes = await fetch(`/api/User/${v.userId}`);
                if (userRes.ok) {
                    const u = await userRes.json();
                    if (u.fullName) fullName = u.fullName;
                }
            } catch { }

            const hours = hoursByVolunteer[v.volunteerId] !== undefined
                ? hoursByVolunteer[v.volunteerId]
                : Number(v.rating || 0);

            return {
                volunteerId: v.volunteerId,
                fullName,
                hours
            };
        }));

        // Сортуємо від найбільшої кількості годин до найменшої
        enrichedVolunteers.sort((a, b) => b.hours - a.hours || a.fullName.localeCompare(b.fullName, 'uk'));

        ratingBody.innerHTML = '';
        enrichedVolunteers.forEach((v, index) => {
            const rank = index + 1;
            let rankDisplay = `${rank}`;
            if (rank === 1) rankDisplay = ' 1';
            else if (rank === 2) rankDisplay = ' 2';
            else if (rank === 3) rankDisplay = ' 3';

            const rowStyle = rank <= 3 ? 'background-color: #fbf3db; font-weight: bold;' : '';

            ratingBody.innerHTML += `
                <tr style="${rowStyle}">
                    <td style="font-weight: bold;">${rankDisplay}</td>
                    <td style="text-align: left; font-weight: bold;">${v.fullName}</td>
                    <td style="color: #3b7a57; font-weight: bold;">${v.hours} год.</td>
                </tr>
            `;
        });
    } catch (error) {
        console.error(error);
        if (ratingBody) {
            ratingBody.innerHTML = '<tr><td colspan="3" class="error-message">Не вдалося завантажити дані. Перевірте з\'єднання.</td></tr>';
        }
    }
});