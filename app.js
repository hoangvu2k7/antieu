// ========================================================
// 1. CONFIGURATION & STATE MANAGEMENT
// ========================================================

const CATEGORIES = {
    expense: {
        'Ăn uống': { icon: 'utensils', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
        'Di chuyển': { icon: 'car', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
        'Mua sắm': { icon: 'shopping-bag', color: '#ec4899', bg: 'rgba(236, 72, 153, 0.15)' },
        'Nhà cửa': { icon: 'home', color: '#a855f7', bg: 'rgba(168, 85, 247, 0.15)' },
        'Giải trí': { icon: 'gamepad-2', color: '#f43f5e', bg: 'rgba(244, 63, 94, 0.15)' },
        'Học tập': { icon: 'graduation-cap', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
        'Khác': { icon: 'more-horizontal', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.15)' }
    },
    income: {
        'Lương': { icon: 'briefcase', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
        'Thưởng': { icon: 'award', color: '#fbbf24', bg: 'rgba(251, 191, 36, 0.15)' },
        'Kinh doanh': { icon: 'store', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)' },
        'Đầu tư': { icon: 'trending-up', color: '#6366f1', bg: 'rgba(99, 102, 241, 0.15)' },
        'Khác': { icon: 'more-horizontal', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.15)' }
    }
};

const state = {
    currentUser: null,
    transactions: [],
    budgets: {},
    activeTab: 'overview',
    transactionType: 'expense',
    charts: { category: null, trend: null },
    chartTab: 'category',
    clockInterval: null
};

// ========================================================
// 2. INIT & SESSION
// ========================================================
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    
    // Bottom navigation event listeners
    document.querySelectorAll('.bottom-nav-item').forEach(item => {
        item.addEventListener('click', () => {
            const tab = item.dataset.tab;
            switchTab(tab);
            document.querySelectorAll('.bottom-nav-item').forEach(n => n.classList.remove('active'));
            item.classList.add('active');
        });
    });
    
    document.addEventListener('click', (e) => {
        if (!e.target.closest('.suggestion-container')) {
            const sugg = document.getElementById('amount-suggestions');
            if (sugg) sugg.classList.add('hidden');
        }
    });
    
    const chartBtns = document.querySelectorAll('.chart-tab-btn');
    if (chartBtns.length >= 2) {
        chartBtns[0].addEventListener('click', () => switchChartTab('category'));
        chartBtns[1].addEventListener('click', () => switchChartTab('trend'));
    }
    
    checkSession();
    lucide.createIcons();
});

function switchTab(tabId) {
    state.activeTab = tabId;
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    const target = document.getElementById(`tab-content-${tabId}`);
    if (target) target.classList.add('active');
    
    if (tabId === 'overview') renderDashboard();
    else if (tabId === 'transactions-tab') renderLargeTransactionsList();
    else if (tabId === 'budgets-tab') renderBudgetsTab();
}

function switchAuthTab(type) {
    const tabLogin = document.getElementById('tab-login');
    const tabReg = document.getElementById('tab-register');
    const loginForm = document.getElementById('login-form');
    const regForm = document.getElementById('register-form');
    if (type === 'login') {
        tabLogin.classList.add('active');
        tabReg.classList.remove('active');
        loginForm.classList.remove('hidden');
        regForm.classList.add('hidden');
    } else {
        tabLogin.classList.remove('active');
        tabReg.classList.add('active');
        loginForm.classList.add('hidden');
        regForm.classList.remove('hidden');
    }
}

function initTheme() {
    const theme = localStorage.getItem('finflow_theme') || 'dark';
    const body = document.body;
    if (theme === 'light') {
        body.classList.remove('dark-theme');
        body.classList.add('light-theme');
        document.querySelector('.sun-icon')?.classList.remove('hidden');
        document.querySelector('.moon-icon')?.classList.add('hidden');
    }
    document.getElementById('theme-toggle')?.addEventListener('click', () => {
        if (body.classList.contains('dark-theme')) {
            body.classList.remove('dark-theme');
            body.classList.add('light-theme');
            localStorage.setItem('finflow_theme', 'light');
            showToast('Chế độ sáng', 'success');
        } else {
            body.classList.remove('light-theme');
            body.classList.add('dark-theme');
            localStorage.setItem('finflow_theme', 'dark');
            showToast('Chế độ tối', 'success');
        }
        if (state.currentUser) initOrUpdateCharts();
    });
}

// ========================================================
// 3. AUTHENTICATION (giữ nguyên logic, chỉ cập nhật DOM hiển thị)
// ========================================================
function handleAuth(event, type) {
    event.preventDefault();
    try {
        if (type === 'register') {
            const email = document.getElementById('register-email').value.trim().toLowerCase();
            const pass = document.getElementById('register-password').value;
            const confirm = document.getElementById('register-confirm').value;
            
            if (!email || !pass || !confirm) return showToast('Vui lòng điền đầy đủ', 'warning');
            if (pass !== confirm) return showToast('Mật khẩu xác nhận không khớp', 'danger');
            if (pass.length < 6) return showToast('Mật khẩu tối thiểu 6 ký tự', 'warning');
            
            let users = JSON.parse(localStorage.getItem('finflow_users') || '{}');
            if (users[email]) return showToast('Email đã tồn tại', 'warning');
            
            users[email] = { password: pass, createdAt: new Date().toISOString() };
            localStorage.setItem('finflow_users', JSON.stringify(users));
            localStorage.setItem(`finflow_txs_${email}`, JSON.stringify([]));
            const defaultBudgets = { 'Ăn uống': 3000000, 'Di chuyển': 1000000, 'Mua sắm': 2000000 };
            localStorage.setItem(`finflow_budgets_${email}`, JSON.stringify(defaultBudgets));
            
            showToast('Đăng ký thành công! Hãy đăng nhập.', 'success');
            switchAuthTab('login');
            document.getElementById('register-form').reset();
        }
        else if (type === 'login') {
            const email = document.getElementById('login-email').value.trim().toLowerCase();
            const pass = document.getElementById('login-password').value;
            if (!email || !pass) return showToast('Vui lòng nhập email và mật khẩu', 'warning');
            
            const users = JSON.parse(localStorage.getItem('finflow_users') || '{}');
            const user = users[email];
            if (!user) return showToast('Email chưa đăng ký', 'danger');
            if (user.password !== pass) return showToast('Mật khẩu không đúng', 'danger');
            
            loginUser(email);
            showToast('Đăng nhập thành công!', 'success');
        }
    } catch (err) {
        console.error(err);
        showToast('Lỗi hệ thống', 'danger');
    }
}

function loginUser(email) {
    if (state.clockInterval) clearInterval(state.clockInterval);
    state.currentUser = email;
    localStorage.setItem('finflow_active_user', email);
    
    try {
        state.transactions = JSON.parse(localStorage.getItem(`finflow_txs_${email}`) || '[]');
        state.budgets = JSON.parse(localStorage.getItem(`finflow_budgets_${email}`) || '{}');
    } catch(e) {
        state.transactions = [];
        state.budgets = {};
    }
    
    document.getElementById('auth-screen').classList.add('hidden');
    document.getElementById('dashboard-screen').classList.remove('hidden');
    
    // Cập nhật giao diện top bar
    document.getElementById('user-greeting-email').textContent = email.split('@')[0];
    
    initRealTimeClock();
    setTransactionType('expense');
    renderDashboard();
    lucide.createIcons();
}

function handleLogout() {
    showToast('Đã đăng xuất, dữ liệu vẫn được lưu.', 'success');
    if (state.clockInterval) clearInterval(state.clockInterval);
    state.currentUser = null;
    state.transactions = [];
    state.budgets = {};
    localStorage.removeItem('finflow_active_user');
    
    document.getElementById('dashboard-screen').classList.add('hidden');
    document.getElementById('auth-screen').classList.remove('hidden');
    switchAuthTab('login');
}

function checkSession() {
    const activeUser = localStorage.getItem('finflow_active_user');
    if (activeUser) {
        const users = JSON.parse(localStorage.getItem('finflow_users') || '{}');
        if (users[activeUser]) loginUser(activeUser);
        else localStorage.removeItem('finflow_active_user');
    }
}

// ========================================================
// 4. REAL-TIME CLOCK
// ========================================================
function initRealTimeClock() {
    if (state.clockInterval) clearInterval(state.clockInterval);
    const liveTime = document.getElementById('live-time');
    const liveDate = document.getElementById('live-date');
    const datetimeInput = document.getElementById('trans-datetime');
    const syncCheck = document.getElementById('sync-current-time');
    
    function update() {
        const now = new Date();
        if (liveTime) liveTime.textContent = now.toLocaleTimeString('vi-VN');
        if (liveDate) liveDate.textContent = now.toLocaleDateString('vi-VN');
        if (syncCheck && syncCheck.checked && datetimeInput) {
            const offset = now.getTimezoneOffset() * 60000;
            datetimeInput.value = new Date(now - offset).toISOString().slice(0, 16);
        }
    }
    update();
    state.clockInterval = setInterval(update, 1000);
}

// ========================================================
// 5. AMOUNT SUGGESTIONS (giữ nguyên)
// ========================================================
function handleAmountInput(input) {
    let raw = input.value.replace(/\D/g, '');
    let num = parseInt(raw, 10);
    if (isNaN(num) || num === 0) {
        input.value = '';
        document.getElementById('amount-suggestions')?.classList.add('hidden');
        return;
    }
    input.value = num.toLocaleString('vi-VN');
    generateSmartSuggestions(raw);
}

function generateSmartSuggestions(digits) {
    const suggBox = document.getElementById('amount-suggestions');
    if (!suggBox) return;
    suggBox.innerHTML = '';
    const base = parseInt(digits, 10);
    if (!base) { suggBox.classList.add('hidden'); return; }
    const suggestions = [];
    state.transactions.forEach(tx => {
        if (String(tx.amount).startsWith(digits) && !suggestions.includes(tx.amount))
            suggestions.push(tx.amount);
    });
    [1000, 10000, 100000, 1000000].forEach(m => {
        let val = base * m;
        if (!suggestions.includes(val)) suggestions.push(val);
    });
    suggestions.slice(0, 5).forEach(amt => {
        const div = document.createElement('div');
        div.className = 'suggestion-item';
        div.innerHTML = `<span>${amt.toLocaleString('vi-VN')} đ</span><span class="suggestion-label">${amt>=1e6? (amt/1e6).toFixed(0)+'Tr': amt>=1000? (amt/1000).toFixed(0)+'K':'Nhanh'}</span>`;
        div.onclick = () => {
            document.getElementById('trans-amount').value = amt.toLocaleString('vi-VN');
            suggBox.classList.add('hidden');
        };
        suggBox.appendChild(div);
    });
    suggBox.classList.remove('hidden');
}

// ========================================================
// 6. TRANSACTIONS
// ========================================================
function setTransactionType(type) {
    state.transactionType = type;
    const expenseBtn = document.getElementById('type-btn-expense');
    const incomeBtn = document.getElementById('type-btn-income');
    if (expenseBtn && incomeBtn) {
        if (type === 'expense') {
            expenseBtn.classList.add('active');
            incomeBtn.classList.remove('active');
        } else {
            expenseBtn.classList.remove('active');
            incomeBtn.classList.add('active');
        }
    }
    const catSelect = document.getElementById('trans-category');
    if (catSelect) {
        catSelect.innerHTML = '';
        Object.keys(CATEGORIES[type]).forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            catSelect.appendChild(opt);
        });
    }
}

function handleAddTransaction(e) {
    e.preventDefault();
    const amountRaw = document.getElementById('trans-amount').value.replace(/\D/g, '');
    const amount = parseInt(amountRaw, 10);
    if (isNaN(amount) || amount <= 0) return showToast('Số tiền không hợp lệ', 'danger');
    const title = document.getElementById('trans-title').value.trim();
    if (!title) return showToast('Vui lòng nhập tên giao dịch', 'warning');
    const category = document.getElementById('trans-category').value;
    const datetime = document.getElementById('trans-datetime').value;
    const notes = document.getElementById('trans-notes').value.trim();
    
    const tx = {
        id: Date.now() + '_' + Math.random().toString(36).substr(2, 6),
        title, amount, category, type: state.transactionType,
        datetime: new Date(datetime).toISOString(),
        notes
    };
    if (tx.type === 'expense') checkBudgetLimitAlert(tx.category, tx.amount);
    state.transactions.unshift(tx);
    localStorage.setItem(`finflow_txs_${state.currentUser}`, JSON.stringify(state.transactions));
    
    document.getElementById('trans-title').value = '';
    document.getElementById('trans-amount').value = '';
    document.getElementById('trans-notes').value = '';
    document.getElementById('sync-current-time').checked = true;
    showToast('Đã thêm giao dịch', 'success');
    renderDashboard();
}

function handleDeleteTransaction(id) {
    if (!confirm('Xóa giao dịch này?')) return;
    state.transactions = state.transactions.filter(t => t.id !== id);
    localStorage.setItem(`finflow_txs_${state.currentUser}`, JSON.stringify(state.transactions));
    showToast('Đã xóa', 'warning');
    renderDashboard();
    if (state.activeTab === 'transactions-tab') renderLargeTransactionsList();
}

function checkBudgetLimitAlert(cat, newAmt) {
    const limit = state.budgets[cat];
    if (!limit) return;
    const now = new Date();
    const spent = state.transactions.filter(t => t.type === 'expense' && t.category === cat && new Date(t.datetime).getMonth() === now.getMonth()).reduce((s, t) => s + t.amount, 0);
    const total = spent + newAmt;
    const percent = total / limit;
    if (percent >= 1) showToast(`🚨 Vượt hạn mức ${cat}! (${total.toLocaleString('vi-VN')}/${limit.toLocaleString('vi-VN')}đ)`, 'danger');
    else if (percent >= 0.8) showToast(`⚠️ Chi tiêu ${cat} đạt ${Math.floor(percent*100)}% hạn mức`, 'warning');
}

// ========================================================
// 7. DASHBOARD & METRICS
// ========================================================
function renderDashboard() {
    calculateMetrics();
    populateCategoryFilters();
    renderTransactionsHistory();
    initOrUpdateCharts();
}

function calculateMetrics() {
    let balance = 0, income = 0, expense = 0, totalBudget = 0, monthExpense = 0;
    const now = new Date();
    const curMonth = now.getMonth(), curYear = now.getFullYear();
    
    state.transactions.forEach(tx => {
        const d = new Date(tx.datetime);
        const isThisMonth = d.getMonth() === curMonth && d.getFullYear() === curYear;
        if (tx.type === 'income') {
            balance += tx.amount;
            if (isThisMonth) income += tx.amount;
        } else {
            balance -= tx.amount;
            if (isThisMonth) {
                expense += tx.amount;
                monthExpense += tx.amount;
            }
        }
    });
    if (state.budgets) totalBudget = Object.values(state.budgets).reduce((a,b) => a+b, 0);
    
    document.getElementById('val-balance').textContent = balance.toLocaleString('vi-VN') + ' đ';
    document.getElementById('val-income').textContent = '+' + income.toLocaleString('vi-VN') + ' đ';
    document.getElementById('val-expense').textContent = '-' + expense.toLocaleString('vi-VN') + ' đ';
    document.getElementById('val-budget-total').textContent = totalBudget.toLocaleString('vi-VN') + ' đ';
    
    const progressBar = document.getElementById('budget-progress-bar');
    const percentText = document.getElementById('budget-percent-text');
    const remainText = document.getElementById('budget-remaining-text');
    if (totalBudget > 0 && progressBar) {
        let pct = Math.min((monthExpense / totalBudget) * 100, 100);
        progressBar.style.width = pct + '%';
        percentText.textContent = `Đã dùng: ${Math.floor(pct)}%`;
        let remain = totalBudget - monthExpense;
        remainText.textContent = remain >= 0 ? `Còn: ${remain.toLocaleString('vi-VN')}đ` : `Vượt: ${Math.abs(remain).toLocaleString('vi-VN')}đ`;
    } else if(progressBar) {
        progressBar.style.width = '0%';
        percentText.textContent = 'Chưa đặt hạn mức';
        remainText.textContent = 'Thiết lập ngay';
    }
}

// ========================================================
// 8. FILTER & HISTORY
// ========================================================
function populateCategoryFilters() {
    let filter = document.getElementById('filter-category');
    if(!filter) return;
    let val = filter.value;
    filter.innerHTML = '<option value="all">Tất cả danh mục</option>';
    [...new Set([...Object.keys(CATEGORIES.expense), ...Object.keys(CATEGORIES.income)])].forEach(cat => {
        let opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        filter.appendChild(opt);
    });
    filter.value = val;
}

function filterTransactions() {
    let search = document.getElementById('search-transactions')?.value.toLowerCase() || '';
    let type = document.getElementById('filter-type')?.value || 'all';
    let cat = document.getElementById('filter-category')?.value || 'all';
    let filtered = state.transactions.filter(tx => {
        return (search === '' || tx.title.toLowerCase().includes(search) || (tx.notes || '').toLowerCase().includes(search)) &&
               (type === 'all' || tx.type === type) &&
               (cat === 'all' || tx.category === cat);
    });
    renderTransactionsHistoryList(filtered);
}

function renderTransactionsHistory() { filterTransactions(); }

function renderTransactionsHistoryList(list) {
    let container = document.getElementById('transactions-list-body');
    if(!container) return;
    container.innerHTML = '';
    if(list.length === 0) {
        container.innerHTML = `<div class="empty-state"><i data-lucide="info"></i><p>Chưa có giao dịch</p></div>`;
        lucide.createIcons();
        return;
    }
    list.forEach(tx => {
        let cfg = CATEGORIES[tx.type]?.[tx.category] || { icon: 'help-circle', color: '#6b7280', bg: 'rgba(107, 114, 128, 0.15)' };
        let date = new Date(tx.datetime);
        let row = document.createElement('div');
        row.className = 'transaction-item';
        row.innerHTML = `
            <div class="col-info">
                <div class="category-icon-wrapper" style="background-color: ${cfg.bg}; color: ${cfg.color}"><i data-lucide="${cfg.icon}"></i></div>
                <div class="trans-desc-box"><span class="trans-title-text">${escapeHtml(tx.title)}</span><span class="trans-note-text">${escapeHtml(tx.notes || '')}</span></div>
            </div>
            <div class="col-category">${escapeHtml(tx.category)}</div>
            <div class="col-datetime">${date.toLocaleDateString('vi-VN')} ${date.toLocaleTimeString('vi-VN')}</div>
            <div class="col-amount ${tx.type==='expense'?'text-danger':'text-success'}">${tx.type==='expense'?'-':'+'}${tx.amount.toLocaleString('vi-VN')}đ</div>
            <div class="col-actions"><button onclick="handleDeleteTransaction('${tx.id}')" class="action-btn"><i data-lucide="trash-2"></i></button></div>
        `;
        container.appendChild(row);
    });
    lucide.createIcons();
}

function exportTransactionsData() {
    if(state.transactions.length===0) return showToast('Không có dữ liệu', 'warning');
    let csv = "data:text/csv;charset=utf-8,\uFEFFID,Loại,Tên,Số tiền,Danh mục,Ngày giờ,Ghi chú\n";
    state.transactions.forEach(tx => {
        csv += `${tx.id},${tx.type==='expense'?'Chi tiêu':'Thu nhập'},"${tx.title.replace(/"/g,'""')}",${tx.amount},${tx.category},${new Date(tx.datetime).toLocaleString('vi-VN')},"${(tx.notes||'').replace(/"/g,'""')}"\n`;
    });
    let a = document.createElement('a');
    a.href = encodeURI(csv);
    a.download = `FinFlow_${state.currentUser.split('@')[0]}.csv`;
    a.click();
    showToast('Xuất CSV thành công', 'success');
}

// ========================================================
// 9. CHARTS
// ========================================================
function switchChartTab(tab) {
    state.chartTab = tab;
    document.querySelectorAll('.chart-tab-btn').forEach(btn => btn.classList.remove('active'));
    if(tab === 'category') {
        document.querySelector('.chart-tab-btn:first-child')?.classList.add('active');
        document.getElementById('chart-container-category')?.classList.remove('hidden');
        document.getElementById('chart-container-trend')?.classList.add('hidden');
    } else {
        document.querySelector('.chart-tab-btn:last-child')?.classList.add('active');
        document.getElementById('chart-container-category')?.classList.add('hidden');
        document.getElementById('chart-container-trend')?.classList.remove('hidden');
    }
    initOrUpdateCharts();
}

function initOrUpdateCharts() {
    const isDark = document.body.classList.contains('dark-theme');
    const textColor = isDark ? '#f8fafc' : '#1e293b';
    const gridColor = isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
    
    if(state.chartTab === 'category') {
        const now = new Date();
        const curMonth = now.getMonth(), curYear = now.getFullYear();
        let catMap = {};
        let total = 0;
        state.transactions.forEach(tx => {
            let d = new Date(tx.datetime);
            if(tx.type === 'expense' && d.getMonth() === curMonth && d.getFullYear() === curYear) {
                catMap[tx.category] = (catMap[tx.category] || 0) + tx.amount;
                total += tx.amount;
            }
        });
        let labels = [], data = [], colors = [];
        for(let [cat, amt] of Object.entries(catMap)) {
            labels.push(cat);
            data.push(amt);
            colors.push(CATEGORIES.expense[cat]?.color || '#6b7280');
        }
        if(state.charts.category) state.charts.category.destroy();
        const ctx = document.getElementById('categoryChart')?.getContext('2d');
        const legendDiv = document.getElementById('chart-legend-category');
        if(!ctx || !legendDiv) return;
        legendDiv.innerHTML = '';
        if(data.length === 0) {
            state.charts.category = new Chart(ctx, { type:'doughnut', data:{ labels:['Chưa có chi tiêu'], datasets:[{ data:[100], backgroundColor:[isDark?'rgba(255,255,255,0.05)':'rgba(0,0,0,0.05)'], borderWidth:0 }] }, options:{ cutout:'75%', plugins:{ legend:{ display:false } } } });
            legendDiv.innerHTML = '<div style="text-align:center">Chưa có dữ liệu tháng này</div>';
            return;
        }
        state.charts.category = new Chart(ctx, { type:'doughnut', data:{ labels, datasets:[{ data, backgroundColor:colors, borderWidth: isDark?2:1, borderColor: isDark?'#1e293b':'#fff' }] }, options:{ cutout:'72%', plugins:{ legend:{ display:false }, tooltip:{ callbacks:{ label: (ctx) => `${ctx.label}: ${ctx.raw.toLocaleString('vi-VN')}đ (${((ctx.raw/total)*100).toFixed(1)}%)` } } } } });
        labels.forEach((l,i) => {
            let pct = ((data[i]/total)*100).toFixed(0);
            let item = document.createElement('div');
            item.className = 'legend-item';
            item.innerHTML = `<div class="legend-indicator" style="background:${colors[i]}"></div><div class="legend-text"><span>${l}</span><span class="legend-pct">${pct}%</span></div>`;
            legendDiv.appendChild(item);
        });
    } else {
        let months = [];
        let now = new Date();
        for(let i=5;i>=0;i--) {
            let d = new Date(now.getFullYear(), now.getMonth()-i, 1);
            months.push({ label: `${d.getMonth()+1}/${d.getFullYear()}`, income:0, expense:0 });
        }
        state.transactions.forEach(tx => {
            let d = new Date(tx.datetime);
            let idx = months.findIndex(m => m.label === `${d.getMonth()+1}/${d.getFullYear()}`);
            if(idx>=0) {
                if(tx.type==='income') months[idx].income += tx.amount;
                else months[idx].expense += tx.amount;
            }
        });
        if(state.charts.trend) state.charts.trend.destroy();
        const ctx = document.getElementById('trendChart')?.getContext('2d');
        if(ctx) {
            state.charts.trend = new Chart(ctx, { type:'bar', data:{ labels: months.map(m=>m.label), datasets:[{ label:'Thu nhập', data: months.map(m=>m.income), backgroundColor:'rgba(16,185,129,0.85)', borderRadius:4 },{ label:'Chi tiêu', data: months.map(m=>m.expense), backgroundColor:'rgba(244,63,94,0.85)', borderRadius:4 }] }, options:{ responsive:true, maintainAspectRatio:false, scales:{ y:{ ticks:{ callback:(val)=>val>=1e6?val/1e6+'M':val>=1e3?val/1e3+'K':val, color:textColor }, grid:{ color:gridColor } }, x:{ ticks:{ color:textColor } } }, plugins:{ legend:{ labels:{ color:textColor } } } } });
        }
    }
}

// ========================================================
// 10. LARGE LIST & BUDGETS
// ========================================================
function renderLargeTransactionsList() {
    let container = document.getElementById('large-transactions-container');
    if(!container) return;
    container.innerHTML = '';
    if(state.transactions.length===0) {
        container.innerHTML = `<div class="empty-state"><i data-lucide="info"></i><p>Chưa có giao dịch</p></div>`;
        lucide.createIcons();
        return;
    }
    let html = `<div class="transactions-container"><div class="transactions-list-header" style="grid-template-columns:2fr 1fr 1fr 1fr 0.5fr"><span>Giao dịch</span><span>Danh mục</span><span>Loại</span><span>Ngày giờ</span><span></span></div><div id="large-txs-body" class="transactions-list-body"></div></div>`;
    container.innerHTML = html;
    let body = document.getElementById('large-txs-body');
    state.transactions.forEach(tx => {
        let cfg = CATEGORIES[tx.type]?.[tx.category] || { icon:'help-circle', color:'#6b7280', bg:'rgba(107,114,128,0.15)' };
        let row = document.createElement('div');
        row.className = 'transaction-item';
        row.style.gridTemplateColumns = '2fr 1fr 1fr 1fr 0.5fr';
        row.innerHTML = `
            <div class="col-info"><div class="category-icon-wrapper" style="background:${cfg.bg};color:${cfg.color}"><i data-lucide="${cfg.icon}"></i></div><div class="trans-desc-box"><span class="trans-title-text">${escapeHtml(tx.title)}</span><span class="trans-note-text">${escapeHtml(tx.notes||'')}</span></div></div>
            <div class="col-category">${escapeHtml(tx.category)}</div>
            <div>${tx.type==='expense'?'Chi tiêu':'Thu nhập'}</div>
            <div class="col-datetime">${new Date(tx.datetime).toLocaleString('vi-VN')}</div>
            <div class="col-actions"><button onclick="handleDeleteTransaction('${tx.id}')" class="action-btn"><i data-lucide="trash-2"></i></button></div>
        `;
        body.appendChild(row);
    });
    lucide.createIcons();
}

function renderBudgetsTab() {
    let select = document.getElementById('budget-category');
    if(select) {
        select.innerHTML = '';
        Object.keys(CATEGORIES.expense).forEach(cat => {
            let opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            select.appendChild(opt);
        });
    }
    let container = document.getElementById('budgets-progress-list');
    if(!container) return;
    container.innerHTML = '';
    let now = new Date();
    let spent = {};
    state.transactions.forEach(tx => {
        let d = new Date(tx.datetime);
        if(tx.type==='expense' && d.getMonth()===now.getMonth() && d.getFullYear()===now.getFullYear()) {
            spent[tx.category] = (spent[tx.category]||0) + tx.amount;
        }
    });
    let budgets = Object.entries(state.budgets);
    if(budgets.length===0) {
        container.innerHTML = `<div class="empty-state"><i data-lucide="target"></i><p>Chưa có hạn mức nào</p></div>`;
        lucide.createIcons();
        return;
    }
    budgets.forEach(([cat, limit]) => {
        let used = spent[cat]||0;
        let percent = Math.min((used/limit)*100,100);
        let barClass = percent>=100?'danger':percent>=80?'warning':'';
        let remaining = limit - used;
        let icon = CATEGORIES.expense[cat] || { icon:'help-circle', color:'#6b7280', bg:'rgba(107,114,128,0.15)' };
        let card = document.createElement('div');
        card.className = 'budget-progress-item';
        card.innerHTML = `
            <div class="budget-item-header"><div class="budget-item-title"><div class="category-icon-wrapper" style="background:${icon.bg};color:${icon.color};width:34px;height:34px"><i data-lucide="${icon.icon}"></i></div><span>${escapeHtml(cat)}</span></div><div class="budget-amount-info"><div class="budget-used-text">${used.toLocaleString('vi-VN')}đ</div><div class="budget-total-text">Hạn mức: ${limit.toLocaleString('vi-VN')}đ</div></div></div>
            <div class="budget-progress-bar-container"><div class="budget-progress-bar-fill ${barClass}" style="width:${percent}%"></div></div>
            <div class="budget-item-footer"><span>Đã dùng: ${Math.floor(percent)}%</span><span>${remaining>=0?`Còn: ${remaining.toLocaleString('vi-VN')}đ`:`Vượt: ${Math.abs(remaining).toLocaleString('vi-VN')}đ`}</span></div>
        `;
        container.appendChild(card);
    });
    lucide.createIcons();
}

function handleSetBudget(e) {
    e.preventDefault();
    let cat = document.getElementById('budget-category').value;
    let raw = document.getElementById('budget-amount').value.replace(/\D/g,'');
    let amount = parseInt(raw,10);
    if(isNaN(amount) || amount<=0) return showToast('Hạn mức không hợp lệ','danger');
    state.budgets[cat] = amount;
    localStorage.setItem(`finflow_budgets_${state.currentUser}`, JSON.stringify(state.budgets));
    document.getElementById('budget-amount').value = '';
    showToast(`Đã đặt hạn mức ${cat}: ${amount.toLocaleString('vi-VN')}đ`, 'success');
    renderBudgetsTab();
    calculateMetrics();
}

// ========================================================
// 11. TOAST & UTILS
// ========================================================
function showToast(msg, type='info') {
    let toast = document.getElementById('toast');
    let msgEl = document.getElementById('toast-message');
    if(!toast || !msgEl) return;
    msgEl.textContent = msg;
    toast.className = `toast show ${type}`;
    let icon = toast.querySelector('.toast-icon');
    if(icon) {
        let iconName = type==='success'?'check-circle':type==='danger'?'alert-octagon':type==='warning'?'alert-triangle':'info';
        icon.setAttribute('data-lucide', iconName);
        lucide.createIcons();
    }
    setTimeout(() => toast.classList.remove('show'), 4500);
}

function escapeHtml(str) {
    if(!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if(m === '&') return '&amp;';
        if(m === '<') return '&lt;';
        if(m === '>') return '&gt;';
        return m;
    });
}