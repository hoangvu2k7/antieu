import test from 'node:test';
import assert from 'node:assert/strict';
import { createDemoData, exportAppBackup, exportTransactionsCSV, getAccountBalance, getCategorySpending, getMonthTransactions, getMonthlyTrend, getTotals, loadData, localDate, parseAppBackup, parseTransactionsCSV, saveData, STORAGE_KEY } from './finance.ts';
import type { AppData, Transaction } from './types.ts';

function withStorage(callback: (storage: Storage) => void): void {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const values = new Map<string, string>();
  const storage: Storage = {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: key => values.get(key) ?? null,
    key: index => [...values.keys()][index] ?? null,
    removeItem: key => { values.delete(key); },
    setItem: (key, value) => { values.set(key, value); },
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  try { callback(storage); }
  finally {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  }
}

test('demo has coherent current-month totals and account balances', () => {
  const data = createDemoData(new Date(2026, 11, 7));
  const totals = getTotals(getMonthTransactions(data.transactions, '2026-12'));
  assert.equal(totals.income, 32_500_000);
  assert.equal(totals.expense, 12_860_000);
  assert.equal(totals.balance, 19_640_000);
  assert.equal(data.accounts.reduce((sum, account) => sum + getAccountBalance(account, data.transactions), 0), 80_450_000);
  assert.ok(data.transactions.every(transaction => transaction.date <= '2026-12-07'));
  assert.equal(getCategorySpending(getMonthTransactions(data.transactions, '2026-12')).reduce((sum, item) => sum + item.amount, 0), totals.expense);
});

test('monthly trend handles year boundaries and never mixes years', () => {
  const data = createDemoData(new Date(2026, 0, 2));
  const trend = getMonthlyTrend(data.transactions, '2026-01');
  assert.deepEqual(trend.map(month => month.label), ['Thg 8', 'Thg 9', 'Thg 10', 'Thg 11', 'Thg 12', 'Thg 1']);
  assert.equal(trend[5].income, 32_500_000);
  assert.equal(getMonthTransactions(data.transactions, '2025-01').length, 0);
  assert.ok(data.transactions.every(transaction => transaction.date <= '2026-01-02'));
});

test('account balance isolates transactions and applies income/expense signs', () => {
  const data = createDemoData(new Date(2026, 11, 7));
  const account = data.accounts[0];
  const transactions: Transaction[] = [
    { id: 'one', accountId: account.id, type: 'income', amount: 500, category: 'salary', date: '2026-12-01', note: '' },
    { id: 'two', accountId: account.id, type: 'expense', amount: 200, category: 'food', date: '2026-12-02', note: '' },
    { id: 'three', accountId: 'cash', type: 'expense', amount: 900, category: 'food', date: '2026-12-03', note: '' },
  ];
  assert.equal(getAccountBalance({ ...account, initialBalance: 1000 }, transactions), 1300);
});

test('CSV round trip preserves Vietnamese text, commas, quotes and multiline notes', () => {
  const data = createDemoData(new Date(2026, 11, 7));
  data.transactions[0].note = 'Cà phê, "ít đường"\nCùng đồng nghiệp';
  const csv = exportTransactionsCSV(data.transactions, data.accounts);
  assert.ok(csv.startsWith('\uFEFF'));
  assert.deepEqual(parseTransactionsCSV(csv, data.accounts), data.transactions);
});

test('CSV rejects impossible dates, negative amounts, wrong categories and unknown accounts', () => {
  const data = createDemoData(new Date(2026, 11, 7));
  const sample = data.transactions.find(transaction => transaction.type === 'expense')!;
  for (const invalid of [
    { ...sample, date: '2026-02-30' },
    { ...sample, amount: -1 },
    { ...sample, amount: 1.5 },
    { ...sample, amount: Number.MAX_SAFE_INTEGER + 1 },
    { ...sample, amount: Number.POSITIVE_INFINITY },
    { ...sample, category: 'salary' },
    { ...sample, accountId: 'unknown' },
    { ...sample, type: 'transfer' as Transaction['type'] },
  ]) {
    assert.throws(() => parseTransactionsCSV(exportTransactionsCSV([invalid], data.accounts), data.accounts));
  }
  assert.throws(() => parseTransactionsCSV(exportTransactionsCSV([sample, sample], data.accounts), data.accounts), /trùng/);
  assert.throws(() => parseTransactionsCSV('id,type,amount\none,expense,1', data.accounts), /Định dạng/);
});

test('local dates use local calendar parts', () => {
  const date = new Date(2026, 0, 2, 0, 5);
  assert.equal(localDate(date), '2026-01-02');
});

test('CSV rejects duplicate headers, shifted columns and malformed quotes', () => {
  const { accounts } = createDemoData(new Date(2026, 11, 7));
  const header = 'id,type,amount,category,note,date,accountId';
  assert.throws(() => parseTransactionsCSV(`${header},note\nx,expense,1,food,note,2026-12-07,bank-vcb,note`, accounts), /Định dạng/);
  assert.throws(() => parseTransactionsCSV(`${header}\nx,expense,1,food,note,2026-12-07,bank-vcb,extra`, accounts), /Số cột/);
  assert.throws(() => parseTransactionsCSV(`${header}\nx,expense,1,food,note,2026-12-07`, accounts), /Số cột/);
  assert.throws(() => parseTransactionsCSV(`${header}\nx,expense,1,food,"note"extra,2026-12-07,bank-vcb`, accounts), /ngoặc kép/);
  assert.throws(() => parseTransactionsCSV(`${header}\nx,expense,1,food,"note,2026-12-07,bank-vcb`, accounts), /ngoặc kép/);
});

test('storage round trip preserves all data, including an empty workspace', () => {
  withStorage(() => {
    const data = createDemoData(new Date(2026, 11, 7));
    data.settings.name = 'Hồ sơ cá nhân';
    assert.equal(saveData(data), true);
    assert.deepEqual(loadData(), data);
    const empty = { ...data, accounts: [], transactions: [], goals: [], budgets: [] };
    assert.equal(saveData(empty), true);
    assert.deepEqual(loadData(), empty);
  });
});

test('malformed stored data safely falls back instead of reaching UI calculations', () => {
  const base = createDemoData(new Date(2026, 11, 7));
  base.settings.name = 'Malformed saved profile';
  const invalidMutations: ((data: AppData) => void)[] = [
    data => { data.transactions[0] = null as unknown as Transaction; },
    data => { data.transactions[0].amount = -1; },
    data => { data.transactions[0].amount = 0.5; },
    data => { data.transactions[0].amount = Number.MAX_SAFE_INTEGER + 1; },
    data => { data.transactions[0].accountId = 'missing'; },
    data => { data.transactions[0].date = '2026-02-30'; },
    data => { data.transactions.push({ ...data.transactions[0] }); },
    data => { data.accounts[0] = null as unknown as AppData['accounts'][number]; },
    data => { data.accounts[0].initialBalance = 0.5; },
    data => { data.accounts[0].initialBalance = Number.MAX_SAFE_INTEGER + 1; },
    data => { data.accounts[0].color = 'not-a-color'; },
    data => { data.budgets.push({ ...data.budgets[0], id: 'duplicate-category' }); },
    data => { data.budgets[1].id = data.budgets[0].id; },
    data => { data.budgets[0].limit = 1.25; },
    data => { data.goals[0].saved = data.goals[0].target + 1; },
    data => { data.goals[0].saved = -1; },
    data => { data.goals[0].target = Number.MAX_SAFE_INTEGER + 1; },
    data => { data.goals[1].id = data.goals[0].id; },
    data => { data.settings = null as unknown as AppData['settings']; },
  ];
  withStorage(storage => {
    for (const mutate of invalidMutations) {
      const invalid = structuredClone(base);
      mutate(invalid);
      storage.setItem(STORAGE_KEY, JSON.stringify(invalid));
      assert.equal(loadData().settings.name, 'Minh Anh');
    }
    for (const raw of ['{bad json', 'null', '[]', '"text"']) {
      storage.setItem(STORAGE_KEY, raw);
      assert.equal(loadData().settings.name, 'Minh Anh');
    }
  });
});

test('storage failures return useful fallback and save status', () => {
  withStorage(storage => {
    storage.getItem = () => { throw new Error('Access denied'); };
    storage.setItem = () => { throw new Error('Quota exceeded'); };
    assert.equal(loadData().settings.name, 'Minh Anh');
    assert.equal(saveData(createDemoData(new Date(2026, 11, 7))), false);
  });
});

test('workspace backup restores accounts, balances, budgets, goals and profile exactly', () => {
  const data = createDemoData(new Date(2026, 11, 7));
  data.settings = { ...data.settings, name: 'Nguyễn Hà Anh', theme: 'dark', notifications: false };
  data.accounts[0].initialBalance = -250_000;
  data.goals[0].saved = data.goals[0].target;
  data.transactions[0].note = 'Ghi chú có "ngoặc kép", dấu phẩy\nvà xuống dòng';
  const text = exportAppBackup(data);
  const envelope = JSON.parse(text) as { version: number; exportedAt: string; data: AppData };
  assert.equal(envelope.version, 1);
  assert.equal(new Date(envelope.exportedAt).toISOString(), envelope.exportedAt);
  const restored = parseAppBackup(text);
  assert.deepEqual(restored, data);
  assert.deepEqual(restored.accounts.map(account => getAccountBalance(account, restored.transactions)), data.accounts.map(account => getAccountBalance(account, data.transactions)));
  assert.deepEqual(getTotals(getMonthTransactions(restored.transactions, '2026-12')), getTotals(getMonthTransactions(data.transactions, '2026-12')));
  assert.deepEqual(parseAppBackup(`\uFEFF${text}`), data);
  const empty = { ...data, accounts: [], transactions: [], goals: [], budgets: [] };
  assert.deepEqual(parseAppBackup(exportAppBackup(empty)), empty);
});

test('workspace backup rejects malformed JSON, invalid envelopes and unsupported versions', () => {
  const data = createDemoData(new Date(2026, 11, 7));
  for (const text of ['{bad json', '', 'null', '[]', '"text"']) {
    assert.throws(() => parseAppBackup(text), /sao lưu/);
  }
  for (const version of [undefined, null, 0, 2, '1']) {
    assert.throws(() => parseAppBackup(JSON.stringify({ version, data })), /Phiên bản/);
  }
});

test('workspace backup validates nested finance data before restoring', () => {
  const data = createDemoData(new Date(2026, 11, 7));
  const orphanTransaction = structuredClone(data);
  orphanTransaction.accounts = [];
  const excessSavings = structuredClone(data);
  excessSavings.goals[0].saved = excessSavings.goals[0].target + 1;
  const duplicateBudget = structuredClone(data);
  duplicateBudget.budgets.push({ ...duplicateBudget.budgets[0], id: 'duplicate-category' });
  for (const invalid of [undefined, null, {}, orphanTransaction, excessSavings, duplicateBudget]) {
    assert.throws(() => parseAppBackup(JSON.stringify({ version: 1, data: invalid })), /Dữ liệu/);
  }
});
