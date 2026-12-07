import { useEffect, useRef, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';
import { ArrowUpRight, Check, CreditCard, Download, FileUp, Gift, GraduationCap, Heart, Landmark, Laptop, Moon, Pencil, PiggyBank, Plus, RotateCcw, ShieldCheck, ShoppingBag, Smartphone, Sparkles, Sun, Target, Trash2, TrendingUp, Utensils, Wallet, Zap, Car, Film } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import type { Account, AppData, Budget, Goal, Settings } from '../lib/types';
import { CATEGORIES, formatCompactMoney, formatMoney, getAccountBalance, getCategorySpending, getMonthTransactions, getMonthlyTrend, getTotals } from '../lib/finance';
import './feature-pages.css';

const categoryIcons: Record<string, typeof Wallet> = { food: Utensils, shopping: ShoppingBag, transport: Car, bills: Zap, entertainment: Film, health: Heart, education: GraduationCap, salary: Landmark, freelance: Laptop, investment: TrendingUp, gift: Gift, other: Wallet };
const categoryOf = (id: string) => CATEGORIES.find((item) => item.id === id);
const percent = (value: number, total: number) => total > 0 ? Math.round(value / total * 100) : 0;
const dateLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('vi-VN');

function CategoryBadge({ category }: { category: string }) {
  const item = categoryOf(category);
  const Icon = categoryIcons[category] || Wallet;
  return <span className="fp-category-icon" style={{ '--item-color': item?.color || '#8a94a6' } as CSSProperties}><Icon size={21} strokeWidth={1.8} /></span>;
}

function CardActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return <div className="fp-card-actions"><button className="icon-button" onClick={onEdit} aria-label={`Chỉnh sửa ${name}`} title="Chỉnh sửa"><Pencil size={16} /></button><button className="icon-button fp-delete" onClick={onDelete} aria-label={`Xóa ${name}`} title="Xóa"><Trash2 size={16} /></button></div>;
}

function EmptyState({ icon: Icon, title, text, onAdd, button }: { icon: typeof Wallet; title: string; text: string; onAdd?: () => void; button?: string }) {
  return <div className="panel empty-state fp-empty"><span className="fp-empty-icon"><Icon size={30} /></span><h3>{title}</h3><p>{text}</p>{onAdd && <button className="btn btn-primary" onClick={onAdd}><Plus size={17} />{button || 'Bắt đầu ngay'}</button>}</div>;
}

export function BudgetsPage({ data, month, onAdd, onEdit, onDelete }: { data: AppData; month: string; onAdd: () => void; onEdit: (budget: Budget) => void; onDelete: (budget: Budget) => void }) {
  const transactions = getMonthTransactions(data.transactions, month);
  const spending = getCategorySpending(transactions);
  const totalLimit = data.budgets.reduce((sum, item) => sum + item.limit, 0);
  const budgetExpense = data.budgets.reduce((sum, item) => sum + (spending.find((row) => row.category === item.category)?.amount || 0), 0);
  const exceeded = data.budgets.filter((item) => (spending.find((row) => row.category === item.category)?.amount || 0) > item.limit).length;
  return <div className="fp-page">
    <div className="fp-summary-strip panel"><div className="fp-summary-lead"><span className="fp-summary-symbol"><Wallet size={25} /></span><div><span className="fp-eyebrow">NGÂN SÁCH TRONG THÁNG</span><strong>{formatMoney(totalLimit)}</strong></div></div><div><span className="muted">Đã sử dụng</span><strong>{formatMoney(budgetExpense)}</strong></div><div><span className="muted">Còn lại</span><strong className={budgetExpense > totalLimit ? 'fp-red-text' : 'fp-green-text'}>{formatMoney(totalLimit - budgetExpense)}</strong></div><button className="btn btn-primary" onClick={onAdd}><Plus size={17} />Tạo ngân sách</button></div>
    {exceeded > 0 && <div className="fp-notice fp-notice-warning"><Zap size={19} /><span>Có <strong>{exceeded} danh mục</strong> đã vượt ngân sách. Hãy điều chỉnh kế hoạch chi tiêu để giữ cân bằng nhé.</span></div>}
    {!data.budgets.length ? <EmptyState icon={Wallet} title="Chi tiêu có kế hoạch, an tâm mỗi ngày" text="Đặt giới hạn cho từng danh mục và theo dõi ngân sách của bạn tại đây." onAdd={onAdd} button="Tạo ngân sách đầu tiên" /> : <div className="fp-card-grid">
      {data.budgets.map((budget) => {
        const category = categoryOf(budget.category);
        const amount = spending.find((item) => item.category === budget.category)?.amount || 0;
        const used = percent(amount, budget.limit);
        const color = used >= 100 ? '#ef6868' : used >= 80 ? '#e8a43b' : category?.color || '#16866a';
        return <article className="panel fp-budget-card" key={budget.id}>
          <div className="fp-card-top"><CategoryBadge category={budget.category} /><CardActions name={category?.name || budget.category} onEdit={() => onEdit(budget)} onDelete={() => onDelete(budget)} /></div>
          <h3>{category?.name || budget.category}</h3><div className="fp-budget-amount"><strong>{formatMoney(amount)}</strong><span className="muted">/ {formatMoney(budget.limit)}</span></div>
          <div className="fp-progress" role="progressbar" aria-label={`Ngân sách ${category?.name}`} aria-valuenow={Math.min(used, 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.min(used, 100)}%`, background: color }} /></div>
          <div className="fp-budget-foot"><span className={used >= 100 ? 'fp-red-text' : 'muted'}>{used > 100 ? `Vượt ${formatMoney(amount - budget.limit)}` : `Còn ${formatMoney(budget.limit - amount)}`}</span><strong style={{ color }}>{used}%</strong></div>
          <span className={`fp-budget-status ${used >= 100 ? 'fp-status-danger' : used >= 80 ? 'fp-status-warning' : 'fp-status-good'}`}>{used >= 100 ? 'Cần chú ý' : used >= 80 ? 'Gần chạm giới hạn' : 'Trong kế hoạch'}</span>
        </article>;
      })}
      <button className="fp-add-card" onClick={onAdd}><span><Plus size={25} /></span><strong>Thêm một ngân sách</strong><small>Lên kế hoạch cho những điều quan trọng</small></button>
    </div>}
    <div className="fp-tip"><Sparkles size={19} /><p><strong>Một mẹo nhỏ cho bạn</strong> Quy tắc 50/30/20: dành 50% thu nhập cho nhu cầu thiết yếu, 30% cho sở thích và 20% cho tiết kiệm.</p></div>
  </div>;
}

export function AccountsPage({ data, onAdd, onEdit, onDelete }: { data: AppData; onAdd: () => void; onEdit: (account: Account) => void; onDelete: (account: Account) => void }) {
  const total = data.accounts.reduce((sum, account) => sum + getAccountBalance(account, data.transactions), 0);
  const accountType = { bank: 'Tài khoản ngân hàng', cash: 'Tiền mặt', ewallet: 'Ví điện tử' };
  return <div className="fp-page">
    <div className="fp-account-hero"><div><span className="fp-eyebrow">TỔNG TÀI SẢN HIỆN TẠI</span><h2>{formatMoney(total)}</h2><p>Tất cả tài khoản của bạn, trong một không gian.</p></div><span className="fp-account-hero-icon"><Wallet size={59} strokeWidth={1.3} /></span></div>
    <div className="fp-section-heading"><div><h2>Tài khoản của tôi <span className="fp-count">{data.accounts.length}</span></h2><p className="muted">Theo dõi số dư và nguồn tiền một cách dễ dàng.</p></div><button className="btn btn-primary" onClick={onAdd}><Plus size={17} />Thêm tài khoản</button></div>
    {!data.accounts.length ? <EmptyState icon={CreditCard} title="Thêm tài khoản đầu tiên" text="Tạo tài khoản ngân hàng, tiền mặt hoặc ví điện tử để bắt đầu ghi chép thu chi." onAdd={onAdd} button="Thêm tài khoản" /> : <div className="fp-card-grid">
      {data.accounts.map((account) => {
        const Icon = account.type === 'bank' ? Landmark : account.type === 'cash' ? Wallet : Smartphone;
        const balance = getAccountBalance(account, data.transactions);
        const count = data.transactions.filter((item) => item.accountId === account.id).length;
        return <article className="panel fp-account-card" key={account.id} style={{ '--account-color': account.color } as CSSProperties}>
          <div className="fp-card-top"><span className="fp-bank-icon"><Icon size={24} /></span><CardActions name={account.name} onEdit={() => onEdit(account)} onDelete={() => onDelete(account)} /></div>
          <h3>{account.name}</h3><span className="muted fp-account-type">{accountType[account.type]} {account.lastFour && `• •••• ${account.lastFour}`}</span>
          <div className="fp-account-balance"><span>Số dư hiện tại</span><strong className={balance < 0 ? 'fp-red-text' : ''}>{formatMoney(balance)}</strong></div>
          <div className="fp-account-footer"><span><span className="fp-live-dot" />Theo dõi thủ công</span><span>{count} giao dịch</span></div>
        </article>;
      })}
      <button className="fp-add-card" onClick={onAdd}><span><Plus size={25} /></span><strong>Thêm tài khoản mới</strong><small>Ngân hàng, tiền mặt hoặc ví điện tử</small></button>
    </div>}
    <div className="fp-tip"><ShieldCheck size={21} /><p><strong>Không gian tài chính riêng tư</strong> Số dư được tính từ số dư ban đầu và các giao dịch bạn ghi lại. Dữ liệu được lưu trên trình duyệt này.</p></div>
  </div>;
}

export function GoalsPage({ data, onAdd, onEdit, onDelete, onContribute }: { data: AppData; onAdd: () => void; onEdit: (goal: Goal) => void; onDelete: (goal: Goal) => void; onContribute: (goal: Goal) => void }) {
  const totalSaved = data.goals.reduce((sum, item) => sum + item.saved, 0);
  const totalTarget = data.goals.reduce((sum, item) => sum + item.target, 0);
  const complete = data.goals.filter((item) => item.saved >= item.target).length;
  return <div className="fp-page">
    <div className="fp-goal-banner"><div className="fp-goal-banner-copy"><span className="fp-tag"><Sparkles size={14} /> TỪNG BƯỚC ĐẾN ƯỚC MƠ</span><h2>Hôm nay tiết kiệm.<br />Ngày mai tự do.</h2><p>Mỗi khoản nhỏ hôm nay là một bước gần hơn đến điều bạn mong muốn.</p><button className="btn btn-primary" onClick={onAdd}><Plus size={17} />Tạo mục tiêu mới</button></div><div className="fp-goal-art" aria-hidden="true"><span className="fp-art-star">✦</span><span className="fp-art-coin">₫</span><PiggyBank size={100} strokeWidth={1.15} /><span className="fp-art-small-star">✦</span></div></div>
    <div className="fp-mini-stat-grid"><div className="panel fp-mini-stat"><span className="fp-mini-icon"><PiggyBank size={21} /></span><div><span className="muted">Đã tích lũy cho mục tiêu</span><strong>{formatMoney(totalSaved)}</strong></div></div><div className="panel fp-mini-stat"><span className="fp-mini-icon fp-lavender"><Target size={21} /></span><div><span className="muted">Tổng giá trị mục tiêu</span><strong>{formatMoney(totalTarget)}</strong></div></div><div className="panel fp-mini-stat"><span className="fp-mini-icon fp-peach"><Check size={21} /></span><div><span className="muted">Mục tiêu đã hoàn thành</span><strong>{complete}<small> / {data.goals.length} mục tiêu</small></strong></div></div></div>
    <div className="fp-section-heading"><div><h2>Những điều đang hướng đến</h2><p className="muted">Một chút kiên trì, một tương lai rộng mở.</p></div></div>
    {!data.goals.length ? <EmptyState icon={Target} title="Ước mơ của bạn bắt đầu từ đây" text="Đặt mục tiêu, theo dõi số tiền tích lũy và ăn mừng từng cột mốc." onAdd={onAdd} button="Tạo mục tiêu đầu tiên" /> : <div className="fp-card-grid">
      {data.goals.map((goal) => {
        const progress = percent(goal.saved, goal.target);
        const reached = goal.saved >= goal.target;
        return <article className="panel fp-goal-card" key={goal.id} style={{ '--goal-color': goal.color } as CSSProperties}>
          <div className="fp-card-top"><span className="fp-goal-emoji" aria-hidden="true">{goal.emoji}</span><CardActions name={goal.name} onEdit={() => onEdit(goal)} onDelete={() => onDelete(goal)} /></div>
          <h3>{goal.name}</h3><p className="muted fp-goal-deadline">{reached ? 'Bạn đã làm được! 🎉' : `Hướng đến ngày ${dateLabel(goal.deadline)}`}</p>
          <div className="fp-goal-amount"><strong>{formatMoney(goal.saved)}</strong><span className="muted">/ {formatMoney(goal.target)}</span></div>
          <div className="fp-progress" role="progressbar" aria-label={`Tiến độ ${goal.name}`} aria-valuenow={Math.min(progress, 100)} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${Math.min(progress, 100)}%`, background: goal.color }} /></div>
          <div className="fp-budget-foot"><span className="muted">{reached ? 'Hoàn thành mục tiêu' : `Còn ${formatMoney(goal.target - goal.saved)}`}</span><strong className="fp-green-text">{progress}%</strong></div>
          <button className={`btn ${reached ? 'btn-secondary' : 'btn-primary'} fp-contribute`} onClick={() => onContribute(goal)} disabled={reached}>{reached ? <Check size={17} /> : <Plus size={17} />}{reached ? 'Đã hoàn thành' : 'Thêm tích lũy'}</button>
        </article>;
      })}
    </div>}
    <div className="fp-tip"><PiggyBank size={21} /><p><strong>Biến tiết kiệm thành thói quen</strong> Khoản tích lũy tại đây dùng để theo dõi mục tiêu riêng; hãy ghi thêm giao dịch nếu bạn muốn cập nhật số dư tài khoản.</p></div>
  </div>;
}

export function ReportsPage({ data, month }: { data: AppData; month: string }) {
  const transactions = getMonthTransactions(data.transactions, month);
  const totals = getTotals(transactions);
  const categories = getCategorySpending(transactions).map((item) => ({ ...item, name: categoryOf(item.category)?.name || item.category, color: categoryOf(item.category)?.color || '#9a83db' })).sort((a, b) => b.amount - a.amount);
  const trend = getMonthlyTrend(data.transactions, month);
  const savingsRate = percent(totals.income - totals.expense, totals.income);
  const topCategory = categories[0];
  const expenseCount = transactions.filter((item) => item.type === 'expense').length;
  return <div className="fp-page">
    <div className="fp-mini-stat-grid"><div className="panel fp-mini-stat"><span className="fp-mini-icon"><TrendingUp size={22} /></span><div><span className="muted">Tỷ lệ tiết kiệm</span><strong className={savingsRate < 0 ? 'fp-red-text' : ''}>{savingsRate}%</strong><small className="muted">{totals.income > 0 ? 'Thu nhập còn lại sau chi tiêu' : 'Chưa có thu nhập trong tháng'}</small></div></div><div className="panel fp-mini-stat"><span className="fp-mini-icon fp-lavender"><ShoppingBag size={22} /></span><div><span className="muted">Chi tiêu nhiều nhất</span><strong className="fp-word-stat">{topCategory?.name || 'Chưa có dữ liệu'}</strong><small className="muted">{topCategory ? `${percent(topCategory.amount, totals.expense)}% tổng chi tiêu` : 'Thêm giao dịch để xem phân tích'}</small></div></div><div className="panel fp-mini-stat"><span className="fp-mini-icon fp-peach"><ArrowUpRight size={22} /></span><div><span className="muted">Trung bình mỗi khoản chi</span><strong>{formatMoney(expenseCount ? totals.expense / expenseCount : 0)}</strong><small className="muted">Dựa trên {expenseCount} giao dịch chi tiêu</small></div></div></div>
    <div className="fp-report-grid"><section className="panel fp-chart-panel"><div className="panel-heading"><div><h2 className="panel-title">Bức tranh thu chi</h2><p className="muted">Theo dõi dòng tiền trong 6 tháng gần nhất</p></div><span className="fp-chart-chip">6 tháng</span></div><div className="fp-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={trend} barGap={5} margin={{ top: 14, right: 6, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 5" /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} dy={9} /><YAxis axisLine={false} tickLine={false} width={48} tick={{ fill: 'var(--muted)', fontSize: 10 }} tickFormatter={(value: number) => formatCompactMoney(value)} /><Tooltip formatter={value => formatMoney(Number(value ?? 0))} cursor={{ fill: 'var(--surface-soft)' }} contentStyle={{ border: '1px solid var(--border)', borderRadius: 12, background: 'var(--surface)', fontSize: 12 }} /><Legend iconType="circle" iconSize={8} wrapperStyle={{ paddingTop: 21, fontSize: 11 }} /><Bar dataKey="income" name="Thu nhập" fill="#16866a" radius={[5, 5, 0, 0]} maxBarSize={24} /><Bar dataKey="expense" name="Chi tiêu" fill="#bfdcd2" radius={[5, 5, 0, 0]} maxBarSize={24} /></BarChart></ResponsiveContainer></div></section>
    <section className="panel fp-chart-panel"><div className="panel-heading"><div><h2 className="panel-title">Chi tiêu theo danh mục</h2><p className="muted">Tiền của bạn đang đi đâu?</p></div></div>{!categories.length ? <div className="fp-chart-empty"><ShoppingBag size={32} /><p>Chưa có chi tiêu trong tháng này.</p></div> : <><div className="fp-donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categories} dataKey="amount" nameKey="name" innerRadius={69} outerRadius={95} paddingAngle={4} cornerRadius={5} stroke="none">{categories.map((item) => <Cell key={item.category} fill={item.color} />)}</Pie><Tooltip formatter={value => formatMoney(Number(value ?? 0))} contentStyle={{ border: '1px solid var(--border)', borderRadius: 12, background: 'var(--surface)', fontSize: 12 }} /></PieChart></ResponsiveContainer><div className="fp-donut-center"><span>Tổng chi tiêu</span><strong>{formatCompactMoney(totals.expense)}</strong></div></div><div className="fp-donut-legend">{categories.slice(0, 4).map((item) => <span key={item.category}><i style={{ background: item.color }} />{item.name}<strong>{percent(item.amount, totals.expense)}%</strong></span>)}</div></>}</section></div>
    <section className="panel fp-breakdown"><div className="panel-heading"><div><h2 className="panel-title">Chi tiết chi tiêu</h2><p className="muted">Nhìn rõ từng khoản, quyết định tốt hơn</p></div><span className="fp-chart-chip">{categories.length} danh mục</span></div>{!categories.length ? <div className="fp-chart-empty"><p>Ghi lại khoản chi đầu tiên để xem thống kê.</p></div> : <div className="fp-category-list">{categories.map((item) => <div className="fp-category-row" key={item.category}><CategoryBadge category={item.category} /><span className="fp-category-name">{item.name}</span><div className="fp-progress"><span style={{ width: `${percent(item.amount, totals.expense)}%`, background: item.color }} /></div><strong>{formatMoney(item.amount)}</strong><span className="muted fp-category-percent">{percent(item.amount, totals.expense)}%</span></div>)}</div>}</section>
    {totals.income > 0 && <div className="fp-tip"><Sparkles size={21} /><p><strong>{savingsRate >= 20 ? 'Bạn đang xây dựng thói quen rất tốt!' : 'Từng điều chỉnh nhỏ đều có ý nghĩa.'}</strong>{savingsRate >= 20 ? ` Bạn đã giữ lại ${savingsRate}% thu nhập trong tháng. Hãy tiếp tục dành phần này cho các mục tiêu của mình.` : ' Thử đặt ngân sách cho danh mục chi nhiều nhất và hướng đến tiết kiệm ít nhất 20% thu nhập.'}</p></div>}
  </div>;
}

export function SettingsPage({ data, onUpdateSettings, onExport, onImport, onBackup, onRestore, onReset, onClear }: { data: AppData; onUpdateSettings: (settings: Settings) => void; onExport: () => void; onImport: (file: File) => void; onBackup: () => void; onRestore: (file: File) => void; onReset: () => void; onClear: () => void }) {
  const [name, setName] = useState(data.settings.name);
  const fileInput = useRef<HTMLInputElement>(null);
  const backupInput = useRef<HTMLInputElement>(null);
  useEffect(() => setName(data.settings.name), [data.settings.name]);
  const update = (patch: Partial<Settings>) => onUpdateSettings({ ...data.settings, ...patch });
  const submitProfile = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); const trimmed = name.trim(); if (trimmed) update({ name: trimmed }); };
  return <div className="fp-page fp-settings">
    <section className="panel fp-settings-section"><div className="fp-setting-heading"><span className="fp-setting-icon"><Wallet size={22} /></span><div><h2>Hồ sơ của bạn</h2><p className="muted">Một không gian tài chính mang dấu ấn cá nhân.</p></div></div><form onSubmit={submitProfile}><div className="fp-profile-row"><span className="fp-profile-avatar">{(data.settings.name.trim()[0] || 'F').toUpperCase()}</span><div><strong>{data.settings.name}</strong><span className="muted">Tài khoản cá nhân · Lưu trữ trên thiết bị</span></div></div><div className="fp-settings-fields"><label>Tên hiển thị<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={50} placeholder="Nhập tên của bạn" autoComplete="given-name" /></label><label>Đơn vị tiền tệ<input value="Việt Nam Đồng (VND ₫)" disabled aria-label="Đơn vị tiền tệ: Việt Nam Đồng" /></label></div><div className="fp-profile-save"><button className="btn btn-primary" type="submit" disabled={!name.trim() || name.trim() === data.settings.name}><Check size={17} />Lưu thay đổi</button></div></form></section>
    <section className="panel fp-settings-section"><div className="fp-setting-heading"><span className="fp-setting-icon fp-lavender"><Sun size={22} /></span><div><h2>Giao diện & trải nghiệm</h2><p className="muted">Chọn cách Finio đồng hành cùng bạn mỗi ngày.</p></div></div><div className="fp-setting-row"><div><strong>Chế độ giao diện</strong><p className="muted">Dễ chịu cho mắt, phù hợp với thói quen của bạn.</p></div><div className="fp-theme-choice" role="group" aria-label="Chế độ giao diện"><button className={data.settings.theme === 'light' ? 'active' : ''} onClick={() => update({ theme: 'light' })} aria-pressed={data.settings.theme === 'light'}><Sun size={17} />Sáng</button><button className={data.settings.theme === 'dark' ? 'active' : ''} onClick={() => update({ theme: 'dark' })} aria-pressed={data.settings.theme === 'dark'}><Moon size={17} />Tối</button></div></div><div className="fp-setting-row"><div><strong>Thông tin ngân sách</strong><p className="muted">Hiển thị thông báo trong ứng dụng khi sắp chạm giới hạn.</p></div><button type="button" className={`fp-toggle ${data.settings.notifications ? 'active' : ''}`} role="switch" aria-checked={data.settings.notifications} aria-label="Thông báo ngân sách trong ứng dụng" onClick={() => update({ notifications: !data.settings.notifications })}><span /></button></div></section>
    <section className="panel fp-settings-section"><div className="fp-setting-heading"><span className="fp-setting-icon fp-peach"><ShieldCheck size={22} /></span><div><h2>Dữ liệu & quyền riêng tư</h2><p className="muted">Bạn luôn là người nắm quyền với dữ liệu tài chính.</p></div></div><div className="fp-setting-row"><div><strong>Sao lưu toàn bộ dữ liệu</strong><p className="muted">Lưu tài khoản, số dư ban đầu, giao dịch, ngân sách và mục tiêu vào tệp JSON.</p></div><button className="btn btn-secondary" onClick={onBackup}><Download size={16} />Tải bản sao lưu</button></div><div className="fp-setting-row"><div><strong>Phục hồi bản sao lưu</strong><p className="muted">Khôi phục dữ liệu từ tệp JSON của Finio. Dữ liệu hiện tại sẽ được thay thế.</p></div><input ref={backupInput} className="fp-hidden-input" type="file" accept=".json,application/json" aria-label="Chọn bản sao lưu JSON" onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) onRestore(file); event.currentTarget.value = ''; }} /><button className="btn btn-secondary" onClick={() => backupInput.current?.click()}><FileUp size={16} />Chọn bản sao lưu</button></div><div className="fp-setting-row"><div><strong>Xuất giao dịch</strong><p className="muted">Tải tệp CSV để lưu trữ hoặc mở bằng Excel.</p></div><button className="btn btn-secondary" onClick={onExport}><Download size={16} />Xuất CSV</button></div><div className="fp-setting-row"><div><strong>Nhập giao dịch</strong><p className="muted">Nhập tệp CSV theo định dạng xuất của Finio.</p></div><input ref={fileInput} className="fp-hidden-input" type="file" accept=".csv,text/csv" aria-label="Chọn tệp CSV" onChange={(event) => { const file = event.currentTarget.files?.[0]; if (file) onImport(file); event.currentTarget.value = ''; }} /><button className="btn btn-secondary" onClick={() => fileInput.current?.click()}><FileUp size={16} />Nhập CSV</button></div><div className="fp-setting-row"><div><strong>Khôi phục dữ liệu mẫu</strong><p className="muted">Thay thế dữ liệu hiện tại bằng bộ dữ liệu trải nghiệm ban đầu.</p></div><button className="btn btn-secondary" onClick={onReset}><RotateCcw size={16} />Khôi phục</button></div><div className="fp-setting-row"><div><strong className="fp-red-text">Xóa toàn bộ dữ liệu</strong><p className="muted">Xóa giao dịch, tài khoản, ngân sách và mục tiêu trên thiết bị này.</p></div><button className="btn fp-danger-button" onClick={onClear}><Trash2 size={16} />Xóa dữ liệu</button></div></section>
    <div className="fp-settings-footer"><span className="fp-footer-mark">f.</span><div><strong>Finio</strong><p>Tài chính trong tầm tay. Phiên bản 1.0.0</p></div><span className="muted">Được tạo để đồng hành cùng bạn ♡</span></div>
  </div>;
}
