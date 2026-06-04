const CATEGORIES = {
    expense: [
        { name: '餐饮', icon: '🍔', color: '#ff6b6b' },
        { name: '交通', icon: '🚗', color: '#ffa502' },
        { name: '购物', icon: '🛍️', color: '#ff6b81' },
        { name: '娱乐', icon: '🎮', color: '#7b68ee' },
        { name: '医疗', icon: '🏥', color: '#00d2d3' },
        { name: '其他', icon: '📦', color: '#576574' }
    ],
    income: [
        { name: '工资', icon: '💼', color: '#10ac84' },
        { name: '奖金', icon: '🎁', color: '#feca57' },
        { name: '投资', icon: '📈', color: '#54a0ff' },
        { name: '兼职', icon: '💪', color: '#5f27cd' },
        { name: '其他', icon: '💰', color: '#2e86de' }
    ]
};

let transactions = [];
let expenseChart = null;

function init() {
    loadTransactions();
    setDefaultDate();
    setupEventListeners();
    updateCategoryOptions();
    renderTransactions();
    updateSummary();
}

function loadTransactions() {
    const stored = localStorage.getItem('transactions');
    if (stored) {
        transactions = JSON.parse(stored);
    }
}

function saveTransactions() {
    localStorage.setItem('transactions', JSON.stringify(transactions));
}

function setDefaultDate() {
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('date').value = today;
}

function setupEventListeners() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchPage(btn.dataset.page));
    });

    document.getElementById('transaction-form').addEventListener('submit', handleSubmit);
    document.querySelectorAll('input[name="type"]').forEach(input => {
        input.addEventListener('change', updateCategoryOptions);
    });

    document.getElementById('clear-all').addEventListener('click', () => {
        if (confirm('确定要清空所有记录吗？')) {
            transactions = [];
            saveTransactions();
            renderTransactions();
            updateSummary();
        }
    });
}

function switchPage(page) {
    document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`[data-page="${page}"]`).classList.add('active');

    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.getElementById(`${page}-page`).classList.add('active');

    if (page === 'stats') {
        renderStats();
    }
}

function updateCategoryOptions() {
    const type = document.querySelector('input[name="type"]:checked').value;
    const categorySelect = document.getElementById('category');
    categorySelect.innerHTML = CATEGORIES[type].map(cat => 
        `<option value="${cat.name}">${cat.icon} ${cat.name}</option>`
    ).join('');
}

function handleSubmit(e) {
    e.preventDefault();

    const type = document.querySelector('input[name="type"]:checked').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const note = document.getElementById('note').value;
    const date = document.getElementById('date').value;

    const transaction = {
        id: Date.now().toString(),
        type,
        amount,
        category,
        note,
        date,
        timestamp: Date.now()
    };

    transactions.unshift(transaction);
    saveTransactions();
    renderTransactions();
    updateSummary();
    resetForm();
}

function resetForm() {
    document.getElementById('amount').value = '';
    document.getElementById('note').value = '';
    setDefaultDate();
}

function renderTransactions() {
    const container = document.getElementById('transactions-container');

    if (transactions.length === 0) {
        container.innerHTML = '<p class="empty-message">暂无交易记录</p>';
        return;
    }

    container.innerHTML = transactions.map(t => {
        const typeConfig = CATEGORIES[t.type];
        const category = typeConfig.find(c => c.name === t.category) || typeConfig[typeConfig.length - 1];
        const amountPrefix = t.type === 'income' ? '+' : '-';

        return `
            <div class="transaction-item">
                <div class="transaction-left">
                    <div class="transaction-icon" style="background: ${category.color}20; color: ${category.color}">
                        ${category.icon}
                    </div>
                    <div class="transaction-info">
                        <h4>${t.category}</h4>
                        <p>${t.date} ${t.note ? ' · ' + t.note : ''}</p>
                    </div>
                </div>
                <div class="transaction-right">
                    <p class="transaction-amount ${t.type}">
                        ${amountPrefix}¥${t.amount.toFixed(2)}
                    </p>
                    <button class="delete-btn" onclick="deleteTransaction('${t.id}')">🗑️</button>
                </div>
            </div>
        `;
    }).join('');
}

function deleteTransaction(id) {
    if (confirm('确定要删除这条记录吗？')) {
        transactions = transactions.filter(t => t.id !== id);
        saveTransactions();
        renderTransactions();
        updateSummary();
    }
}

function updateSummary() {
    let income = 0;
    let expense = 0;

    transactions.forEach(t => {
        if (t.type === 'income') {
            income += t.amount;
        } else {
            expense += t.amount;
        }
    });

    const balance = income - expense;

    document.getElementById('balance').textContent = `¥${balance.toFixed(2)}`;
    document.getElementById('total-income').textContent = `¥${income.toFixed(2)}`;
    document.getElementById('total-expense').textContent = `¥${expense.toFixed(2)}`;
}

function renderStats() {
    const ctx = document.getElementById('expense-chart').getContext('2d');

    if (expenseChart) {
        expenseChart.destroy();
    }

    const expenseStats = getCategoryStats('expense');
    const incomeStats = getCategoryStats('income');

    const labels = [];
    const data = [];
    const colors = [];

    expenseStats.forEach(item => {
        if (item.amount > 0) {
            labels.push(`-${item.name}`);
            data.push(item.amount);
            const cat = CATEGORIES.expense.find(c => c.name === item.name);
            colors.push(cat ? cat.color : '#576574');
        }
    });

    incomeStats.forEach(item => {
        if (item.amount > 0) {
            labels.push(`+${item.name}`);
            data.push(item.amount);
            const cat = CATEGORIES.income.find(c => c.name === item.name);
            colors.push(cat ? cat.color : '#2e86de');
        }
    });

    expenseChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels,
            datasets: [{
                data,
                backgroundColor: colors,
                borderWidth: 0,
                hoverOffset: 10
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: {
                            size: 14
                        }
                    }
                }
            }
        }
    });

    renderCategoryStats();
}

function getCategoryStats(type) {
    const stats = {};
    CATEGORIES[type].forEach(cat => {
        stats[cat.name] = 0;
    });

    transactions
        .filter(t => t.type === type)
        .forEach(t => {
            stats[t.category] = (stats[t.category] || 0) + t.amount;
        });

    return Object.entries(stats).map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount);
}

function renderCategoryStats() {
    const container = document.getElementById('category-stats-container');
    const expenseStats = getCategoryStats('expense');
    const incomeStats = getCategoryStats('income');

    const allStats = [
        ...expenseStats.map(s => ({ ...s, type: 'expense' })),
        ...incomeStats.map(s => ({ ...s, type: 'income' }))
    ].filter(s => s.amount > 0)
     .sort((a, b) => b.amount - a.amount);

    if (allStats.length === 0) {
        container.innerHTML = '<p class="empty-message">暂无数据</p>';
        return;
    }

    const maxAmount = Math.max(...allStats.map(s => s.amount));

    container.innerHTML = allStats.map(stat => {
        const catConfig = CATEGORIES[stat.type].find(c => c.name === stat.name) || 
                         CATEGORIES[stat.type][CATEGORIES[stat.type].length - 1];
        const percentage = (stat.amount / maxAmount) * 100;

        return `
            <div class="category-item">
                <span class="category-icon">${catConfig.icon}</span>
                <div class="category-details">
                    <div class="category-name">${stat.name}</div>
                    <div class="category-bar">
                        <div class="category-progress" 
                             style="width: ${percentage}%; background: ${catConfig.color}"></div>
                    </div>
                </div>
                <span class="category-amount" style="color: ${stat.type === 'income' ? '#4ecdc4' : '#ff6b6b'}">
                    ${stat.type === 'income' ? '+' : '-'}¥${stat.amount.toFixed(2)}
                </span>
            </div>
        `;
    }).join('');
}

init();
