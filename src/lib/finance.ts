import type { Account, AppData, Transaction, TransactionType } from './types.ts';

export const STORAGE_KEY = 'finio-personal-finance-v1';

export const CATEGORIES: { id: string; name: string; type: TransactionType; color: string; icon: string }[] = [
  { id: 'food', name: 'Ăn uống', type: 'expense', color: '#f6a65a', icon: 'UtensilsCrossed' },
  { id: 'shopping', name: 'Mua sắm', type: 'expense', color: '#9b87ee', icon: 'ShoppingBag' },
  { id: 'transport', name: 'Di chuyển', type: 'expense', color: '#64a7ef', icon: 'Car' },
  { id: 'bills', name: 'Hóa đơn', type: 'expense', color: '#eb7a91', icon: 'Receipt' },
  { id: 'entertainment', name: 'Giải trí', type: 'expense', color: '#61b7af', icon: 'Gamepad2' },
  { id: 'health', name: 'Sức khỏe', type: 'expense', color: '#f07d7d', icon: 'HeartPulse' },
  { id: 'education', name: 'Học tập', type: 'expense', color: '#8d9de2', icon: 'GraduationCap' },
  { id: 'other', name: 'Khác', type: 'expense', color: '#94a3b8', icon: 'Ellipsis' },
  { id: 'salary', name: 'Lương', type: 'income', color: '#16866a', icon: 'BriefcaseBusiness' },
  { id: 'freelance', name: 'Làm thêm', type: 'income', color: '#5f9ee8', icon: 'Laptop' },
  { id: 'investment', name: 'Đầu tư', type: 'income', color: '#ad8ae8', icon: 'TrendingUp' },
  { id: 'gift', name: 'Quà tặng', type: 'income', color: '#e99cb0', icon: 'Gift' },
];

export function formatMoney(amount: number): string {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount);
}

export function formatCompactMoney(amount: number): string {
  if (Math.abs(amount) >= 1_000_000_000) return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(amount / 1_000_000_000)} tỷ`;
  if (Math.abs(amount) >= 1_000_000) return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 }).format(amount / 1_000_000)} tr`;
  if (Math.abs(amount) >= 1_000) return `${new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 }).format(amount / 1_000)} nghìn`;
  return formatMoney(amount);
}

export function localDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export function getAccountBalance(account: Account, transactions: Transaction[]): number {
  return transactions.reduce((balance, transaction) => balance + (transaction.accountId === account.id ? transaction.amount * (transaction.type === 'income' ? 1 : -1) : 0), account.initialBalance);
}

export function getMonthTransactions(transactions: Transaction[], month: string): Transaction[] {
  return transactions.filter(transaction => transaction.date.startsWith(`${month}-`));
}

export function getTotals(transactions: Transaction[]): { income: number; expense: number; balance: number } {
  const income = transactions.filter(transaction => transaction.type === 'income').reduce((sum, transaction) => sum + transaction.amount, 0);
  const expense = transactions.filter(transaction => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0);
  return { income, expense, balance: income - expense };
}

export function getCategorySpending(transactions: Transaction[]): { category: string; amount: number }[] {
  const totals = new Map<string, number>();
  for (const transaction of transactions) {
    if (transaction.type === 'expense') totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount);
  }
  return [...totals].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount);
}

export function getMonthlyTrend(transactions: Transaction[], month: string): { label: string; income: number; expense: number }[] {
  const [year, monthNumber] = month.split('-').map(Number);
  return Array.from({ length: 6 }, (_, index) => {
    const date = new Date(year, monthNumber - 6 + index, 1);
    const { income, expense } = getTotals(getMonthTransactions(transactions, localDate(date).slice(0, 7)));
    return { label: `Thg ${date.getMonth() + 1}`, income, expense };
  });
}

export function createDemoData(now = new Date()): AppData {
  const transactions: Transaction[] = [];
  const add = (id: string, type: TransactionType, amount: number, category: string, note: string, date: Date, accountId = 'bank-vcb') => {
    transactions.push({ id, type, amount, category, note, date: localDate(date), accountId });
  };
  const previous = [
    { income: 24_500_000, expenses: [5_200_000, 6_100_000, 3_400_000, 7_100_000] },
    { income: 25_800_000, expenses: [5_900_000, 7_400_000, 3_500_000, 7_400_000] },
    { income: 26_500_000, expenses: [5_500_000, 6_700_000, 3_700_000, 6_600_000] },
    { income: 27_200_000, expenses: [6_100_000, 7_000_000, 3_300_000, 7_400_000] },
    { income: 28_000_000, expenses: [6_300_000, 7_200_000, 4_000_000, 7_400_000] },
  ];
  previous.forEach((entry, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 5 + index, 1);
    add(`demo-income-${index}`, 'income', entry.income, 'salary', 'Lương hàng tháng', date);
    entry.expenses.forEach((amount, expenseIndex) => {
      add(`demo-expense-${index}-${expenseIndex}`, 'expense', amount, ['food', 'shopping', 'transport', 'bills'][expenseIndex], ['Ăn uống trong tháng', 'Mua sắm cá nhân', 'Đi lại trong tháng', 'Tiền nhà và hóa đơn'][expenseIndex], new Date(date.getFullYear(), date.getMonth(), 6 + expenseIndex * 6));
    });
  });
  const day = (daysAgo: number) => new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - daysAgo));
  add('demo-salary', 'income', 28_000_000, 'salary', 'Lương tháng này', day(6));
  add('demo-freelance', 'income', 4_500_000, 'freelance', 'Thiết kế website freelance', day(3));
  add('demo-rent', 'expense', 4_500_000, 'bills', 'Tiền thuê nhà', day(6), 'bank-tcb');
  add('demo-supermarket', 'expense', 1_250_000, 'food', 'Đi chợ đầu tháng · WinMart', day(5));
  add('demo-course', 'expense', 1_200_000, 'education', 'Khóa học thiết kế UI/UX', day(4));
  add('demo-insurance', 'expense', 850_000, 'health', 'Bảo hiểm sức khỏe', day(4));
  add('demo-electricity', 'expense', 760_000, 'bills', 'Điện, nước & Internet', day(3), 'bank-tcb');
  add('demo-clothes', 'expense', 1_390_000, 'shopping', 'Mua sắm cuối tuần · UNIQLO', day(2));
  add('demo-restaurant', 'expense', 680_000, 'food', 'Bữa tối cùng gia đình', day(2));
  add('demo-fuel', 'expense', 450_000, 'transport', 'Đổ xăng & gửi xe', day(1), 'cash');
  add('demo-netflix', 'expense', 260_000, 'entertainment', 'Netflix Premium', day(1), 'wallet-momo');
  add('demo-groceries', 'expense', 540_000, 'food', 'Thực phẩm cho tuần mới', day(1));
  add('demo-shopping', 'expense', 580_000, 'shopping', 'Đồ dùng cá nhân · Shopee', day(0), 'wallet-momo');
  add('demo-grab', 'expense', 115_000, 'transport', 'Grab · Đi làm', day(0), 'wallet-momo');
  add('demo-coffee', 'expense', 85_000, 'food', 'Cà phê sáng · Highlands', day(0), 'cash');
  add('demo-lunch', 'expense', 200_000, 'food', 'Ăn trưa cùng đồng nghiệp', day(0), 'cash');
  transactions.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  const targets = [42_850_000, 32_000_000, 3_250_000, 2_350_000];
  const accounts: Account[] = [
    { id: 'bank-vcb', name: 'Vietcombank', type: 'bank', initialBalance: 0, color: '#16866a', lastFour: '6886' },
    { id: 'bank-tcb', name: 'Techcombank', type: 'bank', initialBalance: 0, color: '#e66d64', lastFour: '0928' },
    { id: 'cash', name: 'Tiền mặt', type: 'cash', initialBalance: 0, color: '#e9a448', lastFour: '' },
    { id: 'wallet-momo', name: 'Ví MoMo', type: 'ewallet', initialBalance: 0, color: '#b969a4', lastFour: '0123' },
  ];
  accounts.forEach((account, index) => { account.initialBalance = targets[index] - getAccountBalance(account, transactions); });
  return {
    transactions,
    accounts,
    budgets: [
      { id: 'budget-food', category: 'food', limit: 4_000_000 },
      { id: 'budget-shopping', category: 'shopping', limit: 3_000_000 },
      { id: 'budget-transport', category: 'transport', limit: 1_500_000 },
      { id: 'budget-bills', category: 'bills', limit: 6_000_000 },
      { id: 'budget-entertainment', category: 'entertainment', limit: 1_000_000 },
      { id: 'budget-health', category: 'health', limit: 1_500_000 },
    ],
    goals: [
      { id: 'goal-travel', name: 'Một chuyến Đà Lạt', target: 15_000_000, saved: 9_500_000, deadline: localDate(new Date(now.getFullYear(), now.getMonth() + 3, 15)), color: '#16866a', emoji: '🌿' },
      { id: 'goal-macbook', name: 'MacBook mới', target: 35_000_000, saved: 18_000_000, deadline: localDate(new Date(now.getFullYear(), now.getMonth() + 6, 1)), color: '#8c79d8', emoji: '💻' },
      { id: 'goal-emergency', name: 'Quỹ dự phòng', target: 60_000_000, saved: 24_000_000, deadline: localDate(new Date(now.getFullYear() + 1, now.getMonth(), now.getDate())), color: '#e7a347', emoji: '🛡️' },
    ],
    settings: { name: 'Minh Anh', currency: 'VND', theme: 'light', notifications: true },
  };
}

const CSV_HEADERS = ['id', 'type', 'amount', 'category', 'note', 'date', 'accountId', 'accountName'];

function csvCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function exportTransactionsCSV(transactions: Transaction[], accounts: Account[]): string {
  return '\uFEFF' + [CSV_HEADERS.join(','), ...transactions.map(transaction => [transaction.id, transaction.type, transaction.amount, transaction.category, transaction.note, transaction.date, transaction.accountId, accounts.find(account => account.id === transaction.accountId)?.name ?? ''].map(csvCell).join(','))].join('\r\n');
}

function readCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let closedQuote = false;
  const input = text.replace(/^\uFEFF/, '');
  for (let index = 0; index < input.length; index++) {
    const character = input[index];
    if (character === '"') {
      if (quoted && input[index + 1] === '"') { cell += '"'; index++; }
      else if (quoted) { quoted = false; closedQuote = true; }
      else if (cell === '' && !closedQuote) quoted = true;
      else throw new Error('Tệp CSV có dấu ngoặc kép không hợp lệ.');
    } else if (character === ',' && !quoted) { row.push(cell); cell = ''; closedQuote = false; }
    else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && input[index + 1] === '\n') index++;
      row.push(cell);
      if (row.some(value => value.trim() !== '')) rows.push(row);
      row = []; cell = ''; closedQuote = false;
    } else {
      if (closedQuote) throw new Error('Tệp CSV có nội dung không hợp lệ sau dấu ngoặc kép.');
      cell += character;
    }
  }
  if (quoted) throw new Error('Tệp CSV có nội dung chưa đóng dấu ngoặc kép.');
  row.push(cell);
  if (row.some(value => value.trim() !== '')) rows.push(row);
  return rows;
}

function validDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
}

function nonemptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function validColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value);
}

function positiveMoney(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

function validTransaction(value: unknown, accounts: Account[]): value is Transaction {
  if (typeof value !== 'object' || value === null) return false;
  const transaction = value as Transaction;
  return nonemptyString(transaction.id) &&
    (transaction.type === 'income' || transaction.type === 'expense') &&
    positiveMoney(transaction.amount) &&
    typeof transaction.note === 'string' && validDate(transaction.date) &&
    CATEGORIES.some(category => category.id === transaction.category && category.type === transaction.type) &&
    accounts.some(account => account.id === transaction.accountId);
}

export function parseTransactionsCSV(text: string, accounts: Account[]): Transaction[] {
  const rows = readCSV(text);
  if (rows.length < 2) throw new Error('Tệp CSV chưa có giao dịch.');
  const headers = rows[0].map(header => header.trim());
  const required = CSV_HEADERS.slice(0, -1);
  if (!required.every(header => headers.includes(header)) || new Set(headers).size !== headers.length || headers.some(header => !header)) throw new Error('Định dạng CSV chưa đúng. Hãy dùng tệp xuất từ Finio làm mẫu.');
  const ids = new Set<string>();
  return rows.slice(1).map((row, index) => {
    if (row.length !== headers.length) throw new Error(`Số cột ở dòng ${index + 2} không khớp với tiêu đề CSV.`);
    const values = Object.fromEntries(headers.map((header, cellIndex) => [header, row[cellIndex] ?? '']));
    const transaction: Transaction = { id: values.id, type: values.type as TransactionType, amount: Number(values.amount), category: values.category, note: values.note, date: values.date, accountId: values.accountId };
    if (!validTransaction(transaction, accounts)) throw new Error(`Giao dịch ở dòng ${index + 2} không hợp lệ. Kiểm tra loại giao dịch, số tiền, danh mục, ngày và tài khoản.`);
    if (ids.has(transaction.id)) throw new Error(`Mã giao dịch bị trùng ở dòng ${index + 2}.`);
    ids.add(transaction.id);
    return transaction;
  });
}

function validData(value: unknown): value is AppData {
  if (typeof value !== 'object' || value === null) return false;
  const data = value as AppData;
  if (!Array.isArray(data.accounts) || !Array.isArray(data.transactions) || !Array.isArray(data.budgets) || !Array.isArray(data.goals) || !data.settings) return false;
  return data.accounts.every(account => account && nonemptyString(account.id) && nonemptyString(account.name) && ['bank', 'cash', 'ewallet'].includes(account.type) && Number.isSafeInteger(account.initialBalance) && validColor(account.color) && typeof account.lastFour === 'string' && (account.lastFour === '' || /^\d{4}$/.test(account.lastFour))) &&
    new Set(data.accounts.map(account => account.id)).size === data.accounts.length &&
    data.transactions.every(transaction => validTransaction(transaction, data.accounts)) &&
    new Set(data.transactions.map(transaction => transaction.id)).size === data.transactions.length &&
    data.budgets.every(budget => budget && nonemptyString(budget.id) && CATEGORIES.some(category => category.id === budget.category && category.type === 'expense') && positiveMoney(budget.limit)) &&
    new Set(data.budgets.map(budget => budget.id)).size === data.budgets.length &&
    new Set(data.budgets.map(budget => budget.category)).size === data.budgets.length &&
    data.goals.every(goal => goal && nonemptyString(goal.id) && nonemptyString(goal.name) && positiveMoney(goal.target) && Number.isSafeInteger(goal.saved) && goal.saved >= 0 && goal.saved <= goal.target && validDate(goal.deadline) && validColor(goal.color) && nonemptyString(goal.emoji)) &&
    new Set(data.goals.map(goal => goal.id)).size === data.goals.length &&
    typeof data.settings.name === 'string' && data.settings.currency === 'VND' && ['light', 'dark'].includes(data.settings.theme) && typeof data.settings.notifications === 'boolean';
}

export function exportAppBackup(data: AppData): string {
  return JSON.stringify({ version: 1, exportedAt: new Date().toISOString(), data }, null, 2);
}

export function parseAppBackup(text: string): AppData {
  let envelope: unknown;
  try { envelope = JSON.parse(text.replace(/^\uFEFF/, '')); }
  catch { throw new Error('Tệp sao lưu không phải JSON hợp lệ. Vui lòng chọn tệp sao lưu xuất từ Finio.'); }
  if (typeof envelope !== 'object' || envelope === null || Array.isArray(envelope)) {
    throw new Error('Định dạng tệp sao lưu không hợp lệ. Vui lòng chọn tệp sao lưu xuất từ Finio.');
  }
  const backup = envelope as { version?: unknown; data?: unknown };
  if (backup.version !== 1) throw new Error('Phiên bản tệp sao lưu chưa được hỗ trợ. Vui lòng dùng bản sao lưu Finio phiên bản 1.');
  if (!validData(backup.data)) throw new Error('Dữ liệu trong tệp sao lưu không hợp lệ hoặc đã bị hỏng. Vui lòng kiểm tra lại tệp sao lưu.');
  return backup.data;
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (validData(parsed)) return parsed;
    }
  } catch { /* Browser storage can be unavailable or contain an older schema. */ }
  return createDemoData();
}

export function saveData(data: AppData): boolean {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); return true; }
  catch { return false; }
}
