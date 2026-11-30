document.addEventListener('DOMContentLoaded', async () => {
    // === 1. ПЕРЕВІРКА АВТОРИЗАЦІЇ ===
    const employeeId = localStorage.getItem('employeeId');
    const employeeName = localStorage.getItem('employeeName');
    let employeeRole = localStorage.getItem('employeeRole');

    if (!employeeId) {
        window.location.href = 'staff-login.html';
        return;
    }

    if (employeeRole) {
        const tempRole = employeeRole.toLowerCase().trim();
        if (tempRole.includes('бухгал') || tempRole.includes('бухгалетр')) {
            employeeRole = 'Бухгалтер';
            localStorage.setItem('employeeRole', employeeRole);
        } else if (tempRole.includes('менеджер')) {
            employeeRole = 'Менеджер проєктів';
            localStorage.setItem('employeeRole', employeeRole);
        } else if (tempRole.includes('координатор')) {
            employeeRole = 'Координатор волонтерів';
            localStorage.setItem('employeeRole', employeeRole);
        }
    }

    document.getElementById('staff-name').textContent = employeeName;
    document.getElementById('staff-role').textContent = employeeRole;

    // Статично фіксуємо ID та ім'я поточного менеджера у формі створення проєкту
    function setStaticManagerField() {
        const projEmpDisplay = document.getElementById('proj-employee-display');
        if (projEmpDisplay) {
            projEmpDisplay.value = `№${employeeId} — ${employeeName || 'Працівник'}`;
        }
    }
    setStaticManagerField();

    document.getElementById('staff-logout').addEventListener('click', (e) => {
        e.preventDefault();
        localStorage.clear();
        window.location.href = 'index.html';
    });

    // === ДОПОМІЖНІ ФУНКЦІЇ ДРУКУ ===
    window.printReceipt = function () {
        document.body.classList.remove('print-report', 'print-contract');
        document.body.classList.add('print-receipt');
        window.print();
        setTimeout(() => document.body.classList.remove('print-receipt'), 500);
    };

    window.printOfficialReport = function () {
        document.body.classList.remove('print-receipt', 'print-contract');
        document.body.classList.add('print-report');
        window.print();
        setTimeout(() => document.body.classList.remove('print-report'), 500);
    };


    // === 2. РОЗПОДІЛ ДОСТУПУ ===
    const menuEmp = document.getElementById('menu-employees');
    const menuTrans = document.getElementById('menu-transactions');
    const menuContr = document.getElementById('menu-contracts');
    const menuReports = document.getElementById('menu-reports');
    const menuProj = document.getElementById('menu-projects');
    const menuAllProj = document.getElementById('menu-all-projects');
    const menuVol = document.getElementById('menu-volunteers');
    const menuActiveEvents = document.getElementById('menu-active-events');
    const menuVolList = document.getElementById('menu-volunteers-list');

    const tabEmp = document.getElementById('tab-employees');
    const tabTrans = document.getElementById('tab-transactions');
    const tabContr = document.getElementById('tab-contracts');
    const tabReports = document.getElementById('tab-reports');
    const tabProj = document.getElementById('tab-projects');
    const tabAllProj = document.getElementById('tab-all-projects');
    const tabVol = document.getElementById('tab-volunteers');
    const tabActiveEvents = document.getElementById('tab-active-events');
    const tabVolList = document.getElementById('tab-volunteers-list');

    const navEmp = document.getElementById('nav-employees');
    const navTrans = document.getElementById('nav-transactions');
    const navContr = document.getElementById('nav-contracts');
    const navReports = document.getElementById('nav-reports');
    const navProj = document.getElementById('nav-projects');
    const navAllProj = document.getElementById('nav-all-projects');
    const navVol = document.getElementById('nav-volunteers');
    const navActiveEvents = document.getElementById('nav-active-events');
    const navVolList = document.getElementById('nav-volunteers-list');

    const pageTitle = document.getElementById('page-title');

    function switchTab(activeNav, activeTab, titleText) {
        document.querySelectorAll('.admin-nav a').forEach(a => a.classList.remove('active'));
        activeNav.classList.add('active');
        document.querySelectorAll('.tab-pane').forEach(tab => tab.style.display = 'none');
        activeTab.style.display = 'block';
        pageTitle.textContent = titleText;
    }

    // === ЗАПОВНЕННЯ ВИПАДАЮЧИХ СПИСКІВ ДЛЯ БУХГАЛТЕРА ===
    async function populateAccountantDropdowns() {
        const transProjSel = document.getElementById('trans-project-id');
        const transConSel = document.getElementById('trans-contract-id');
        const transEmpSel = document.getElementById('trans-employee-id');
        const conSupSel = document.getElementById('con-supplier-id');
        const conProjSel = document.getElementById('con-project-id');

        if (!transProjSel && !conSupSel) return;

        try {
            const [projRes, conRes, empRes, supRes] = await Promise.all([
                fetch('/api/Project'),
                fetch('/api/Contract'),
                fetch('/api/Employee'),
                fetch('/api/Supplier')
            ]);

            const projects = projRes.ok ? await projRes.json() : [];
            const contracts = conRes.ok ? await conRes.json() : [];
            const employees = empRes.ok ? await empRes.json() : [];
            const suppliers = supRes.ok ? await supRes.json() : [];

            projects.sort((a, b) => b.projectId - a.projectId);
            contracts.sort((a, b) => b.contractId - a.contractId);

            // Відфільтровуємо завершені проєкти для транзакцій та договорів
            const availableProjects = projects.filter(p => {
                const st = (p.status || '').toLowerCase().trim();
                return st !== 'завершено' && st !== 'завершений';
            });

            if (transProjSel) {
                const prev = transProjSel.value;
                transProjSel.innerHTML = '<option value="">-- Не вказано (ЗП / заг. витрати) --</option>';
                availableProjects.forEach(p => {
                    transProjSel.innerHTML += `<option value="${p.projectId}">№${p.projectId} — ${p.title} (${p.status})</option>`;
                });
                if (prev && availableProjects.some(p => String(p.projectId) === String(prev))) {
                    transProjSel.value = prev;
                }
            }

            if (transConSel) {
                const prev = transConSel.value;
                transConSel.innerHTML = '<option value="">-- Не вказано --</option>';
                contracts.forEach(c => {
                    const amountStr = Number(c.amount || 0).toLocaleString('uk-UA');
                    transConSel.innerHTML += `<option value="${c.contractId}" data-project-id="${c.projectId || ''}">№${c.contractId} — ${c.subject} (${amountStr} ₴, ${c.status})</option>`;
                });
                if (prev) transConSel.value = prev;
            }

            if (transEmpSel) {
                const prev = transEmpSel.value;
                transEmpSel.innerHTML = '<option value="">-- Не вказано --</option>';
                employees.forEach(e => {
                    transEmpSel.innerHTML += `<option value="${e.employeeId}">№${e.employeeId} — ${e.fullName} (${e.position || 'Працівник'})</option>`;
                });
                if (prev) transEmpSel.value = prev;
            }

            if (conSupSel) {
                const prev = conSupSel.value;
                conSupSel.innerHTML = '<option value="" disabled selected>-- Оберіть постачальника --</option>';
                suppliers.forEach(s => {
                    conSupSel.innerHTML += `<option value="${s.supplierId}">№${s.supplierId} — ${s.companyName} (ЄДРПОУ: ${s.edrpouCode})</option>`;
                });
                if (prev) conSupSel.value = prev;
            }

            if (conProjSel) {
                const prev = conProjSel.value;
                if (availableProjects.length === 0) {
                    conProjSel.innerHTML = '<option value="" disabled selected>-- Немає доступних проєктів --</option>';
                } else {
                    conProjSel.innerHTML = '<option value="" disabled selected>-- Оберіть проєкт --</option>';
                    availableProjects.forEach(p => {
                        conProjSel.innerHTML += `<option value="${p.projectId}">№${p.projectId} — ${p.title} (${p.status})</option>`;
                    });
                    if (prev && availableProjects.some(p => String(p.projectId) === String(prev))) {
                        conProjSel.value = prev;
                    }
                }
            }
        } catch (err) {
            console.warn('Не вдалося оновити випадаючі списки:', err);
        }
    }

    // === ЗАПОВНЕННЯ ВИПАДАЮЧОГО СПИСКУ БЕНЕФІЦІАРІВ ДЛЯ МЕНЕДЖЕРА ===
    async function populateBeneficiaryDropdown() {
        const benSel = document.getElementById('proj-beneficiary-id');
        if (!benSel) return;

        try {
            const res = await fetch('/api/Beneficiary');
            if (!res.ok) return;
            const beneficiaries = await res.json();

            const activeBeneficiaries = beneficiaries.filter(b =>
                (b.status || '').toLowerCase().trim() !== 'заблокований'
            );

            const enriched = await Promise.all(activeBeneficiaries.map(async (b) => {
                let fullName = `Бенефіціар №${b.beneficiaryId}`;
                try {
                    const userRes = await fetch(`/api/User/${b.userId}`);
                    if (userRes.ok) {
                        const u = await userRes.json();
                        if (u.fullName) fullName = u.fullName;
                    }
                } catch { }
                return { ...b, fullName };
            }));

            enriched.sort((a, b) => a.beneficiaryId - b.beneficiaryId);

            const prev = benSel.value;
            benSel.innerHTML = '<option value="">-- Не вказано (загальний збір) --</option>';
            enriched.forEach(b => {
                benSel.innerHTML += `<option value="${b.beneficiaryId}">№${b.beneficiaryId} — ${b.fullName}</option>`;
            });
            if (prev && enriched.some(b => String(b.beneficiaryId) === String(prev))) {
                benSel.value = prev;
            }
        } catch (err) {
            console.warn('Не вдалося завантажити список бенефіціарів:', err);
        }
    }

    // Якщо Бухгалтер обрав договір у формі платежу — автоматично підставляємо пов'язаний проєкт (якщо він не завершений)
    const transContractSelect = document.getElementById('trans-contract-id');
    if (transContractSelect) {
        transContractSelect.addEventListener('change', () => {
            const selectedOption = transContractSelect.options[transContractSelect.selectedIndex];
            const linkedProjId = selectedOption ? selectedOption.getAttribute('data-project-id') : '';
            const transProjSel = document.getElementById('trans-project-id');
            if (linkedProjId && transProjSel) {
                const exists = Array.from(transProjSel.options).some(o => String(o.value) === String(linkedProjId));
                if (exists) transProjSel.value = linkedProjId;
            }
        });
    }

    const roleLower = (employeeRole || '').toLowerCase().trim();

    // 1. Спочатку ХОВАЄМО ВСЕ
    if (menuEmp) menuEmp.style.display = 'none';
    if (menuProj) menuProj.style.display = 'none';
    if (menuAllProj) menuAllProj.style.display = 'none';
    if (menuTrans) menuTrans.style.display = 'none';
    if (menuContr) menuContr.style.display = 'none';
    if (menuReports) menuReports.style.display = 'none';
    if (menuVol) menuVol.style.display = 'none';
    if (menuActiveEvents) menuActiveEvents.style.display = 'none';
    if (menuVolList) menuVolList.style.display = 'none';

    // 2. Тепер ПОКАЗУЄМО тільки те, що дозволено
    if (roleLower.includes('менеджер')) {
        if (menuProj) menuProj.style.display = 'block';
        if (menuAllProj) menuAllProj.style.display = 'block';
        switchTab(navProj, tabProj, 'Управління проєктами (Нові заявки)');
        loadProjects();
    }
    else if (roleLower.includes('бухгал')) {
        if (menuEmp) menuEmp.style.display = 'block';
        if (menuTrans) menuTrans.style.display = 'block';
        if (menuContr) menuContr.style.display = 'block';
        if (menuReports) menuReports.style.display = 'block';
        switchTab(navTrans, tabTrans, 'Фінансові транзакції');
        loadTransactions();
        loadEmployees();
        populateAccountantDropdowns();
    }
    else if (roleLower.includes('координатор')) {
        if (menuVol) menuVol.style.display = 'block';
        if (menuActiveEvents) menuActiveEvents.style.display = 'block';
        if (menuVolList) menuVolList.style.display = 'block';
        switchTab(navVol, tabVol, 'Організація волонтерських заходів');
        loadVolunteerProjects();
    }
    else {
        if (menuEmp) menuEmp.style.display = 'block';
        if (menuProj) menuProj.style.display = 'block';
        if (menuAllProj) menuAllProj.style.display = 'block';
        if (menuTrans) menuTrans.style.display = 'block';
        if (menuContr) menuContr.style.display = 'block';
        if (menuReports) menuReports.style.display = 'block';
        if (menuVol) menuVol.style.display = 'block';
        if (menuActiveEvents) menuActiveEvents.style.display = 'block';
        if (menuVolList) menuVolList.style.display = 'block';
        switchTab(navEmp, tabEmp, 'Управління персоналом');
        loadEmployees();
        populateAccountantDropdowns();
    }


    // Обробка кліків по меню
    if (navEmp) navEmp.addEventListener('click', (e) => { e.preventDefault(); switchTab(navEmp, tabEmp, 'Управління персоналом'); loadEmployees(); });
    if (navTrans) navTrans.addEventListener('click', (e) => { e.preventDefault(); switchTab(navTrans, tabTrans, 'Фінансові транзакції'); loadTransactions(); populateAccountantDropdowns(); });
    if (navContr) navContr.addEventListener('click', (e) => { e.preventDefault(); switchTab(navContr, tabContr, 'Реєстр договорів та контрагентів'); loadSuppliers(); loadContracts(); populateAccountantDropdowns(); });
    if (navReports) navReports.addEventListener('click', (e) => { e.preventDefault(); switchTab(navReports, tabReports, 'Звітність та аналітика фонду'); loadAnalyticsReport(); });
    if (navProj) navProj.addEventListener('click', (e) => { e.preventDefault(); switchTab(navProj, tabProj, 'Проєкти та Запити'); loadProjects(); });
    if (navAllProj) navAllProj.addEventListener('click', (e) => { e.preventDefault(); switchTab(navAllProj, tabAllProj, 'Реєстр усіх проєктів'); loadManagerProjectsTable(); });
    if (navVol) navVol.addEventListener('click', (e) => { e.preventDefault(); switchTab(navVol, tabVol, 'Організація волонтерських заходів'); loadVolunteerProjects(); });
    if (navActiveEvents) navActiveEvents.addEventListener('click', (e) => { e.preventDefault(); switchTab(navActiveEvents, tabActiveEvents, 'Облік відпрацьованих годин'); loadActiveEvents(); });
    if (navVolList) navVolList.addEventListener('click', (e) => { e.preventDefault(); switchTab(navVolList, tabVolList, 'Реєстр волонтерів'); loadAllVolunteers(); });


    // =======================================================================
    // === 3. ВКЛАДКА 1: ПРАЦІВНИКИ ==========================================
    // =======================================================================
    async function loadEmployees() {
        const tbody = document.getElementById('employees-table-body');
        try {
            const response = await fetch('/api/Employee');
            if (!response.ok) throw new Error();
            const employees = await response.json();
            tbody.innerHTML = '';
            if (employees.length === 0) {
                tbody.innerHTML = '<tr><td colspan="5">Немає зареєстрованих працівників.</td></tr>';
                return;
            }
            employees.forEach(emp => {
                tbody.innerHTML += `
                    <tr>
                        <td>${emp.employeeId}</td>
                        <td style="font-weight: bold;">${emp.fullName}</td>
                        <td>${emp.position || '—'}</td>
                        <td>${emp.contactPhone || '—'}</td>
                        <td style="color: #3b7a57;">${emp.login}</td>
                    </tr>
                `;
            });
        } catch (error) {
            tbody.innerHTML = '<tr><td colspan="5" class="error-message">Не вдалося завантажити дані.</td></tr>';
        }
    }

    const createEmpForm = document.getElementById('create-employee-form');
    if (createEmpForm) {
        const empError = document.getElementById('emp-error');
        const empSuccess = document.getElementById('emp-success');
        const btnCreateEmp = document.getElementById('btn-create-emp');

        createEmpForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            empError.style.display = 'none';
            empSuccess.style.display = 'none';

            const name = document.getElementById('emp-name').value.trim();
            const position = document.getElementById('emp-position').value;
            const phone = document.getElementById('emp-phone').value.trim();
            const login = document.getElementById('emp-login').value.trim();
            const password = document.getElementById('emp-password').value.trim();

            if (!name || !position || !phone || !login || !password) return;

            btnCreateEmp.disabled = true;
            btnCreateEmp.textContent = 'Збереження...';

            try {
                const response = await fetch('/api/Employee', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ FullName: name, Position: position, ContactPhone: phone, Login: login, Password: password })
                });

                if (response.ok) {
                    createEmpForm.reset();
                    empSuccess.style.display = 'block';
                    loadEmployees();
                    populateAccountantDropdowns();
                    setTimeout(() => { empSuccess.style.display = 'none'; }, 4000);
                } else {
                    const errText = await response.text();
                    try {
                        const errData = JSON.parse(errText);
                        empError.textContent = errData.message || errData.errors[Object.keys(errData.errors)[0]][0];
                    } catch { empError.textContent = errText || 'Помилка сервера.'; }
                    empError.style.display = 'block';
                }
            } catch (error) {
                empError.textContent = "Немає зв'язку з сервером.";
                empError.style.display = 'block';
            } finally {
                btnCreateEmp.disabled = false;
                btnCreateEmp.textContent = 'Створити обліковий запис';
            }
        });
    }

    // =======================================================================
    // === 4. ВКЛАДКА 2: ТРАНЗАКЦІЇ ТА КВИТАНЦІЇ =============================
    // =======================================================================
    let cachedTransactions = [];
    let currentTxFilter = 'all';

    function updateTxFilterButtons() {
        const btnAll = document.getElementById('btn-filter-tx-all');
        const btnInc = document.getElementById('btn-filter-tx-income');
        const btnExp = document.getElementById('btn-filter-tx-expense');
        if (!btnAll || !btnInc || !btnExp) return;

        btnAll.style.backgroundColor = '#e5dcc3';
        btnAll.style.color = '#3b2a1a';
        btnInc.style.backgroundColor = '#e5dcc3';
        btnInc.style.color = '#3b7a57';
        btnExp.style.backgroundColor = '#e5dcc3';
        btnExp.style.color = '#d34c3d';

        if (currentTxFilter === 'all') {
            btnAll.style.backgroundColor = '#3b2a1a';
            btnAll.style.color = '#fbf3db';
        } else if (currentTxFilter === 'надходження') {
            btnInc.style.backgroundColor = '#3b7a57';
            btnInc.style.color = '#fbf3db';
        } else if (currentTxFilter === 'витрата') {
            btnExp.style.backgroundColor = '#d34c3d';
            btnExp.style.color = '#fbf3db';
        }
    }

    function renderTransactionsTable() {
        const tbody = document.getElementById('transactions-table-body');
        if (!tbody) return;

        const filtered = cachedTransactions.filter(t => {
            if (currentTxFilter === 'all') return true;
            const typeLower = (t.type || '').toLowerCase().trim();
            return typeLower === currentTxFilter;
        });

        tbody.innerHTML = '';
        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Транзакцій за обраним фільтром не знайдено.</td></tr>';
            return;
        }

        filtered.forEach(t => {
            const isIncome = (t.type && t.type.toLowerCase() === 'надходження');
            const typeColor = isIncome ? '#3b7a57' : '#d34c3d';
            const sign = isIncome ? '+' : '-';
            tbody.innerHTML += `
                <tr>
                    <td>${t.transactionId}</td>
                    <td>${t.projectId ? `Проєкт №${t.projectId}` : '—'}</td>
                    <td>${t.contractId ? `Договір №${t.contractId}` : '—'}</td>
                    <td style="color: ${typeColor}; font-weight: bold;">${t.type}</td>
                    <td style="color: ${typeColor}; font-weight: bold;">${sign}${t.amount.toLocaleString('uk-UA')}</td>
                    <td>${t.purpose || '—'} ${t.employeeId ? `<br><small style="color:#555;">(Пр. №${t.employeeId})</small>` : ''}</td>
                    <td>${t.transactionDate}</td>
                </tr>
            `;
        });
    }

    const btnFilterTxAll = document.getElementById('btn-filter-tx-all');
    const btnFilterTxInc = document.getElementById('btn-filter-tx-income');
    const btnFilterTxExp = document.getElementById('btn-filter-tx-expense');

    if (btnFilterTxAll) {
        btnFilterTxAll.addEventListener('click', () => {
            currentTxFilter = 'all';
            updateTxFilterButtons();
            renderTransactionsTable();
        });
    }
    if (btnFilterTxInc) {
        btnFilterTxInc.addEventListener('click', () => {
            currentTxFilter = 'надходження';
            updateTxFilterButtons();
            renderTransactionsTable();
        });
    }
    if (btnFilterTxExp) {
        btnFilterTxExp.addEventListener('click', () => {
            currentTxFilter = 'витрата';
            updateTxFilterButtons();
            renderTransactionsTable();
        });
    }

    async function loadTransactions() {
        const tbody = document.getElementById('transactions-table-body');
        try {
            const response = await fetch('/api/Finance');
            if (!response.ok) throw new Error();
            const transactions = await response.json();

            let totalIncome = 0;
            let totalExpense = 0;

            transactions.forEach(t => {
                const isIncome = (t.type && t.type.toLowerCase() === 'надходження');
                if (isIncome) totalIncome += Number(t.amount || 0);
                else totalExpense += Number(t.amount || 0);
            });

            const balance = totalIncome - totalExpense;
            const incEl = document.getElementById('fin-total-income');
            const expEl = document.getElementById('fin-total-expense');
            const balEl = document.getElementById('fin-current-balance');

            if (incEl) incEl.textContent = `+${totalIncome.toLocaleString('uk-UA')} ₴`;
            if (expEl) expEl.textContent = `-${totalExpense.toLocaleString('uk-UA')} ₴`;
            if (balEl) balEl.textContent = `${balance.toLocaleString('uk-UA')} ₴`;

            transactions.sort((a, b) => b.transactionId - a.transactionId);
            cachedTransactions = transactions;
            updateTxFilterButtons();
            renderTransactionsTable();
        } catch (error) {
            tbody.innerHTML = '<tr><td colspan="7" class="error-message">Не вдалося завантажити транзакції.</td></tr>';
        }
    }

    const transForm = document.getElementById('create-transaction-form');
    if (transForm) {
        const transError = document.getElementById('trans-error');
        const btnTransSubmit = document.getElementById('btn-create-trans');
        const receiptBlock = document.getElementById('receipt-block');

        transForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            transError.style.display = 'none';

            const projectIdStr = document.getElementById('trans-project-id').value.trim();
            const contractIdStr = document.getElementById('trans-contract-id').value.trim();
            const amount = document.getElementById('trans-amount').value;
            const purpose = document.getElementById('trans-purpose').value.trim();
            const targetEmpIdStr = document.getElementById('trans-employee-id').value.trim();
            const todayDate = new Date().toISOString().split('T')[0];

            if (!amount || !purpose) return;

            btnTransSubmit.disabled = true;
            btnTransSubmit.textContent = 'Обробка...';

            try {
                const payload = {
                    Type: "витрата",
                    Amount: parseFloat(amount),
                    Purpose: purpose,
                    TransactionDate: todayDate
                };

                if (projectIdStr) payload.ProjectId = parseInt(projectIdStr);
                if (contractIdStr) payload.ContractId = parseInt(contractIdStr);
                if (targetEmpIdStr) payload.EmployeeId = parseInt(targetEmpIdStr);

                const response = await fetch('/api/Finance', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (response.ok) {
                    document.getElementById('receipt-date').textContent = todayDate;
                    document.getElementById('receipt-purpose').textContent = purpose;
                    document.getElementById('receipt-amount').textContent = parseFloat(amount).toLocaleString('uk-UA');

                    document.getElementById('receipt-project').textContent = projectIdStr || '';
                    document.getElementById('receipt-project-row').style.display = projectIdStr ? 'block' : 'none';

                    document.getElementById('receipt-contract').textContent = contractIdStr || '';
                    document.getElementById('receipt-contract-row').style.display = contractIdStr ? 'block' : 'none';

                    document.getElementById('receipt-emp').textContent = targetEmpIdStr || '';
                    document.getElementById('receipt-emp-row').style.display = targetEmpIdStr ? 'block' : 'none';

                    transForm.style.display = 'none';
                    receiptBlock.style.display = 'block';
                    loadTransactions();
                } else {
                    const errText = await response.text();
                    try {
                        const errData = JSON.parse(errText);
                        transError.textContent = errData.message || errData.errors[Object.keys(errData.errors)[0]][0];
                    } catch { transError.textContent = errText || 'Помилка сервера.'; }
                    transError.style.display = 'block';
                }
            } catch (error) {
                transError.textContent = "Немає зв'язку з сервером.";
                transError.style.display = 'block';
            } finally {
                btnTransSubmit.disabled = false;
                btnTransSubmit.textContent = 'Провести платіж';
            }
        });

        document.getElementById('btn-close-receipt').addEventListener('click', () => {
            receiptBlock.style.display = 'none';
            transForm.reset();
            transForm.style.display = 'grid';
        });
    }

    // =======================================================================
    // === 5. ВКЛАДКА 3: ПОСТАЧАЛЬНИКИ ТА ДОГОВОРИ ===========================
    // =======================================================================
    let cachedSuppliersMap = {};
    let cachedProjectsMap = {};
    let cachedContractsList = [];

    async function loadSuppliers() {
        const tbody = document.getElementById('suppliers-table-body');
        try {
            const response = await fetch('/api/Supplier');
            if (!response.ok) throw new Error();
            const suppliers = await response.json();

            cachedSuppliersMap = {};
            suppliers.forEach(s => {
                cachedSuppliersMap[s.supplierId] = s;
            });

            tbody.innerHTML = '';
            if (suppliers.length === 0) {
                tbody.innerHTML = '<tr><td colspan="4">Немає зареєстрованих постачальників.</td></tr>';
                return;
            }
            suppliers.forEach(s => {
                tbody.innerHTML += `
                    <tr>
                        <td>${s.supplierId}</td>
                        <td style="font-weight: bold;">${s.companyName}</td>
                        <td>${s.edrpouCode}</td>
                        <td>${s.contacts || '—'}</td>
                    </tr>
                `;
            });
        } catch (error) {
            tbody.innerHTML = '<tr><td colspan="4" class="error-message">Не вдалося завантажити постачальників.</td></tr>';
        }
    }

    const supForm = document.getElementById('create-supplier-form');
    if (supForm) {
        const supError = document.getElementById('sup-error');
        const supSuccess = document.getElementById('sup-success');
        const btnSupSubmit = document.getElementById('btn-create-sup');

        supForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            supError.style.display = 'none';
            supSuccess.style.display = 'none';

            const name = document.getElementById('sup-name').value.trim();
            const edrpou = document.getElementById('sup-edrpou').value.trim();
            const contacts = document.getElementById('sup-contacts').value.trim();

            if (!name || !edrpou) {
                supError.textContent = 'Будь ласка, заповніть Назву компанії та код ЄДРПОУ.';
                supError.style.display = 'block';
                return;
            }

            btnSupSubmit.disabled = true;
            btnSupSubmit.textContent = 'Обробка...';

            try {
                const response = await fetch('/api/Supplier', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ CompanyName: name, EdrpouCode: edrpou, Contacts: contacts })
                });

                if (response.ok) {
                    supForm.reset();
                    supSuccess.style.display = 'block';
                    await loadSuppliers();
                    populateAccountantDropdowns();
                    setTimeout(() => { supSuccess.style.display = 'none'; }, 4000);
                } else {
                    const errText = await response.text();
                    try {
                        const errData = JSON.parse(errText);
                        if (errData.errors) {
                            const firstKey = Object.keys(errData.errors)[0];
                            supError.textContent = errData.errors[firstKey][0];
                        } else if (errData.message) {
                            supError.textContent = errData.message;
                        } else {
                            supError.textContent = 'Помилка валідації даних.';
                        }
                    } catch {
                        supError.textContent = errText || 'Помилка сервера.';
                    }
                    supError.style.display = 'block';
                }
            } catch {
                supError.textContent = "Помилка зв'язку з сервером.";
                supError.style.display = 'block';
            } finally {
                btnSupSubmit.disabled = false;
                btnSupSubmit.textContent = 'Додати постачальника';
            }
        });
    }

    async function loadContracts() {
        const tbody = document.getElementById('contracts-table-body');
        try {
            const [response, projRes] = await Promise.all([
                fetch('/api/Contract'),
                fetch('/api/Project')
            ]);
            if (!response.ok) throw new Error();
            const contracts = await response.json();

            if (projRes.ok) {
                const projects = await projRes.json();
                cachedProjectsMap = {};
                projects.forEach(p => {
                    cachedProjectsMap[p.projectId] = p;
                });
            }

            cachedContractsList = contracts;

            tbody.innerHTML = '';
            if (contracts.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7">Жодного договору ще не зареєстровано.</td></tr>';
                return;
            }
            contracts.sort((a, b) => b.contractId - a.contractId);
            contracts.forEach(c => {
                const printBtn = `<button type="button" onclick="openContractPrint(${c.contractId})" class="btn-simple" style="padding: 2px 8px; font-size: 0.8rem; background-color: #e5dcc3; color: #3b2a1a; border-color: #3b2a1a; margin-left: 6px; cursor: pointer;">🖨️ Друк</button>`;

                let statusHtml = `<span style="color: #555; font-weight: bold;">${c.status}</span>${printBtn}`;
                if (c.status === 'чинний') {
                    statusHtml = `
                        <span style="color: #3b7a57; font-weight: bold;">${c.status}</span>
                        <button type="button" onclick="closeContract(${c.contractId})" class="btn-simple" style="padding: 2px 8px; font-size: 0.8rem; border-color: #276345; margin-left: 8px; cursor: pointer;">Завершити</button>
                        ${printBtn}
                    `;
                }

                tbody.innerHTML += `
                    <tr>
                        <td>${c.contractId}</td>
                        <td style="color: #276345; font-weight: bold;">Пост. №${c.supplierId}</td>
                        <td>Проєкт №${c.projectId}</td>
                        <td>${c.signingDate}</td>
                        <td>${c.subject}</td>
                        <td style="font-weight: bold;">${c.amount.toLocaleString('uk-UA')}</td>
                        <td>${statusHtml}</td>
                    </tr>
                `;
            });
        } catch (error) {
            tbody.innerHTML = '<tr><td colspan="7" class="error-message">Не вдалося завантажити договори.</td></tr>';
        }
    }

    window.openContractPrint = async function (contractId) {
        const contract = cachedContractsList.find(c => c.contractId === contractId);
        if (!contract) return;

        // Якщо довідник постачальників ще не підвантажений — завантажуємо
        if (!cachedSuppliersMap[contract.supplierId]) {
            try {
                const res = await fetch('/api/Supplier');
                if (res.ok) {
                    const list = await res.json();
                    list.forEach(s => { cachedSuppliersMap[s.supplierId] = s; });
                }
            } catch { }
        }

        const supplier = cachedSuppliersMap[contract.supplierId] || {
            companyName: `Постачальник №${contract.supplierId}`,
            edrpouCode: '—',
            contacts: '—'
        };
        const project = cachedProjectsMap[contract.projectId] || {
            title: `Проєкт №${contract.projectId}`
        };

        document.getElementById('cprint-id').textContent = contract.contractId;
        document.getElementById('cprint-project-id').textContent = contract.projectId;
        document.getElementById('cprint-project-id-2').textContent = contract.projectId;
        document.getElementById('cprint-date').textContent = contract.signingDate || '—';
        document.getElementById('cprint-supplier-name').textContent = supplier.companyName;
        document.getElementById('cprint-supplier-name-2').textContent = supplier.companyName;
        document.getElementById('cprint-supplier-edrpou').textContent = supplier.edrpouCode || '—';
        document.getElementById('cprint-supplier-edrpou-2').textContent = supplier.edrpouCode || '—';
        document.getElementById('cprint-supplier-contacts').textContent = supplier.contacts || '—';
        document.getElementById('cprint-project-title').textContent = project.title;
        document.getElementById('cprint-subject').textContent = contract.subject;
        document.getElementById('cprint-quantity').textContent = `${contract.quantity} од.`;
        document.getElementById('cprint-amount').textContent = `${Number(contract.amount || 0).toLocaleString('uk-UA')} грн`;
        document.getElementById('cprint-status').textContent = contract.status;

        const printBlock = document.getElementById('contract-print-block');
        if (printBlock) {
            printBlock.style.display = 'block';
            printBlock.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }

        document.body.classList.remove('print-receipt', 'print-report');
        document.body.classList.add('print-contract');
        setTimeout(() => {
            window.print();
            setTimeout(() => document.body.classList.remove('print-contract'), 500);
        }, 250);
    };

    const btnCloseContractPrint = document.getElementById('btn-close-contract-print');
    if (btnCloseContractPrint) {
        btnCloseContractPrint.addEventListener('click', () => {
            const printBlock = document.getElementById('contract-print-block');
            if (printBlock) printBlock.style.display = 'none';
        });
    }

    window.closeContract = async function (contractId) {
        if (!confirm('Ви впевнені, що хочете перевести цей договір у статус "виконано"?')) return;

        try {
            const response = await fetch(`/api/Contract/${contractId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Status: "виконано" })
            });

            if (response.ok) {
                loadContracts();
                populateAccountantDropdowns();
            } else {
                alert('Не вдалося оновити статус договору на сервері.');
            }
        } catch (error) {
            alert('Помилка зв\'язку з сервером.');
        }
    };

    const conDateInput = document.getElementById('con-date');
    if (conDateInput) {
        const todayStr = new Date().toISOString().split('T')[0];
        conDateInput.value = todayStr;
        conDateInput.max = todayStr;
        conDateInput.min = todayStr;
        conDateInput.readOnly = true;
        conDateInput.style.backgroundColor = '#e5dcc3';
        conDateInput.style.color = '#555';
        conDateInput.style.cursor = 'not-allowed';
    }

    const conForm = document.getElementById('create-contract-form');
    if (conForm) {
        const conError = document.getElementById('con-error');
        const conSuccess = document.getElementById('con-success');
        const btnConSubmit = document.getElementById('btn-create-con');

        conForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            conError.style.display = 'none';
            conSuccess.style.display = 'none';

            const supId = document.getElementById('con-supplier-id').value;
            const projId = document.getElementById('con-project-id').value;
            const date = document.getElementById('con-date').value;
            const amount = document.getElementById('con-amount').value;
            const subject = document.getElementById('con-subject').value.trim();
            const quantity = document.getElementById('con-quantity').value;

            if (!supId || !projId || !date || !amount || !subject || !quantity) {
                conError.textContent = 'Будь ласка, оберіть постачальника, проєкт та заповніть усі поля.';
                conError.style.display = 'block';
                return;
            }

            btnConSubmit.disabled = true;
            btnConSubmit.textContent = 'Обробка...';

            try {
                const response = await fetch('/api/Contract', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        SupplierId: parseInt(supId),
                        ProjectId: parseInt(projId),
                        SigningDate: date,
                        Amount: parseFloat(amount),
                        Subject: subject,
                        Quantity: parseInt(quantity)
                    })
                });

                if (response.ok) {
                    conForm.reset();
                    const todayStr = new Date().toISOString().split('T')[0];
                    conDateInput.value = todayStr;
                    conSuccess.style.display = 'block';
                    loadContracts();
                    populateAccountantDropdowns();
                    setTimeout(() => { conSuccess.style.display = 'none'; }, 4000);
                } else {
                    const errText = await response.text();
                    try {
                        const errData = JSON.parse(errText);
                        if (errData.errors) {
                            const firstKey = Object.keys(errData.errors)[0];
                            conError.textContent = errData.errors[firstKey][0];
                        } else if (errData.message) {
                            conError.textContent = errData.message;
                        } else {
                            conError.textContent = 'Помилка валідації даних.';
                        }
                    } catch {
                        conError.textContent = errText || 'Помилка створення договору.';
                    }
                    conError.style.display = 'block';
                }
            } catch {
                conError.textContent = "Помилка зв'язку з сервером.";
                conError.style.display = 'block';
            } finally {
                btnConSubmit.disabled = false;
                btnConSubmit.textContent = 'Створити договір';
            }
        });
    }

    // =======================================================================
    // === 6. ВКЛАДКА 4: ПРОЄКТИ ТА ЗАЯВКИ (МЕНЕДЖЕР) ========================
    // =======================================================================
    let cachedManagerProjects = [];
    let cachedCollectedByProject = {};

    const managerStatusFilter = document.getElementById('manager-proj-status-filter');
    if (managerStatusFilter) {
        managerStatusFilter.addEventListener('change', () => {
            renderManagerProjectsTable();
        });
    }

    function renderManagerProjectsTable() {
        const tbody = document.getElementById('manager-projects-table-body');
        if (!tbody) return;

        const filterVal = managerStatusFilter ? managerStatusFilter.value.toLowerCase() : 'all';
        const filtered = cachedManagerProjects.filter(p => {
            if (filterVal === 'all') return true;
            return (p.status || '').toLowerCase().trim() === filterVal;
        });

        if (filtered.length === 0) {
            tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Проєктів за обраним фільтром немає.</td></tr>';
            return;
        }

        tbody.innerHTML = '';
        filtered.forEach(p => {
            const budget = Number(p.approvedBudget || 0);
            const collected = Number(cachedCollectedByProject[p.projectId] || 0);
            const pct = budget > 0 ? Math.min(100, Math.round((collected / budget) * 100)) : 0;

            const statusLower = (p.status || '').toLowerCase().trim();
            let statusColor = '#3b2a1a';
            if (statusLower === 'активний') statusColor = '#b5651d';
            else if (statusLower === 'зібрано') statusColor = '#276345';
            else if (statusLower === 'захід') statusColor = '#0056b3';
            else if (statusLower === 'завершено') statusColor = '#555';

            tbody.innerHTML += `
                <tr>
                    <td style="font-weight: bold;">№ ${p.projectId}</td>
                    <td>
                        <a href="project.html?id=${p.projectId}" target="_blank" style="font-weight: bold; color: #276345; text-decoration: underline;">
                            ${p.title}
                        </a>
                    </td>
                    <td>
                        <strong>${collected.toLocaleString('uk-UA')}</strong> / ${budget.toLocaleString('uk-UA')} ₴
                        <small style="color: #555;">(${pct}%)</small>
                    </td>
                    <td>${p.startDate || '—'}</td>
                    <td>${p.endDate || '—'}</td>
                    <td style="color: ${statusColor}; font-weight: bold; text-transform: capitalize;">${p.status || '—'}</td>
                </tr>
            `;
        });
    }

    async function loadManagerProjectsTable() {
        const tbody = document.getElementById('manager-projects-table-body');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="6" style="text-align: center;">Завантаження проєктів...</td></tr>';

        try {
            const [projRes, finRes] = await Promise.all([
                fetch('/api/Project'),
                fetch('/api/Finance')
            ]);

            if (!projRes.ok) throw new Error();
            const projects = await projRes.json();
            const transactions = finRes.ok ? await finRes.json() : [];

            const collectedMap = {};
            transactions.forEach(t => {
                const isIncome = (t.type || '').toLowerCase() === 'надходження';
                if (isIncome && t.projectId) {
                    collectedMap[t.projectId] = (collectedMap[t.projectId] || 0) + Number(t.amount || 0);
                }
            });

            projects.sort((a, b) => b.projectId - a.projectId);
            cachedManagerProjects = projects;
            cachedCollectedByProject = collectedMap;

            renderManagerProjectsTable();
        } catch {
            tbody.innerHTML = '<tr><td colspan="6" class="error-message">Не вдалося завантажити список проєктів.</td></tr>';
        }
    }

    async function loadProjects() {
        setStaticManagerField();
        populateBeneficiaryDropdown();

        const container = document.getElementById('requests-container');
        try {
            const response = await fetch('/api/HelpRequest');
            if (!response.ok) throw new Error();
            const requests = await response.json();

            const newRequests = requests.filter(r => r.status && r.status.toLowerCase() === 'нове');

            container.innerHTML = '';
            if (newRequests.length === 0) {
                container.innerHTML = '<div style="padding: 20px; text-align: center; border: 2px dashed #3b2a1a;">Нових заявок немає. Можна пити каву! ☕</div>';
                return;
            }

            for (const r of newRequests) {
                let beneficiaryName = `Бенефіціар №${r.beneficiaryId}`;
                let beneficiaryPhone = "Завантаження...";

                try {
                    const benResponse = await fetch(`/api/Beneficiary/${r.beneficiaryId}`);
                    if (benResponse.ok) {
                        const benData = await benResponse.json();
                        beneficiaryName = benData.fullName || benData.name || beneficiaryName;
                        beneficiaryPhone = benData.contactPhone || benData.phone || benData.phoneNumber || "Не вказано";
                    } else {
                        beneficiaryPhone = "Дані недоступні";
                    }
                } catch {
                    beneficiaryPhone = "Помилка зв'язку";
                }

                const regDate = r.registrationDate ? new Date(r.registrationDate).toLocaleDateString('uk-UA') : 'Невідомо';
                const safeDesc = (r.needDescription || '').replace(/'/g, "\\'").replace(/"/g, "&quot;").replace(/\n/g, " ");
                const safeBenName = (beneficiaryName || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");

                const documentLinkHtml = r.documentPath
                    ? `<button type="button" onclick="alert('Імітація: Менеджер успішно переглянув та перевірив документи.');" style="color: #0056b3; font-weight: bold; border: 1px solid #b3a886; background-color: #e5dcc3; padding: 5px 10px; border-radius: 5px; cursor: pointer; font-size: 0.9rem;"> Перевірити прикріплені документи</button>`
                    : '<span style="color: #888;">Фото не додано</span>';

                container.innerHTML += `
                    <div style="border: 2px solid #3b2a1a; border-radius: 5px; background-color: #fff; padding: 20px; position: relative; margin-bottom: 15px;">
                        <div style="display: flex; justify-content: space-between; border-bottom: 2px dashed #e5dcc3; padding-bottom: 10px; margin-bottom: 15px;">
                            <span style="font-size: 1.2rem; font-weight: bold; color: #d34c3d;">Заявка №${r.requestId}</span>
                            <span style="color: #555;"> Дата реєстрації: ${regDate}</span>
                        </div>
                        
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-bottom: 20px; font-size: 1.05rem;">
                            <div><strong> Заявник:</strong> ${beneficiaryName}</div>
                            <div><strong> Телефон:</strong> <a href="tel:${beneficiaryPhone}" style="color: #276345; font-weight: bold; text-decoration: none;">${beneficiaryPhone}</a></div>
                            <div style="grid-column: span 2;"><strong> Адреса доставки:</strong> ${r.deliveryAddress || '<span style="color: #888;">Не вказана</span>'}</div>
                            <div style="grid-column: span 2; margin-top: 10px;"><strong> Підтверджуючі документи:</strong> <br><br> ${documentLinkHtml}</div>
                        </div>

                        <div style="background-color: #e5dcc3; padding: 15px; border-radius: 5px; margin-bottom: 20px; color: #3b2a1a;">
                            <strong style="display: block; margin-bottom: 5px;"> Опис проблеми та потреби:</strong>
                            <div style="font-style: italic; white-space: pre-wrap;">${r.needDescription || 'Опис відсутній...'}</div>
                        </div>

                        <div style="display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap;">
                            <button onclick="startProjectCreation(${r.requestId}, ${r.beneficiaryId}, '${safeDesc}', '${safeBenName}')" class="btn-simple" style="background-color: #276345; color: #fbf3db; border: none; font-size: 1rem; padding: 10px 20px;"> Взяти в роботу (Створити проєкт)</button>
                            <button onclick="rejectHelpRequest(${r.requestId})" class="btn-simple" style="background-color: #fbf3db; color: #d34c3d; border-color: #d34c3d; font-size: 1rem; padding: 10px 20px;"> Відхилити</button>
                            <button onclick="blockBeneficiaryFromRequest(${r.requestId}, ${r.beneficiaryId}, '${safeBenName}')" class="btn-simple" style="background-color: #8b1e1e; color: #fbf3db; border: none; font-size: 1rem; padding: 10px 20px;"> Заблокувати заявника</button>
                        </div>
                    </div>
                `;
            }
        } catch (error) {
            container.innerHTML = '<div class="error-message">Не вдалося завантажити заявки з бази. Перевірте з\'єднання.</div>';
        }
    }

    window.rejectHelpRequest = async function (requestId) {
        if (!confirm('Ви впевнені, що хочете відхилити цю заявку?')) return;
        try {
            const employeeId = parseInt(localStorage.getItem('employeeId'));
            const response = await fetch(`/api/HelpRequest/${requestId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Status: "відхилено", EmployeeId: employeeId })
            });

            if (response.ok) loadProjects();
            else alert('Не вдалося оновити статус заявки.');
        } catch (error) { alert('Помилка зв\'язку з сервером.'); }
    };

    window.blockBeneficiaryFromRequest = async function (requestId, beneficiaryId, beneficiaryName) {
        if (!confirm(`Ви впевнені, що хочете НАЗАВЖДИ заблокувати заявника "${beneficiaryName}" (Бенефіціар №${beneficiaryId}) та відхилити всі його нові заявки?`)) {
            return;
        }

        try {
            const currentEmployeeId = parseInt(localStorage.getItem('employeeId'));

            await fetch(`/api/HelpRequest/${requestId}/status`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ Status: "відхилено", EmployeeId: currentEmployeeId })
            });

            const blockRes = await fetch(`/api/Beneficiary/${beneficiaryId}`, {
                method: 'DELETE'
            });

            if (blockRes.ok) {
                const resText = await blockRes.text();
                let msg = 'Бенефіціара успішно заблоковано назавжди!';
                try {
                    const data = JSON.parse(resText);
                    if (data.message) msg = data.message;
                } catch {
                    if (resText) msg = resText;
                }
                alert(msg);
                loadProjects();
            } else {
                const errText = await blockRes.text();
                alert(errText || 'Не вдалося заблокувати бенефіціара.');
            }
        } catch (error) {
            alert("Помилка зв'язку з сервером.");
        }
    };

    let currentProcessingRequestId = null;

    window.startProjectCreation = function (requestId, beneficiaryId, description, beneficiaryName) {
        currentProcessingRequestId = requestId;
        setStaticManagerField();
        const benSel = document.getElementById('proj-beneficiary-id');
        if (benSel) {
            const hasOption = Array.from(benSel.options).some(opt => String(opt.value) === String(beneficiaryId));
            if (!hasOption && beneficiaryId) {
                const opt = document.createElement('option');
                opt.value = beneficiaryId;
                opt.textContent = `№${beneficiaryId} — ${beneficiaryName || 'Бенефіціар №' + beneficiaryId}`;
                benSel.appendChild(opt);
            }
            benSel.value = beneficiaryId;
        }
        document.getElementById('proj-description').value = `[Оригінальний запит бенефіціара №${requestId}]:\n${description}\n\n---\n(Тут ви можете відредагувати цей текст для публікації збору на сайті...)`;

        const formTitle = document.querySelector('#tab-projects .admin-card h3');
        if (formTitle) {
            formTitle.innerHTML = ` Створення проєкту (Обробка заявки №${requestId})`;
            formTitle.style.color = '#d34c3d';
        }

        document.getElementById('tab-projects').scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => { document.getElementById('proj-title').focus(); }, 600);
    };

    const createProjForm = document.getElementById('create-project-form');
    if (createProjForm) {
        const projError = document.getElementById('proj-error');
        const projSuccess = document.getElementById('proj-success');
        const btnCreateProj = document.getElementById('btn-create-proj');

        createProjForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            projError.style.display = 'none';
            projSuccess.style.display = 'none';

            const title = document.getElementById('proj-title').value.trim();
            const budget = document.getElementById('proj-budget').value;
            const description = document.getElementById('proj-description').value.trim();
            const beneficiaryIdStr = document.getElementById('proj-beneficiary-id').value.trim();

            if (!title || !budget || !description) return;

            btnCreateProj.disabled = true;
            btnCreateProj.textContent = 'Обробка...';

            try {
                const currentEmployeeId = parseInt(localStorage.getItem('employeeId'));
                const payload = {
                    Title: title,
                    ApprovedBudget: parseFloat(budget),
                    Description: description,
                    Status: "активний",
                    StartDate: new Date().toISOString().split('T')[0],
                    EndDate: null,
                    EmployeeId: currentEmployeeId
                };

                if (beneficiaryIdStr) payload.BeneficiaryId = parseInt(beneficiaryIdStr);
                if (currentProcessingRequestId !== null) payload.HelpRequestId = parseInt(currentProcessingRequestId);

                const response = await fetch('/api/Project', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (response.ok) {
                    currentProcessingRequestId = null;
                    const formTitle = document.querySelector('#tab-projects .admin-card h3');
                    if (formTitle) {
                        formTitle.innerHTML = `Створення проєкту`;
                        formTitle.style.color = '#3b7a57';
                    }

                    createProjForm.reset();
                    setStaticManagerField();
                    projSuccess.style.display = 'block';
                    populateAccountantDropdowns();
                    setTimeout(() => { loadProjects(); }, 500);
                    setTimeout(() => { projSuccess.style.display = 'none'; }, 4000);
                } else {
                    const errText = await response.text();
                    try {
                        const errData = JSON.parse(errText);
                        if (errData.errors) {
                            const firstKey = Object.keys(errData.errors)[0];
                            projError.textContent = errData.errors[firstKey][0];
                        } else if (errData.message) projError.textContent = errData.message;
                        else projError.textContent = 'Помилка створення проєкту.';
                    } catch { projError.textContent = errText || 'Помилка сервера.'; }
                    projError.style.display = 'block';
                }
            } catch {
                projError.textContent = "Помилка зв'язку з сервером.";
                projError.style.display = 'block';
            } finally {
                btnCreateProj.disabled = false;
                btnCreateProj.textContent = 'Створити проєкт';
            }
        });
    }

    // =======================================================================
    // === 7. ВКЛАДКА 5: ВОЛОНТЕРИ ТА ЗАХОДИ (КООРДИНАТОР) ===================
    // =======================================================================
    async function loadVolunteerProjects() {
        const container = document.getElementById('volunteer-projects-container');
        try {
            const response = await fetch('/api/Project');
            if (!response.ok) throw new Error();
            const allProjects = await response.json();

            const collectedProjects = allProjects.filter(p => p.status && p.status.toLowerCase() === 'зібрано');

            let allContracts = [];
            try {
                const contractsResponse = await fetch('/api/Contract');
                if (contractsResponse.ok) {
                    allContracts = await contractsResponse.json();
                }
            } catch (e) {
                console.warn('Не вдалося завантажити договори.');
            }

            const readyProjects = collectedProjects.filter(p => {
                const pendingContracts = allContracts.filter(c => c.projectId === p.projectId && c.status.toLowerCase() === 'чинний');
                return pendingContracts.length === 0;
            });

            container.innerHTML = '';

            if (collectedProjects.length > 0 && readyProjects.length === 0) {
                container.innerHTML = '<div style="padding: 20px; text-align: center; border: 2px dashed #d34c3d; color: #d34c3d;">Є проєкти, на які зібрано кошти, але закупівлі ще не завершено. Дочекайтеся, поки бухгалтер закриє всі договори.</div>';
                return;
            }

            if (readyProjects.length === 0) {
                container.innerHTML = '<div style="padding: 20px; text-align: center; border: 2px dashed #3b2a1a;">Наразі немає проєктів, готових до створення заходу.</div>';
                return;
            }

            for (const p of readyProjects) {
                const safeTitle = (p.title || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");
                const safeDesc = (p.description || '').replace(/'/g, "\\'").replace(/"/g, "&quot;").replace(/\n/g, " ");

                container.innerHTML += `
                    <div style="border: 2px solid #3b7a57; border-radius: 5px; background-color: #fff; padding: 20px; box-shadow: 2px 2px 0px #e5dcc3; margin-bottom: 15px;">
                        <div style="font-size: 1.3rem; font-weight: bold; color: #3b7a57; margin-bottom: 10px;">Проєкт №${p.projectId}: ${p.title}</div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 15px;">
                            <div><strong>Бюджет:</strong> ${p.approvedBudget.toLocaleString('uk-UA')} ₴</div>
                            <div><strong>Статус:</strong> <span style="color: #3b7a57; font-weight: bold;">Готовий до реалізації</span></div>
                        </div>
                        <div style="background-color: #fbf3db; padding: 15px; border-radius: 5px; margin-bottom: 15px;">
                            <strong>Опис проєкту:</strong>
                            <div style="margin-top: 5px; font-style: italic; white-space: pre-wrap;">${p.description}</div>
                        </div>
                        
                        <div style="display: flex; justify-content: flex-end;">
                            <button onclick="startEventCreation(${p.projectId}, '${safeTitle}', '${safeDesc}', ${p.beneficiaryId || null}, ${p.helpRequestId || null})" class="btn-simple" style="background-color: #3b7a57; color: #fbf3db; border: none; padding: 10px 20px; font-size: 1rem;">
                                  Створити волонтерський захід
                            </button>
                        </div>
                    </div>
                `;
            }
        } catch (error) {
            container.innerHTML = '<div class="error-message">Не вдалося завантажити готові проєкти. Перевірте з\'єднання.</div>';
        }
    }

    window.startEventCreation = async function (projectId, projectTitle, projectDesc, beneficiaryId, helpRequestId) {
        document.getElementById('event-creation-card').style.display = 'block';
        document.getElementById('volunteer-list-card').style.display = 'none';
        document.getElementById('create-event-form').reset();

        document.getElementById('event-project-id').value = projectId;
        document.getElementById('event-proj-title').textContent = `№${projectId} - ${projectTitle}`;
        document.getElementById('event-title').value = `Роботи по проєкту: ${projectTitle}`;

        let pulledAddress = "";
        let pulledPhone = "";

        if (helpRequestId) {
            try {
                const reqResponse = await fetch(`/api/HelpRequest/${helpRequestId}`);
                if (reqResponse.ok) {
                    const reqData = await reqResponse.json();
                    if (reqData.deliveryAddress) pulledAddress = reqData.deliveryAddress;
                }
            } catch (e) { console.warn("Не вдалося завантажити адресу з запиту"); }
        }

        if (beneficiaryId) {
            try {
                const benResponse = await fetch(`/api/Beneficiary/${beneficiaryId}`);
                if (benResponse.ok) {
                    const benData = await benResponse.json();
                    if (benData.contactPhone) pulledPhone = benData.contactPhone;
                    if (benData.phoneNumber) pulledPhone = benData.phoneNumber;
                    if (benData.phone) pulledPhone = benData.phone;
                }
            } catch (e) { console.warn("Не вдалося завантажити телефон бенефіціара"); }
        }

        if (pulledAddress) {
            document.getElementById('event-location').value = pulledAddress;
        }

        let modifiedDesc = projectDesc;
        if (pulledPhone) {
            modifiedDesc = `[Телефон бенефіціара: ${pulledPhone}]\n\n${projectDesc}`;
        }
        document.getElementById('event-proj-desc').textContent = modifiedDesc;

        document.getElementById('tab-volunteers').scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => { document.getElementById('event-datetime').focus(); }, 600);
    };

    const btnCancelEvent = document.getElementById('btn-cancel-event');
    if (btnCancelEvent) {
        btnCancelEvent.addEventListener('click', () => {
            document.getElementById('create-event-form').reset();
            document.getElementById('event-creation-card').style.display = 'none';
            document.getElementById('volunteer-list-card').style.display = 'block';
        });
    }

    const createEventForm = document.getElementById('create-event-form');
    if (createEventForm) {
        const eventError = document.getElementById('event-error');
        const eventSuccess = document.getElementById('event-success');
        const btnCreateEvent = document.getElementById('btn-create-event');

        createEventForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            eventError.style.display = 'none';
            eventSuccess.style.display = 'none';

            const projectId = document.getElementById('event-project-id').value;
            const title = document.getElementById('event-title').value.trim();
            const datetime = document.getElementById('event-datetime').value;
            const location = document.getElementById('event-location').value.trim();
            const spots = document.getElementById('event-spots').value;
            const contactPhone = document.getElementById('event-contact-phone').value.trim();
            const rawDescription = document.getElementById('event-description').value.trim();

            if (!projectId || !title || !datetime || !location || !rawDescription || !spots) return;

            const selectedDate = new Date(datetime);
            const currentDate = new Date();

            if (selectedDate <= currentDate) {
                eventError.textContent = 'Помилка: Дата та час заходу не можуть бути в минулому!';
                eventError.style.display = 'block';
                return;
            }

            const finalDescription = `[Кількість місць: ${spots}]\n[Контактний телефон організатора: ${contactPhone}]\n\n${rawDescription}`;

            btnCreateEvent.disabled = true;
            btnCreateEvent.textContent = 'Публікація...';

            try {
                const currentEmployeeId = parseInt(localStorage.getItem('employeeId'));

                const payload = {
                    ProjectId: parseInt(projectId),
                    EmployeeId: currentEmployeeId,
                    Title: title,
                    EventDate: datetime,
                    Location: location,
                    Description: finalDescription
                };

                const response = await fetch('/api/Event', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                if (response.ok) {
                    createEventForm.reset();
                    eventSuccess.style.display = 'block';

                    setTimeout(() => {
                        eventSuccess.style.display = 'none';
                        document.getElementById('event-creation-card').style.display = 'none';
                        document.getElementById('volunteer-list-card').style.display = 'block';
                        loadVolunteerProjects();
                    }, 3000);
                } else {
                    const errText = await response.text();
                    eventError.textContent = errText || 'Помилка створення заходу.';
                    eventError.style.display = 'block';
                }
            } catch {
                eventError.textContent = "Помилка зв'язку з сервером.";
                eventError.style.display = 'block';
            } finally {
                btnCreateEvent.disabled = false;
                btnCreateEvent.textContent = 'Опублікувати захід';
            }
        });
    }

    // =======================================================================
    // === 8. ВКЛАДКА 6: ОБЛІК ГОДИН ВОЛОНТЕРІВ ТА ЗАВЕРШЕННЯ ПРОЄКТУ ========
    // =======================================================================
    let currentAttendanceProjectId = null;
    let currentAttendanceParticipationIds = [];

    async function loadActiveEvents() {
        const container = document.getElementById('active-events-container');
        try {
            const [response, projResponse] = await Promise.all([
                fetch('/api/Event'),
                fetch('/api/Project')
            ]);
            if (!response.ok) throw new Error();

            const allEvents = await response.json();
            const allProjects = projResponse.ok ? await projResponse.json() : [];

            const projectTitleMap = {};
            allProjects.forEach(p => {
                projectTitleMap[p.projectId] = p.title;
            });

            const activeEvents = allEvents.filter(e => e.projectStatus && e.projectStatus.toLowerCase() === 'захід');

            container.innerHTML = '';
            if (activeEvents.length === 0) {
                container.innerHTML = '<div style="padding: 20px; text-align: center; border: 2px dashed #3b2a1a;">Наразі немає активних заходів для обліку.</div>';
                return;
            }

            activeEvents.forEach(ev => {
                const safeTitle = (ev.title || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");
                const projTitle = projectTitleMap[ev.projectId] || `Проєкт №${ev.projectId}`;
                const safeProjTitle = projTitle.replace(/'/g, "\\'").replace(/"/g, "&quot;");
                const evDate = new Date(ev.eventDate).toLocaleString('uk-UA', {
                    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
                });

                container.innerHTML += `
                    <div style="border: 2px solid #3b2a1a; border-radius: 5px; background-color: #fff; padding: 20px; display: flex; justify-content: space-between; align-items: center; box-shadow: 2px 2px 0px #e5dcc3;">
                        <div>
                            <div style="font-size: 0.9rem; font-weight: bold; color: #276345; margin-bottom: 4px;">Проєкт №${ev.projectId}: ${projTitle}</div>
                            <div style="font-size: 1.2rem; font-weight: bold; color: #d34c3d; margin-bottom: 5px;">${ev.title}</div>
                            <div style="color: #555; font-size: 0.9rem;">${evDate} | ${ev.location}</div>
                        </div>
                        <button onclick="openAttendancePanel(${ev.eventId}, ${ev.projectId}, '${safeTitle}', '${evDate}', '${safeProjTitle}')" class="btn-simple" style="background-color: #d34c3d; color: #fbf3db; border: none; padding: 8px 15px;">
                            Відмітити волонтерів
                        </button>
                    </div>
                `;
            });
        } catch (error) {
            container.innerHTML = '<div class="error-message">Не вдалося завантажити активні заходи. Перевірте з\'єднання.</div>';
        }
    }

    const btnBackToEvents = document.getElementById('btn-back-to-events');
    if (btnBackToEvents) {
        btnBackToEvents.addEventListener('click', () => {
            currentAttendanceProjectId = null;
            currentAttendanceParticipationIds = [];
            document.getElementById('event-attendance-card').style.display = 'none';
            document.getElementById('active-events-list-card').style.display = 'block';
        });
    }

    const btnCompleteProject = document.getElementById('btn-complete-project');
    if (btnCompleteProject) {
        btnCompleteProject.addEventListener('click', async () => {
            if (!currentAttendanceProjectId) return;

            const currentEmployeeId = parseInt(localStorage.getItem('employeeId'));
            const updatesToSend = [];

            for (const participationId of currentAttendanceParticipationIds) {
                const statusEl = document.getElementById(`status-${participationId}`);
                const hoursEl = document.getElementById(`hours-${participationId}`);
                if (!statusEl || !hoursEl) continue;

                const newStatus = statusEl.value;
                const rawHours = parseFloat(hoursEl.value) || 0;

                if (newStatus === 'був присутній' && (rawHours < 0 || rawHours > 24)) {
                    alert('Помилка: кількість годин має бути від 0 до 24 для кожного присутнього волонтера.');
                    hoursEl.focus();
                    return;
                }

                updatesToSend.push({
                    participationId,
                    payload: {
                        StatusPresence: newStatus,
                        HoursWorked: newStatus === 'був присутній' ? rawHours : 0,
                        EmployeeId: currentEmployeeId
                    }
                });
            }

            if (!confirm('Зберегти відмітки, нарахувати години всім волонтерам та завершити проєкт?')) return;

            btnCompleteProject.disabled = true;
            btnCompleteProject.textContent = 'Збереження та завершення...';

            try {
                for (const item of updatesToSend) {
                    const saveRes = await fetch(`/api/VolunteerParticipation/${item.participationId}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(item.payload)
                    });

                    if (!saveRes.ok) {
                        const errText = await saveRes.text();
                        throw new Error(errText || `Не вдалося зберегти дані для запису №${item.participationId}.`);
                    }
                }

                const completeRes = await fetch(`/api/Event/project/${currentAttendanceProjectId}/complete`, {
                    method: 'PUT'
                });

                if (completeRes.ok) {
                    const data = await completeRes.json();
                    alert(data.message || 'Години нараховано, проєкт успішно завершено!');
                    currentAttendanceProjectId = null;
                    currentAttendanceParticipationIds = [];
                    document.getElementById('event-attendance-card').style.display = 'none';
                    document.getElementById('active-events-list-card').style.display = 'block';
                    loadActiveEvents();
                } else {
                    const errText = await completeRes.text();
                    alert(errText || 'Години збережено, але не вдалося завершити проєкт.');
                }
            } catch (error) {
                alert(`Помилка: ${error.message || "немає зв'язку з сервером."}`);
            } finally {
                btnCompleteProject.disabled = false;
                btnCompleteProject.textContent = 'Завершити проєкт';
            }
        });
    }

    window.openAttendancePanel = async function (eventId, projectId, eventTitle, eventDate, projectTitle) {
        currentAttendanceProjectId = projectId;
        currentAttendanceParticipationIds = [];

        document.getElementById('active-events-list-card').style.display = 'none';
        document.getElementById('event-attendance-card').style.display = 'block';

        const projInfoEl = document.getElementById('attendance-project-info');
        if (projInfoEl) {
            const displayTitle = projectTitle || `Проєкт №${projectId}`;
            projInfoEl.innerHTML = `Проєкт №${projectId}: <a href="project.html?id=${projectId}" target="_blank" style="color: #276345; text-decoration: underline;">${displayTitle}</a>`;
        }

        document.getElementById('attendance-event-title').textContent = eventTitle;
        document.getElementById('attendance-event-date').textContent = eventDate;

        const tbody = document.getElementById('attendance-table-body');
        tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Завантаження списку волонтерів...</td></tr>';

        try {
            const [partRes, volRes] = await Promise.all([
                fetch(`/api/VolunteerParticipation/event/${eventId}`),
                fetch('/api/Volunteer')
            ]);

            if (!partRes.ok) {
                if (partRes.status === 404) {
                    tbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">На цей захід ще не записався жоден волонтер.</td></tr>';
                } else {
                    throw new Error();
                }
                return;
            }

            const participations = await partRes.json();
            const allVolunteers = volRes.ok ? await volRes.json() : [];

            const volunteerUserMap = {};
            allVolunteers.forEach(v => {
                volunteerUserMap[v.volunteerId] = v.userId;
            });

            const volunteerNames = {};
            await Promise.all(participations.map(async (p) => {
                const uId = volunteerUserMap[p.volunteerId];
                if (!uId) {
                    volunteerNames[p.volunteerId] = 'Невідомо';
                    return;
                }
                try {
                    const userRes = await fetch(`/api/User/${uId}`);
                    if (userRes.ok) {
                        const userData = await userRes.json();
                        volunteerNames[p.volunteerId] = userData.fullName || 'Без імені';
                    } else {
                        volunteerNames[p.volunteerId] = 'Невідомо';
                    }
                } catch {
                    volunteerNames[p.volunteerId] = 'Невідомо';
                }
            }));

            tbody.innerHTML = '';

            participations.forEach(p => {
                currentAttendanceParticipationIds.push(p.participationId);

                const isRegistered = p.statusPresence === 'зареєстровано' ? 'selected' : '';
                const isPresent = p.statusPresence === 'був присутній' ? 'selected' : '';
                const isAbsent = p.statusPresence === "не з'явився" ? 'selected' : '';
                const hours = p.hoursWorked || 0;
                const fullName = volunteerNames[p.volunteerId] || 'Невідомо';

                tbody.innerHTML += `
                    <tr>
                        <td style="font-weight: bold; font-size: 1.05rem;">№ ${p.volunteerId}</td>
                        <td style="font-weight: bold;">${fullName}</td>
                        <td>
                            <select id="status-${p.participationId}" class="retro-input" style="padding: 5px; width: 100%;" onchange="toggleHoursInput(${p.participationId})">
                                <option value="зареєстровано" ${isRegistered}>Зареєстровано</option>
                                <option value="був присутній" ${isPresent}>Був присутній</option>
                                <option value="не з'явився" ${isAbsent}>Не з'явився</option>
                            </select>
                        </td>
                        <td>
                            <input type="number" id="hours-${p.participationId}" class="retro-input" value="${hours}" min="0" max="24" step="0.5" style="padding: 5px; width: 80px;" ${isPresent ? '' : 'disabled'}>
                        </td>
                    </tr>
                `;
            });
        } catch (error) {
            tbody.innerHTML = '<tr><td colspan="4" class="error-message">Не вдалося завантажити список волонтерів.</td></tr>';
        }
    };

    window.toggleHoursInput = function (participationId) {
        const status = document.getElementById(`status-${participationId}`).value;
        const hoursInput = document.getElementById(`hours-${participationId}`);

        if (status === 'був присутній') {
            hoursInput.disabled = false;
        } else {
            hoursInput.value = 0;
            hoursInput.disabled = true;
        }
    };

    // =======================================================================
    // === 9. ВКЛАДКА 7: РЕЄСТР ВОЛОНТЕРІВ ТА БЛОКУВАННЯ =====================
    // =======================================================================
    async function loadAllVolunteers() {
        const tbody = document.getElementById('volunteers-list-body');
        if (!tbody) return;
        tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Завантаження списку волонтерів...</td></tr>';

        try {
            const [volRes, partRes] = await Promise.all([
                fetch('/api/Volunteer'),
                fetch('/api/VolunteerParticipation')
            ]);

            if (!volRes.ok) throw new Error();
            const volunteers = await volRes.json();
            const allParticipations = partRes.ok ? await partRes.json() : [];

            if (volunteers.length === 0) {
                tbody.innerHTML = '<tr><td colspan="7" style="text-align: center;">Зареєстрованих волонтерів ще немає.</td></tr>';
                return;
            }

            const noShowCounts = {};
            allParticipations.forEach(p => {
                const status = (p.statusPresence || '').toLowerCase().trim();
                if (status === "не з'явився") {
                    noShowCounts[p.volunteerId] = (noShowCounts[p.volunteerId] || 0) + 1;
                }
            });

            const enriched = await Promise.all(volunteers.map(async (v) => {
                let fullName = `Користувач №${v.userId}`;
                let phone = '—';
                try {
                    const userRes = await fetch(`/api/User/${v.userId}`);
                    if (userRes.ok) {
                        const u = await userRes.json();
                        fullName = u.fullName || fullName;
                        phone = u.phone || '—';
                    }
                } catch { }
                return {
                    ...v,
                    fullName,
                    phone,
                    noShows: noShowCounts[v.volunteerId] || 0
                };
            }));

            tbody.innerHTML = '';
            enriched.forEach(v => {
                const isBlocked = (v.status || '').toLowerCase() === 'заблокований';
                const safeName = (v.fullName || '').replace(/'/g, "\\'").replace(/"/g, "&quot;");

                const noShowsHtml = v.noShows > 0
                    ? `<span style="color: #d34c3d; font-weight: bold;">${v.noShows}</span>`
                    : `<span>0</span>`;

                const statusHtml = isBlocked
                    ? `<span style="color: #d34c3d; font-weight: bold;">Заблокований</span>`
                    : `<span style="color: #3b7a57; font-weight: bold;">Активний</span>`;

                const actionHtml = isBlocked
                    ? `<span style="color: #888; font-size: 0.9rem;">Заблоковано назавжди</span>`
                    : `<button onclick="blockVolunteer(${v.volunteerId}, '${safeName}')" class="btn-simple" style="padding: 4px 10px; font-size: 0.85rem; background-color: #d34c3d; color: #fbf3db; border: none;">Заблокувати</button>`;

                tbody.innerHTML += `
                    <tr>
                        <td style="font-weight: bold;">№ ${v.volunteerId}</td>
                        <td style="font-weight: bold;">${v.fullName}</td>
                        <td>${v.phone}</td>
                        <td>${v.rating ?? 0}</td>
                        <td>${noShowsHtml}</td>
                        <td>${statusHtml}</td>
                        <td>${actionHtml}</td>
                    </tr>
                `;
            });
        } catch {
            tbody.innerHTML = '<tr><td colspan="7" class="error-message">Не вдалося завантажити список волонтерів.</td></tr>';
        }
    }

    window.blockVolunteer = async function (volunteerId, fullName) {
        if (!confirm(`Ви впевнені, що хочете НАЗАВЖДИ заблокувати волонтера "${fullName}" (№${volunteerId})? Цю дію неможливо скасувати.`)) {
            return;
        }

        try {
            const res = await fetch(`/api/Volunteer/${volunteerId}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                alert('Волонтера успішно заблоковано назавжди.');
                loadAllVolunteers();
            } else {
                const errText = await res.text();
                alert(errText || 'Помилка при блокуванні волонтера.');
            }
        } catch {
            alert("Помилка зв'язку з сервером.");
        }
    };

    // =======================================================================
    // === 10. ВКЛАДКА 8: ЗВІТНІСТЬ ТА АНАЛІТИКА (ДПС / АУДИТ) ===============
    // =======================================================================
    const reportPeriodType = document.getElementById('report-period-type');
    const reportMonthWrap = document.getElementById('report-month-wrap');
    const reportMonthInput = document.getElementById('report-month-input');
    const btnRefreshReport = document.getElementById('btn-refresh-report');

    if (reportMonthInput) {
        const now = new Date();
        reportMonthInput.value = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    }

    if (reportPeriodType) {
        reportPeriodType.addEventListener('change', () => {
            if (reportMonthWrap) {
                reportMonthWrap.style.display = reportPeriodType.value === 'month' ? 'block' : 'none';
            }
            loadAnalyticsReport();
        });
    }

    if (btnRefreshReport) {
        btnRefreshReport.addEventListener('click', () => loadAnalyticsReport());
    }

    async function loadAnalyticsReport() {
        const periodType = reportPeriodType ? reportPeriodType.value : 'month';
        const selectedMonth = reportMonthInput ? reportMonthInput.value : '';

        const monthNamesUk = [
            'Січень', 'Лютий', 'Березень', 'Квітень', 'Травень', 'Червень',
            'Липень', 'Серпень', 'Вересень', 'Жовтень', 'Листопад', 'Грудень'
        ];

        let periodLabel = 'За весь час діяльності';
        if (periodType === 'month' && selectedMonth) {
            const [y, m] = selectedMonth.split('-');
            periodLabel = `${monthNamesUk[parseInt(m, 10) - 1]} ${y} р.`;
        }

        const matchesPeriod = (dateStr) => {
            if (periodType === 'all') return true;
            if (!dateStr || !selectedMonth) return false;
            return String(dateStr).startsWith(selectedMonth);
        };

        const expensesTbody = document.getElementById('doc-expenses-tbody');
        if (expensesTbody) {
            expensesTbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Формування звіту...</td></tr>';
        }

        try {
            const [finRes, projRes, reqRes, evRes, partRes, volRes] = await Promise.all([
                fetch('/api/Finance'),
                fetch('/api/Project'),
                fetch('/api/HelpRequest'),
                fetch('/api/Event'),
                fetch('/api/VolunteerParticipation'),
                fetch('/api/Volunteer')
            ]);

            const transactions = finRes.ok ? await finRes.json() : [];
            const projects = projRes.ok ? await projRes.json() : [];
            const requests = reqRes.ok ? await reqRes.json() : [];
            const events = evRes.ok ? await evRes.json() : [];
            const participations = partRes.ok ? await partRes.json() : [];
            const volunteers = volRes.ok ? await volRes.json() : [];

            const periodTx = transactions.filter(t => matchesPeriod(t.transactionDate));
            let income = 0;
            let incomeCount = 0;
            let projExpense = 0;
            let adminExpense = 0;
            const expenseRows = [];

            periodTx.forEach(t => {
                const amount = Number(t.amount || 0);
                const isIncome = (t.type || '').toLowerCase() === 'надходження';
                if (isIncome) {
                    income += amount;
                    incomeCount++;
                } else {
                    const isProjectRelated = Boolean(t.projectId || t.contractId);
                    if (isProjectRelated) {
                        projExpense += amount;
                    } else {
                        adminExpense += amount;
                    }
                    expenseRows.push({
                        date: t.transactionDate || '—',
                        purpose: t.purpose || '—',
                        category: isProjectRelated
                            ? `Цільові (${t.projectId ? `Проєкт №${t.projectId}` : `Договір №${t.contractId}`})`
                            : 'Адміністративні витрати',
                        amount
                    });
                }
            });

            const totalExpense = projExpense + adminExpense;
            const balance = income - totalExpense;
            const adminPct = income > 0 ? ((adminExpense / income) * 100) : (adminExpense > 0 ? 100 : 0);
            const isWithinLimit = adminPct <= 20;

            const periodProjects = projects.filter(p =>
                periodType === 'all' ||
                matchesPeriod(p.startDate) ||
                matchesPeriod(p.endDate)
            );
            const doneProjects = periodProjects.filter(p => (p.status || '').toLowerCase() === 'завершено').length;
            const activeProjects = periodProjects.length - doneProjects;
            const successRate = periodProjects.length > 0 ? Math.round((doneProjects / periodProjects.length) * 100) : 0;

            const periodRequests = requests.filter(r => matchesPeriod(r.registrationDate));
            const reqApproved = periodRequests.filter(r => (r.status || '').toLowerCase() === 'схвалено').length;
            const reqRejected = periodRequests.filter(r => (r.status || '').toLowerCase() === 'відхилено').length;
            const reqNew = periodRequests.filter(r => (r.status || '').toLowerCase() === 'нове').length;

            const eventsMap = {};
            events.forEach(ev => { eventsMap[ev.eventId] = ev; });

            const periodEvents = events.filter(ev => matchesPeriod(ev.eventDate));
            let periodHours = 0;
            participations.forEach(p => {
                const ev = eventsMap[p.eventId];
                if (periodType === 'all' || (ev && matchesPeriod(ev.eventDate))) {
                    periodHours += Number(p.hoursWorked || 0);
                }
            });
            const activeVolunteersCount = volunteers.filter(v => (v.status || '').toLowerCase() !== 'заблокований').length;

            const fmt = (n) => n.toLocaleString('uk-UA', { minimumFractionDigits: 0, maximumFractionDigits: 2 });

            document.getElementById('rep-kpi-income').textContent = `+${fmt(income)} ₴`;
            document.getElementById('rep-kpi-income-count').textContent = `Надходжень: ${incomeCount}`;
            document.getElementById('rep-kpi-proj-exp').textContent = `${fmt(projExpense)} ₴`;
            document.getElementById('rep-kpi-admin-exp').textContent = `${fmt(adminExpense)} ₴`;
            document.getElementById('rep-kpi-admin-pct').textContent = `${adminPct.toFixed(1)}% від доходу (${isWithinLimit ? 'У нормі ≤ 20%' : 'УВАГА: перевищено 20%!'})`;
            document.getElementById('rep-kpi-proj-done').textContent = `${doneProjects} / ${periodProjects.length}`;
            document.getElementById('rep-kpi-vol-hours').textContent = `Успішність: ${successRate}% | Волонтери: ${periodHours} год.`;

            document.getElementById('doc-period-label').textContent = periodLabel;
            document.getElementById('doc-generated-date').textContent = new Date().toLocaleDateString('uk-UA');
            document.getElementById('doc-author-name').textContent = employeeName || '_________________';

            document.getElementById('doc-income').textContent = fmt(income);
            document.getElementById('doc-income-note').textContent = `Кількість благодійних внесків: ${incomeCount}`;
            document.getElementById('doc-proj-exp').textContent = fmt(projExpense);
            document.getElementById('doc-admin-exp').textContent = fmt(adminExpense);
            document.getElementById('doc-admin-compliance').innerHTML = isWithinLimit
                ? `Частка: <strong>${adminPct.toFixed(1)}%</strong> — відповідає вимогам ст. 16 ЗУ (≤ 20%)`
                : `<span style="color: #b00020; font-weight: bold;">Частка: ${adminPct.toFixed(1)}% — ПЕРЕВИЩЕННЯ законодавчого ліміту 20%!</span>`;
            document.getElementById('doc-total-exp').textContent = fmt(totalExpense);
            document.getElementById('doc-balance').textContent = fmt(balance);

            document.getElementById('doc-proj-total').textContent = periodProjects.length;
            document.getElementById('doc-proj-breakdown').textContent = `Успішно завершено: ${doneProjects} (${successRate}%) | Активні / збір / захід: ${activeProjects}`;
            document.getElementById('doc-req-total').textContent = periodRequests.length;
            document.getElementById('doc-req-breakdown').textContent = `Схвалено: ${reqApproved} | Відхилено: ${reqRejected} | На розгляді: ${reqNew}`;
            document.getElementById('doc-events-total').textContent = periodEvents.length;
            document.getElementById('doc-vol-breakdown').textContent = `Відпрацьовано волонтерами: ${periodHours} год. | Активних волонтерів у фонді: ${activeVolunteersCount}`;

            if (expensesTbody) {
                if (expenseRows.length === 0) {
                    expensesTbody.innerHTML = '<tr><td colspan="4" style="text-align: center;">Витратних операцій за обраний період не зафіксовано.</td></tr>';
                } else {
                    expenseRows.sort((a, b) => String(b.date).localeCompare(String(a.date)));
                    expensesTbody.innerHTML = '';
                    expenseRows.forEach(row => {
                        expensesTbody.innerHTML += `
                            <tr>
                                <td>${row.date}</td>
                                <td>${row.purpose}</td>
                                <td>${row.category}</td>
                                <td style="font-weight: bold;">${fmt(row.amount)}</td>
                            </tr>
                        `;
                    });
                }
            }
        } catch (err) {
            if (expensesTbody) {
                expensesTbody.innerHTML = '<tr><td colspan="4" style="color: #b00020; text-align: center;">Не вдалося сформувати звіт. Перевірте з\'єднання з сервером.</td></tr>';
            }
        }
    }
});