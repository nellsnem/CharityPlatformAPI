const API_URL = '/api/Project';
const FINANCE_API = '/api/Finance';

let cachedProjects = [];
let cachedTransactions = [];
let currentFilter = 'all';
let currentSearch = '';

document.addEventListener('DOMContentLoaded', () => {
    setupFilters();
    loadProjects();
    checkAuth();
});

function setupFilters() {
    const filterButtons = document.querySelectorAll('.filter-btn');
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-filter');
            renderProjects(cachedProjects, cachedTransactions);
        });
    });

    const searchInput = document.getElementById('project-search-input');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            currentSearch = e.target.value.trim().toLowerCase();
            renderProjects(cachedProjects, cachedTransactions);
        });
    }
}

function checkAuth() {
    const authLink = document.getElementById('auth-link');
    const userName = localStorage.getItem('userName');

    if (userName) {
        authLink.textContent = `профіль (${userName})`;
        authLink.href = 'profile.html';

        const logoutBtn = document.createElement('a');
        logoutBtn.href = '#';
        logoutBtn.textContent = 'вийти';
        logoutBtn.style.marginLeft = '15px';
        logoutBtn.style.color = '#d34c3d';

        logoutBtn.onclick = (e) => {
            e.preventDefault();
            localStorage.clear();
            window.location.reload();
        };

        authLink.parentNode.appendChild(logoutBtn);
    }
}

async function loadProjects() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('Помилка');
        cachedProjects = await response.json();

        cachedTransactions = [];
        try {
            const financeRes = await fetch(FINANCE_API);
            if (financeRes.ok) {
                cachedTransactions = await financeRes.json();
            }
        } catch (e) {
            console.log("Контролер транзакцій недоступний");
        }

        renderProjects(cachedProjects, cachedTransactions);
    } catch (error) {
        document.getElementById('projects-container').innerHTML =
            '<p class="loading-text">Не вдалося завантажити дані :(</p>';
    }
}

function renderProjects(projects, transactions) {
    const container = document.getElementById('projects-container');
    container.innerHTML = '';

    // Дозволені статуси на головній сторінці
    const allowedStatuses = ['активний', 'зібрано', 'захід'];

    const visibleProjects = projects.filter(project => {
        const status = (project.status || '').toLowerCase().trim();
        if (!allowedStatuses.includes(status)) return false;

        if (currentFilter !== 'all' && status !== currentFilter) return false;

        if (currentSearch) {
            const title = (project.title || '').toLowerCase();
            const desc = (project.description || '').toLowerCase();
            if (!title.includes(currentSearch) && !desc.includes(currentSearch)) {
                return false;
            }
        }

        return true;
    });

    if (visibleProjects.length === 0) {
        container.innerHTML = '<p class="loading-text" style="grid-column: 1 / -1;">За обраним фільтром проєктів не знайдено.</p>';
        return;
    }

    visibleProjects.forEach(project => {
        const projId = project.projectId || project.id || project.ProjectId;

        let collectedAmount = 0;
        if (transactions.length > 0) {
            const projTransactions = transactions.filter(t =>
                (t.projectId === projId || t.ProjectId === projId) &&
                ((t.type && t.type.toLowerCase() === "надходження") || (t.Type && t.Type.toLowerCase() === "надходження"))
            );
            collectedAmount = projTransactions.reduce((sum, t) => sum + (t.amount || t.Amount || 0), 0);
        }

        let progressPercent = 0;
        if (project.approvedBudget > 0) {
            progressPercent = (collectedAmount / project.approvedBudget) * 100;
            if (progressPercent > 100) progressPercent = 100;
        }

        let shortDescription = project.description;
        if (shortDescription && shortDescription.length > 100) {
            shortDescription = shortDescription.substring(0, 100) + "...";
        }

        const statusLower = (project.status || '').toLowerCase().trim();
        const btnText = statusLower === 'активний' ? 'Підтримати' : 'Детальніше';

        const card = `
            <div class="project-card">
                <h3>${project.title}</h3>
                
                <p class="project-desc" style="word-wrap: break-word; overflow-wrap: break-word; word-break: break-word;">
                    ${shortDescription}
                </p>
                
                <div class="status-text">Статус: ${project.status}</div>
                
                <div class="progress-bg">
                    <div class="progress-fill" style="width: ${progressPercent}%;"></div>
                </div>
                
                <div class="progress-stats">
                    <span>Зібрано: ${collectedAmount.toLocaleString('uk-UA')} грн</span>
                    <span>Ціль: ${project.approvedBudget.toLocaleString('uk-UA')} грн</span>
                </div>
                
                <button class="btn-simple" onclick="window.location.href='project.html?id=${projId}'">${btnText}</button>
            </div>
        `;
        container.innerHTML += card;
    });
}