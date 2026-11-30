document.addEventListener('DOMContentLoaded', async () => {
    const userId = localStorage.getItem('userId');
    const userName = localStorage.getItem('userName');

    if (!userId) {
        window.location.href = 'auth.html';
        return;
    }

    // Завантажуємо дані користувача
    try {
        const response = await fetch(`/api/User/${userId}`);
        if (response.ok) {
            const userData = await response.json();
            document.getElementById('user-name-display').textContent = userData.fullName;
            document.getElementById('user-phone-display').textContent = userData.phone;
        } else {
            document.getElementById('user-name-display').textContent = userName;
            document.getElementById('user-phone-display').textContent = "Не вдалося завантажити";
        }
    } catch (error) {
        document.getElementById('user-name-display').textContent = userName;
    }

    document.getElementById('logout-btn').addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.clear();
        window.location.href = 'index.html';
    });

    // --- Елементи DOM ---
    const btnBeneficiary = document.getElementById('btn-beneficiary');
    const panelBeneficiary = document.getElementById('beneficiary-panel');
    const dashboardBenView = document.getElementById('beneficiary-dashboard-view');
    const formBenView = document.getElementById('beneficiary-form-view');
    const successBenView = document.getElementById('beneficiary-success-view');
    const requestsBody = document.getElementById('beneficiary-requests-body');
    const requestForm = document.getElementById('request-form');

    const btnNewRequest = document.getElementById('btn-new-request');
    const btnCancelRequest = document.getElementById('btn-cancel-request');
    const btnBackToDashboard = document.getElementById('btn-back-to-dashboard');

    const btnVolunteer = document.getElementById('btn-volunteer');
    const panelVolunteer = document.getElementById('volunteer-panel');

    let activeVolunteerId = null;
    let activeVolunteerStatus = 'активний';

    // ==========================================
    // ЛОГІКА БЕНЕФІЦІАРА
    // ==========================================

    async function loadBeneficiaryDashboard() {
        btnBeneficiary.style.display = 'none';
        panelBeneficiary.style.display = 'block';

        dashboardBenView.style.display = 'block';
        formBenView.style.display = 'none';
        successBenView.style.display = 'none';

        requestsBody.innerHTML = '<tr><td colspan="3">Завантаження...</td></tr>';

        try {
            const checkBenResponse = await fetch(`/api/Beneficiary/check/${userId}`);
            if (!checkBenResponse.ok) throw new Error("Помилка");
            const checkBenData = await checkBenResponse.json();

            if (!checkBenData.isBeneficiary) {
                requestsBody.innerHTML = '<tr><td colspan="3">У вас ще немає запитів.</td></tr>';
                return;
            }

            const beneficiaryId = checkBenData.beneficiaryData.beneficiaryId;
            const beneficiaryStatus = (checkBenData.beneficiaryData.status || '').toLowerCase();
            let benBlockedBanner = document.getElementById('beneficiary-blocked-banner');

            if (beneficiaryStatus === 'заблокований') {
                if (btnNewRequest) btnNewRequest.style.display = 'none';
                if (!benBlockedBanner) {
                    benBlockedBanner = document.createElement('div');
                    benBlockedBanner.id = 'beneficiary-blocked-banner';
                    benBlockedBanner.style.cssText = 'background-color: #fdecea; border: 2px solid #d34c3d; color: #d34c3d; padding: 12px 15px; border-radius: 5px; font-weight: bold; margin-bottom: 15px;';
                    benBlockedBanner.textContent = 'Ваш обліковий запис бенефіціара заблоковано назавжди через порушення правил. Подання нових запитів на допомогу недоступне.';
                    dashboardBenView.prepend(benBlockedBanner);
                }
            } else {
                if (btnNewRequest) btnNewRequest.style.display = 'inline-block';
                if (benBlockedBanner) benBlockedBanner.remove();
            }

            const [reqResponse, projResponse] = await Promise.all([
                fetch('/api/HelpRequest'),
                fetch('/api/Project')
            ]);
            if (!reqResponse.ok) throw new Error("Помилка");

            const allRequests = await reqResponse.json();
            const allProjects = projResponse.ok ? await projResponse.json() : [];

            const myRequests = allRequests.filter(r => r.beneficiaryId === beneficiaryId);

            if (myRequests.length === 0) {
                requestsBody.innerHTML = '<tr><td colspan="3">У вас ще немає запитів.</td></tr>';
                return;
            }

            requestsBody.innerHTML = '';
            myRequests.forEach(req => {
                const statusLower = (req.status || '').toLowerCase();
                const statusColor = (statusLower === 'в обробці' || statusLower === 'нове') ? '#d34c3d' : '#3b7a57';

                const linkedProject = allProjects.find(p =>
                    (req.projectId && p.projectId === req.projectId) ||
                    p.requestId === req.requestId
                );
                const projectStatusLower = (linkedProject && linkedProject.status)
                    ? linkedProject.status.toLowerCase()
                    : '';
                const targetProjectId = req.projectId || (linkedProject ? linkedProject.projectId : null);

                let statusHtml = `<span style="color: ${statusColor}; font-weight: bold;">${req.status}</span>`;

                if (projectStatusLower === 'завершено' || projectStatusLower === 'завершений') {
                    statusHtml = `
                        <span style="color: #276345; font-weight: bold;">Завершений</span>
                        ${targetProjectId ? `<br><a href="project.html?id=${targetProjectId}" style="display: inline-block; margin-top: 5px; font-size: 0.85rem; padding: 5px 10px; background-color: #6b5b4b; color: #fbf3db; text-decoration: none; border-radius: 4px; font-weight: bold;">Переглянути збір</a>` : ''}
                    `;
                } else if (statusLower === 'схвалено' && targetProjectId) {
                    statusHtml = `
                        <span style="color: #3b7a57; font-weight: bold;">Схвалено</span><br>
                        <a href="project.html?id=${targetProjectId}" style="display: inline-block; margin-top: 5px; font-size: 0.85rem; padding: 5px 10px; background-color: #3b7a57; color: #fbf3db; text-decoration: none; border-radius: 4px; font-weight: bold;">
                            Відкрити збір
                        </a>
                    `;
                } else if (statusLower === 'відхилено') {
                    statusHtml = `<span style="color: #555; font-weight: bold;">Відхилено</span>`;
                }

                requestsBody.innerHTML += `
                    <tr>
                        <td style="vertical-align: middle;">№${req.requestId}</td>
                        <td style="word-break: break-word; white-space: normal;">${req.needDescription}</td>
                        <td style="vertical-align: middle;">${statusHtml}</td>
                    </tr>
                `;
            });

        } catch (error) {
            console.error(error);
            requestsBody.innerHTML = '<tr><td colspan="3">Помилка завантаження даних.</td></tr>';
        }
    }

    btnBeneficiary.addEventListener('click', () => {
        loadBeneficiaryDashboard();
    });

    btnNewRequest.addEventListener('click', () => {
        dashboardBenView.style.display = 'none';
        formBenView.style.display = 'block';
    });

    btnCancelRequest.addEventListener('click', () => {
        clearErrors();
        requestForm.reset();
        formBenView.style.display = 'none';
        dashboardBenView.style.display = 'block';
    });

    btnBackToDashboard.addEventListener('click', () => {
        requestForm.reset();
        loadBeneficiaryDashboard();
    });

    function showError(elementId, message) {
        const errorDiv = document.getElementById(elementId);
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        }
    }

    function clearErrors() {
        document.querySelectorAll('.field-error, .error-message').forEach(el => {
            el.style.display = 'none';
            el.textContent = '';
        });
    }

    if (requestForm) {
        requestForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            clearErrors();

            let hasErrors = false;

            const passport = document.getElementById('req-passport').value.trim();
            const desc = document.getElementById('req-desc').value.trim();
            const address = document.getElementById('req-address').value.trim();
            const fileInput = document.getElementById('req-document');

            const passportRegex = /^([А-ЯІЇЄҐA-Z]{2}\s?\d{6}|\d{9})$/i;
            if (!passport) {
                showError('error-passport', 'Номер паспорта є обов\'язковим.');
                hasErrors = true;
            } else if (!passportRegex.test(passport)) {
                showError('error-passport', 'Некоректний формат (приклад: ВВ 123456 або 123456789).');
                hasErrors = true;
            }
            if (!desc) {
                showError('error-desc', 'Будь ласка, опишіть вашу потребу.');
                hasErrors = true;
            }
            if (!address) {
                showError('error-address', 'Будь ласка, вкажіть адресу доставки.');
                hasErrors = true;
            }
            if (fileInput.files.length === 0) {
                showError('error-document', 'Будь ласка, обов\'язково прикріпіть фото документа.');
                hasErrors = true;
            }

            if (hasErrors) return;
            const fileName = fileInput.files[0].name;

            try {
                let beneficiaryId = null;
                const checkBenResponse = await fetch(`/api/Beneficiary/check/${userId}`);
                if (checkBenResponse.ok) {
                    const checkBenData = await checkBenResponse.json();
                    if (checkBenData.isBeneficiary) {
                        beneficiaryId = checkBenData.beneficiaryData.beneficiaryId;
                    }
                }

                if (!beneficiaryId) {
                    const createBenResponse = await fetch('/api/Beneficiary', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            UserId: parseInt(userId),
                            PassportNumber: passport
                        })
                    });

                    if (!createBenResponse.ok) {
                        const errText = await createBenResponse.text();
                        showError('server-error', `Помилка реєстрації: ${errText || 'Можливо, цей паспорт вже є в базі.'}`);
                        return;
                    }

                    const reCheckBenResponse = await fetch(`/api/Beneficiary/check/${userId}`);
                    const reCheckBenData = await reCheckBenResponse.json();
                    beneficiaryId = reCheckBenData.beneficiaryData.beneficiaryId;
                }

                const requestData = {
                    BeneficiaryId: beneficiaryId,
                    NeedDescription: desc,
                    DocumentPath: fileName,
                    DeliveryAddress: address
                };

                const response = await fetch('/api/HelpRequest', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(requestData)
                });

                if (!response.ok) {
                    const textResponse = await response.text();
                    showError('server-error', `Помилка створення запиту: ${textResponse}`);
                    return;
                }

                formBenView.style.display = 'none';
                successBenView.style.display = 'block';

            } catch (error) {
                console.error(error);
                showError('server-error', "Помилка з'єднання з сервером.");
            }
        });
    }

    // ==========================================
    // ЛОГІКА ВОЛОНТЕРА
    // ==========================================

    async function loadVolunteerDashboard(currentVolunteerId, volunteerStatus = 'активний') {
        activeVolunteerId = currentVolunteerId;
        activeVolunteerStatus = volunteerStatus;

        btnVolunteer.style.display = 'none';
        panelVolunteer.style.display = 'block';

        let blockedBanner = document.getElementById('volunteer-blocked-banner');
        if ((volunteerStatus || '').toLowerCase() === 'заблокований') {
            if (!blockedBanner) {
                blockedBanner = document.createElement('div');
                blockedBanner.id = 'volunteer-blocked-banner';
                blockedBanner.style.cssText = 'background-color: #fdecea; border: 2px solid #d34c3d; color: #d34c3d; padding: 12px 15px; border-radius: 5px; font-weight: bold; margin-bottom: 15px;';
                blockedBanner.textContent = 'Ваш обліковий запис волонтера заблоковано назавжди за порушення правил. Участь у нових заходах недоступна.';
                panelVolunteer.prepend(blockedBanner);
            }
        } else if (blockedBanner) {
            blockedBanner.remove();
        }

        const tbody = document.getElementById('volunteer-stats-body');
        const eventsList = document.getElementById('volunteer-events-list');

        tbody.innerHTML = '<tr><td colspan="2">Завантаження...</td></tr>';
        eventsList.innerHTML = '<li>Завантаження...</li>';

        try {
            const [partResponse, eventsResponse] = await Promise.all([
                fetch('/api/VolunteerParticipation'),
                fetch('/api/Event')
            ]);
            if (!partResponse.ok) throw new Error('Помилка сервера');

            const allParticipations = await partResponse.json();
            const allEvents = eventsResponse.ok ? await eventsResponse.json() : [];

            const eventsMap = {};
            allEvents.forEach(ev => {
                eventsMap[ev.eventId] = ev;
            });

            const myParticipations = allParticipations.filter(p => p.volunteerId === currentVolunteerId);

            const volunteerTotals = {};
            allParticipations.forEach(p => {
                if (!volunteerTotals[p.volunteerId]) {
                    volunteerTotals[p.volunteerId] = 0;
                }
                volunteerTotals[p.volunteerId] += (p.hoursWorked || 0);
            });

            const myTotalHours = volunteerTotals[currentVolunteerId] || 0;
            const sortedTotals = Object.values(volunteerTotals).sort((a, b) => b - a);
            let myRank = 1;
            if (sortedTotals.length > 0 && myTotalHours > 0) {
                myRank = sortedTotals.indexOf(myTotalHours) + 1;
            } else if (myTotalHours === 0) {
                myRank = sortedTotals.length > 0 ? sortedTotals.length : 1;
            }

            document.getElementById('total-hours-display').textContent = myTotalHours;
            document.getElementById('rank-display').textContent = myRank === 1 ? ' 1 місце' : myRank + ' місце';

            tbody.innerHTML = '';
            eventsList.innerHTML = '';

            const monthNames = [
                'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
                'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
            ];

            const hoursByMonth = {};
            let hasUpcoming = false;

            myParticipations.forEach(p => {
                const hours = p.hoursWorked || 0;
                if (hours > 0) {
                    const ev = eventsMap[p.eventId];
                    let monthKey = 'unknown';
                    let monthLabel = `Захід №${p.eventId}`;

                    if (ev && ev.eventDate) {
                        const d = new Date(ev.eventDate);
                        if (!isNaN(d.getTime())) {
                            const year = d.getFullYear();
                            const monthIndex = d.getMonth();
                            monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
                            monthLabel = `${monthNames[monthIndex]} ${year}`;
                        }
                    }

                    if (!hoursByMonth[monthKey]) {
                        hoursByMonth[monthKey] = { label: monthLabel, hours: 0 };
                    }
                    hoursByMonth[monthKey].hours += hours;
                }

                if (p.statusPresence === 'зареєстровано') {
                    hasUpcoming = true;
                    const ev = eventsMap[p.eventId];

                    if (ev) {
                        const evDateStr = ev.eventDate
                            ? new Date(ev.eventDate).toLocaleString('uk-UA', {
                                year: 'numeric',
                                month: 'long',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                            })
                            : 'Дата не вказана';

                        const locationStr = ev.location || 'Місце не вказано';
                        const projectLink = ev.projectId ? `project.html?id=${ev.projectId}` : '#';

                        const projStatus = (ev.projectStatus || '').toLowerCase();
                        const isCompleted = projStatus === 'завершено' || projStatus === 'завершений';
                        const statusHtml = isCompleted
                            ? `<span style="color: #276345; font-weight: bold;">Завершено</span>`
                            : `<span style="color: #d34c3d; font-weight: bold;">Очікується</span>`;

                        const cancelBtnHtml = !isCompleted
                            ? `<div style="margin-top: 8px;"><button onclick="cancelEventFromProfile(${p.participationId})" class="btn-simple" style="padding: 4px 12px; font-size: 0.85rem; background-color: #fbf3db; color: #d34c3d; border-color: #d34c3d;">Скасувати реєстрацію</button></div>`
                            : '';

                        eventsList.innerHTML += `
                            <li style="margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px dashed #b3a886;">
                                <a href="${projectLink}" style="font-weight: bold; color: #276345; text-decoration: underline; font-size: 1.05rem;">
                                    ${ev.title}
                                </a>
                                — ${statusHtml}
                                <div style="font-size: 0.9rem; color: #555; margin-top: 4px; line-height: 1.5;">
                                    <strong>Коли:</strong> ${evDateStr}<br>
                                    <strong>Де:</strong> ${locationStr}
                                </div>
                                ${cancelBtnHtml}
                            </li>
                        `;
                    } else {
                        eventsList.innerHTML += `<li>Захід №${p.eventId} — <span>Очікується</span></li>`;
                    }
                }
            });

            const sortedMonthKeys = Object.keys(hoursByMonth).sort().reverse();
            if (sortedMonthKeys.length > 0) {
                sortedMonthKeys.forEach(key => {
                    const item = hoursByMonth[key];
                    tbody.innerHTML += `<tr><td>${item.label}</td><td>${item.hours} год.</td></tr>`;
                });
            } else {
                tbody.innerHTML = '<tr><td colspan="2">У вас ще немає відпрацьованих годин.</td></tr>';
            }

            if (!hasUpcoming) eventsList.innerHTML = '<li>Немає запланованих заходів.</li>';

        } catch (error) {
            console.error(error);
            tbody.innerHTML = '<tr><td colspan="2">Помилка завантаження даних.</td></tr>';
            eventsList.innerHTML = '<li>Помилка завантаження даних.</li>';
        }
    }

    // Скасування реєстрації прямо з кабінету волонтера
    window.cancelEventFromProfile = async function (participationId) {
        if (!confirm('Ви впевнені, що хочете скасувати реєстрацію на цей захід та звільнити місце?')) return;

        try {
            const res = await fetch(`/api/VolunteerParticipation/${participationId}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                alert('Реєстрацію скасовано, місце звільнено.');
                if (activeVolunteerId) {
                    loadVolunteerDashboard(activeVolunteerId, activeVolunteerStatus);
                }
            } else {
                const errText = await res.text();
                let msg = 'Не вдалося скасувати реєстрацію.';
                try {
                    const errData = JSON.parse(errText);
                    if (errData.message) msg = errData.message;
                } catch {
                    if (errText) msg = errText;
                }
                alert(msg);
            }
        } catch {
            alert("Помилка зв'язку з сервером.");
        }
    };

    btnVolunteer.addEventListener('click', async () => {
        try {
            const response = await fetch('/api/Volunteer', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ UserId: parseInt(userId) })
            });

            if (!response.ok) {
                const errText = await response.text();
                if (errText) alert(errText);
                return;
            }

            const checkResponse = await fetch(`/api/Volunteer/check/${userId}`);
            const checkData = await checkResponse.json();
            if (checkData.isVolunteer) {
                loadVolunteerDashboard(checkData.volunteerData.volunteerId, checkData.volunteerData.status);
            }
        } catch (error) {
            console.error("Помилка з'єднання з сервером.");
        }
    });

    // ==========================================
    // ПЕРЕВІРКА СТАТУСІВ ПРИ ЗАВАНТАЖЕННІ 
    // ==========================================
    try {
        const checkVolResponse = await fetch(`/api/Volunteer/check/${userId}`);
        if (checkVolResponse.ok) {
            const checkVolData = await checkVolResponse.json();
            if (checkVolData.isVolunteer) {
                loadVolunteerDashboard(checkVolData.volunteerData.volunteerId, checkVolData.volunteerData.status);
            }
        }
    } catch (error) {
        console.error("Не вдалося перевірити статус волонтера:", error);
    }

    try {
        const checkBenResponse = await fetch(`/api/Beneficiary/check/${userId}`);
        if (checkBenResponse.ok) {
            const checkBenData = await checkBenResponse.json();
            if (checkBenData.isBeneficiary) {
                loadBeneficiaryDashboard();
            }
        }
    } catch (error) {
        console.error("Не вдалося перевірити статус бенефіціара:", error);
    }
});