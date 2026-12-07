export type TransactionType = 'income' | 'expense';
export type Transaction = { id: string; type: TransactionType; amount: number; category: string; note: string; date: string; accountId: string };
export type Account = { id: string; name: string; type: 'bank' | 'cash' | 'ewallet'; initialBalance: number; color: string; lastFour: string };
export type Budget = { id: string; category: string; limit: number };
export type Goal = { id: string; name: string; target: number; saved: number; deadline: string; color: string; emoji: string };
export type Settings = { name: string; currency: 'VND'; theme: 'light' | 'dark'; notifications: boolean };
export type AppData = { transactions: Transaction[]; accounts: Account[]; budgets: Budget[]; goals: Goal[]; settings: Settings };
export type Page = 'overview' | 'transactions' | 'budgets' | 'accounts' | 'goals' | 'reports' | 'settings';
