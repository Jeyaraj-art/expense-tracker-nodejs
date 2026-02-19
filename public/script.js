// Load expenses from backend
async function loadExpensesFromBackend() {
    const res = await fetch("/expenses");
    expenses = await res.json();
    refreshUI();
}

// Save expenses to backend
async function saveExpenseToBackend(expense) {
    await fetch("/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(expense)
    });
}
// Get DOM elements
const expenseForm = document.getElementById('expenseForm');
const expenseList = document.getElementById('expenseList');
const filterCategory = document.getElementById('filterCategory');
const todayTotalEl = document.getElementById('todayTotal');
const weekTotalEl = document.getElementById('weekTotal');
const monthTotalEl = document.getElementById('monthTotal');
const submitBtn = expenseForm.querySelector('.btn-primary'); // Get the submit button

let expenses = [];
let myChart;
let editId = null; // Track if we are editing an item

const categoryStyles = {
    'Food': { symbol: '🍔', color: '#6366f1' },
    'Transport': { symbol: '🚗', color: '#22c55e' },
    'Shopping': { symbol: '🛍️', color: '#f59e0b' },
    'Other': { symbol: '✨', color: '#94a3b8' }
};

function initChart() {
    const ctx = document.getElementById('expenseChart').getContext('2d');
    myChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: Object.keys(categoryStyles),
            datasets: [{
                data: [0, 0, 0, 0],
                backgroundColor: Object.values(categoryStyles).map(s => s.color),
                borderWidth: 0
            }]
        },
        options: {
            plugins: { legend: { position: 'bottom' } },
            cutout: '70%'
        }
    });
}

function updateChart() {
    const totals = { Food: 0, Transport: 0, Shopping: 0, Other: 0 };
    expenses.forEach(exp => {
        if (totals[exp.category] !== undefined) totals[exp.category] += exp.amount;
        else totals['Other'] += exp.amount;
    });
    myChart.data.datasets[0].data = Object.values(totals);
    myChart.update();
}

function renderExpenses() {
    const categoryFilter = filterCategory.value;
    expenseList.innerHTML = '';

    expenses
        .filter(exp => categoryFilter === 'All' ? true : exp.category === categoryFilter)
        .forEach(exp => {
            const style = categoryStyles[exp.category] || categoryStyles['Other'];
            const li = document.createElement('li');
            li.innerHTML = `
                <div class="expense-info">
                    <span class="category-icon" style="background-color: ${style.color}">${style.symbol}</span>
                    <div class="details">
                        <strong>${exp.category}</strong>
                        <small>${exp.date} • ${exp.note || 'No note'}</small>
                    </div>
                </div>
                <div class="expense-right">
                    <div class="expense-amount">₹${exp.amount}</div>
                    <div class="actions">
                        <button class="edit-btn" onclick="editExpense(${exp.id})">✎</button>
                        <button class="delete-btn" onclick="deleteExpense(${exp.id})">×</button>
                    </div>
                </div>
            `;
            expenseList.appendChild(li);
        });
}

// --- DELETE FUNCTION ---
function deleteExpense(id) {
    if(confirm("Delete this expense?")) {
        expenses = expenses.filter(exp => exp.id !== id);
        refreshUI();
    }
}

// --- UPDATE/EDIT FUNCTIONS ---
function editExpense(id) {
    const exp = expenses.find(e => e.id === id);
    if (!exp) return;

    // Fill form with existing data
    document.getElementById('date').value = exp.date;
    document.getElementById('amount').value = exp.amount;
    document.getElementById('category').value = exp.category;
    document.getElementById('note').value = exp.note;

    editId = id; // Set the ID we are editing
    submitBtn.textContent = "Update Expense"; // Change button text
    submitBtn.style.background = "#f59e0b"; // Visual cue for edit mode
}

function updateSummary() {
    const now = new Date();
    let todayTotal = 0, weekTotal = 0, monthTotal = 0;

    expenses.forEach(exp => {
        const expDate = new Date(exp.date);
        if (isSameDay(expDate, now)) todayTotal += exp.amount;
        if (isSameWeek(expDate, now)) weekTotal += exp.amount;
        if (isSameMonth(expDate, now)) monthTotal += exp.amount;
    });

    todayTotalEl.textContent = todayTotal;
    weekTotalEl.textContent = weekTotal;
    monthTotalEl.textContent = monthTotal;
}

const isSameDay = (d1, d2) => d1.toDateString() === d2.toDateString();
const isSameMonth = (d1, d2) => d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth();
function isSameWeek(d1, d2) {
    const oneJan = new Date(d2.getFullYear(), 0, 1);
    const d2Week = Math.ceil((((d2 - oneJan) / 86400000) + oneJan.getDay() + 1) / 7);
    const d1Week = Math.ceil((((d1 - oneJan) / 86400000) + oneJan.getDay() + 1) / 7);
    return d1.getFullYear() === d2.getFullYear() && d1Week === d2Week;
}

function refreshUI() {
    renderExpenses();
    updateSummary();
    updateChart();
}

expenseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const date = document.getElementById('date').value;
    const amount = parseFloat(document.getElementById('amount').value);
    const category = document.getElementById('category').value;
    const note = document.getElementById('note').value;

    if (!date || isNaN(amount)) return;

    if (editId) {
    const index = expenses.findIndex(exp => exp.id === editId);

    const updatedExpense = {
        id: editId,
        date,
        amount,
        category,
        note
    };

    // Update frontend
    expenses[index] = updatedExpense;

    // ✅ SEND UPDATE TO BACKEND
    fetch(`/expenses/${editId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updatedExpense)
    });

    // Reset edit mode
    editId = null;
    submitBtn.textContent = "Add Expense";
    submitBtn.style.background = "var(--primary)";
}
 else {
    // Add new expense
    const newExpense = { id: Date.now(), date, amount, category, note };
    expenses.push(newExpense);

    // ✅ SEND NEW EXPENSE TO BACKEND
    saveExpenseToBackend(newExpense);
}

expenseForm.reset();
refreshUI();
});


filterCategory.addEventListener('change', renderExpenses);
initChart();
loadExpensesFromBackend();
