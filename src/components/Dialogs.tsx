import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDownLeft, ArrowUpRight, Check, Plus, X } from 'lucide-react';
import { CATEGORIES, formatMoney, localDate } from '../lib/finance';
import type { Account, Budget, Goal, Transaction, TransactionType } from '../lib/types';

type CloseProps = { onClose: () => void };
type ModalProps = CloseProps & { title: string; description?: string; children: ReactNode; wide?: boolean };

const COLORS = [
  { value: '#16866a', name: 'Xanh ngọc' },
  { value: '#8b6cef', name: 'Tím' },
  { value: '#4b8de8', name: 'Xanh dương' },
  { value: '#ee8a68', name: 'Cam san hô' },
  { value: '#e5af46', name: 'Vàng' },
  { value: '#53627a', name: 'Xám xanh' },
];

function validDate(value: string) {
  const parsed = new Date(`${value}T12:00:00`);
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parsed.getTime()) && localDate(parsed) === value;
}

function positiveMoney(value: string) {
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export function Modal({ title, description, onClose, children, wide = false }: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusFrame = requestAnimationFrame(() => {
      const initialFocus = dialogRef.current?.querySelector<HTMLElement>('[data-autofocus]') || dialogRef.current?.querySelector<HTMLElement>('input:not([type="hidden"]), select, button');
      (initialFocus || dialogRef.current)?.focus();
    });
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCloseRef.current();
      }
      if (event.key !== 'Tab') return;
      const elements = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex="0"]') || []);
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!first) {
        event.preventDefault();
        dialogRef.current?.focus();
      } else if (event.shiftKey && (document.activeElement === first || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !dialogRef.current?.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', handleKey);
    return () => {
      cancelAnimationFrame(focusFrame);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKey);
      previousFocus?.focus();
    };
  }, []);

  return createPortal(
    <div className="modal-backdrop" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`modal${wide ? ' modal-wide' : ''}`} ref={dialogRef} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={description ? descriptionId : undefined} tabIndex={-1}>
        <div className="modal-header">
          <div><h2 id={titleId}>{title}</h2>{description && <p id={descriptionId}>{description}</p>}</div>
          <button className="modal-close" onClick={onClose} type="button" aria-label="Đóng hộp thoại"><X size={20} /></button>
        </div>
        <div className="modal-body">{children}</div>
      </section>
    </div>, document.body,
  );
}

function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return <div className="color-options" role="group" aria-label="Chọn màu sắc">{COLORS.map(color => <button key={color.value} type="button" className={`color-choice${value === color.value ? ' active' : ''}`} style={{ backgroundColor: color.value }} aria-label={color.name} aria-pressed={value === color.value} onClick={() => onChange(color.value)}>{value === color.value && <Check size={16} color="white" />}</button>)}</div>;
}

export function TransactionDialog({ transaction, accounts, onSave, onClose }: CloseProps & { transaction?: Transaction; accounts: Account[]; onSave: (value: Transaction) => void }) {
  const [type, setType] = useState<TransactionType>(transaction?.type || 'expense');
  const [amount, setAmount] = useState(transaction ? String(transaction.amount) : '');
  const [category, setCategory] = useState(transaction?.category || 'food');
  const [date, setDate] = useState(transaction?.date || localDate(new Date()));
  const [accountId, setAccountId] = useState(transaction?.accountId || accounts[0]?.id || '');
  const [note, setNote] = useState(transaction?.note || '');
  const [error, setError] = useState('');
  const categories = CATEGORIES.filter(item => item.type === type);

  function changeType(value: TransactionType) {
    setType(value);
    if (!CATEGORIES.some(item => item.id === category && item.type === value)) setCategory(CATEGORIES.find(item => item.type === value)?.id || '');
    setError('');
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const parsedAmount = positiveMoney(amount);
    if (!parsedAmount) { setError('Vui lòng nhập số tiền nguyên lớn hơn 0.'); return; }
    if (!validDate(date)) { setError('Vui lòng chọn ngày giao dịch hợp lệ.'); return; }
    if (!accounts.some(item => item.id === accountId)) { setError('Vui lòng chọn một tài khoản để ghi nhận giao dịch.'); return; }
    const selectedCategory = categories.find(item => item.id === category);
    if (!selectedCategory) { setError('Vui lòng chọn danh mục phù hợp.'); return; }
    onSave({ id: transaction?.id || crypto.randomUUID(), type, amount: parsedAmount, category, date, accountId, note: note.trim() || selectedCategory.name });
  }

  return <Modal title={transaction ? 'Chỉnh sửa giao dịch' : 'Thêm giao dịch'} description="Mỗi khoản thu chi, một bước gần hơn đến mục tiêu." onClose={onClose}>
    <form onSubmit={submit}>
      <div className="segmented-control" role="group" aria-label="Loại giao dịch">
        <button type="button" className={type === 'expense' ? 'active' : ''} aria-pressed={type === 'expense'} onClick={() => changeType('expense')}><ArrowUpRight size={17} /> Khoản chi</button>
        <button type="button" className={type === 'income' ? 'active' : ''} aria-pressed={type === 'income'} onClick={() => changeType('income')}><ArrowDownLeft size={17} /> Khoản thu</button>
      </div>
      <div className="form-grid">
        <label className="form-field full-width"><span>Số tiền <span aria-hidden="true">*</span></span><div className="input-prefix"><input data-autofocus type="number" inputMode="numeric" min="1" step="1" max={Number.MAX_SAFE_INTEGER} required placeholder="0" value={amount} onChange={event => setAmount(event.target.value)} aria-label="Số tiền" /><span>VNĐ</span></div></label>
        <label className="form-field"><span>Danh mục</span><select required value={category} onChange={event => setCategory(event.target.value)}>{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        <label className="form-field"><span>Ngày giao dịch</span><input type="date" required value={date} onChange={event => setDate(event.target.value)} /></label>
        <label className="form-field full-width"><span>Tài khoản</span><select required value={accountId} onChange={event => setAccountId(event.target.value)}>{accounts.length === 0 && <option value="">Hãy tạo tài khoản trước</option>}{accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select></label>
        <label className="form-field full-width"><span>Ghi chú <small>(không bắt buộc)</small></span><input type="text" maxLength={160} value={note} onChange={event => setNote(event.target.value)} placeholder="Bạn đã chi tiêu cho điều gì?" /></label>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><button className="btn btn-secondary" type="button" onClick={onClose}>Hủy</button><button className="btn btn-primary" type="submit" disabled={accounts.length === 0}><Check size={17} />{transaction ? 'Lưu thay đổi' : 'Lưu giao dịch'}</button></div>
    </form>
  </Modal>;
}

export function BudgetDialog({ budget, existing, onSave, onClose }: CloseProps & { budget?: Budget; existing: Budget[]; onSave: (value: Budget) => void }) {
  const categories = CATEGORIES.filter(item => item.type === 'expense' && !existing.some(itemBudget => itemBudget.category === item.id && itemBudget.id !== budget?.id));
  const [category, setCategory] = useState(budget?.category || categories[0]?.id || '');
  const [limit, setLimit] = useState(budget ? String(budget.limit) : '');
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    const amount = positiveMoney(limit);
    if (!amount) { setError('Ngân sách cần là số tiền nguyên lớn hơn 0.'); return; }
    if (!categories.some(item => item.id === category)) { setError('Danh mục này đã có ngân sách. Hãy chọn danh mục khác.'); return; }
    onSave({ id: budget?.id || crypto.randomUUID(), category, limit: amount });
  }
  return <Modal title={budget ? 'Điều chỉnh ngân sách' : 'Tạo ngân sách'} description="Đặt giới hạn chi tiêu hàng tháng cho từng danh mục." onClose={onClose}>
    <form onSubmit={submit}><div className="form-grid">
      <label className="form-field full-width"><span>Danh mục</span><select data-autofocus required value={category} onChange={event => setCategory(event.target.value)}>{categories.length === 0 && <option value="">Tất cả danh mục đã có ngân sách</option>}{categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="form-field full-width"><span>Giới hạn mỗi tháng</span><div className="input-prefix"><input type="number" inputMode="numeric" min="1" step="1" required placeholder="Ví dụ: 3.000.000" value={limit} onChange={event => setLimit(event.target.value)} aria-label="Giới hạn mỗi tháng" /><span>VNĐ</span></div></label>
    </div>{error && <p className="form-error" role="alert">{error}</p>}<div className="form-actions"><button className="btn btn-secondary" type="button" onClick={onClose}>Hủy</button><button className="btn btn-primary" type="submit" disabled={categories.length === 0}><Check size={17} />{budget ? 'Lưu ngân sách' : 'Tạo ngân sách'}</button></div></form>
  </Modal>;
}

export function GoalDialog({ goal, onSave, onClose }: CloseProps & { goal?: Goal; onSave: (value: Goal) => void }) {
  const [name, setName] = useState(goal?.name || '');
  const [target, setTarget] = useState(goal ? String(goal.target) : '');
  const [saved, setSaved] = useState(goal ? String(goal.saved) : '0');
  const [deadline, setDeadline] = useState(goal?.deadline || '');
  const [color, setColor] = useState(goal?.color || COLORS[0].value);
  const [emoji, setEmoji] = useState(goal?.emoji || '🎯');
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    const targetAmount = positiveMoney(target);
    const savedAmount = Number(saved);
    if (!name.trim()) { setError('Vui lòng đặt tên cho mục tiêu của bạn.'); return; }
    if (!targetAmount || !Number.isSafeInteger(savedAmount) || savedAmount < 0 || savedAmount > targetAmount) { setError('Số tiền mục tiêu phải lớn hơn 0 và không nhỏ hơn số tiền đã tiết kiệm.'); return; }
    if (!validDate(deadline) || (!goal && deadline < localDate(new Date()))) { setError('Vui lòng chọn hạn hoàn thành từ hôm nay trở đi.'); return; }
    onSave({ id: goal?.id || crypto.randomUUID(), name: name.trim(), target: targetAmount, saved: savedAmount, deadline, color, emoji });
  }
  return <Modal title={goal ? 'Chỉnh sửa mục tiêu' : 'Một mục tiêu mới'} description="Biến những dự định lớn thành từng bước tiết kiệm nhỏ." onClose={onClose}>
    <form onSubmit={submit}><div className="form-grid">
      <label className="form-field full-width"><span>Tên mục tiêu</span><input data-autofocus required maxLength={70} value={name} onChange={event => setName(event.target.value)} placeholder="Ví dụ: Chuyến đi Nhật Bản" /></label>
      <label className="form-field"><span>Số tiền cần đạt (VNĐ)</span><input required type="number" inputMode="numeric" min={Math.max(1, Number(saved) || 1)} step="1" value={target} onChange={event => setTarget(event.target.value)} placeholder="20.000.000" /></label>
      <label className="form-field"><span>Đã tiết kiệm (VNĐ)</span><input required type="number" inputMode="numeric" min="0" max={Number(target) || undefined} step="1" value={saved} onChange={event => setSaved(event.target.value)} /></label>
      <label className="form-field"><span>Hạn hoàn thành</span><input required type="date" min={goal ? undefined : localDate(new Date())} value={deadline} onChange={event => setDeadline(event.target.value)} /></label>
      <label className="form-field"><span>Biểu tượng</span><select value={emoji} onChange={event => setEmoji(event.target.value)}><option value="🎯">🎯 Mục tiêu</option><option value="✈️">✈️ Du lịch</option><option value="🏖️">🏖️ Kỳ nghỉ</option><option value="💻">💻 Công nghệ</option><option value="🏠">🏠 Nhà cửa</option><option value="🛡️">🛡️ Dự phòng</option><option value="🎓">🎓 Học tập</option><option value="🚗">🚗 Phương tiện</option></select></label>
      <div className="form-field full-width"><span>Màu sắc</span><ColorPicker value={color} onChange={setColor} /></div>
    </div>{error && <p className="form-error" role="alert">{error}</p>}<div className="form-actions"><button className="btn btn-secondary" type="button" onClick={onClose}>Hủy</button><button className="btn btn-primary" type="submit"><Check size={17} />{goal ? 'Lưu thay đổi' : 'Tạo mục tiêu'}</button></div></form>
  </Modal>;
}

export function AccountDialog({ account, onSave, onClose }: CloseProps & { account?: Account; onSave: (value: Account) => void }) {
  const [name, setName] = useState(account?.name || '');
  const [type, setType] = useState<Account['type']>(account?.type || 'bank');
  const [balance, setBalance] = useState(account ? String(account.initialBalance) : '0');
  const [lastFour, setLastFour] = useState(account?.lastFour || '');
  const [color, setColor] = useState(account?.color || COLORS[0].value);
  const [error, setError] = useState('');
  function submit(event: FormEvent) {
    event.preventDefault();
    if (!name.trim()) { setError('Vui lòng nhập tên tài khoản.'); return; }
    const parsedBalance = Number(balance);
    if (!Number.isSafeInteger(parsedBalance)) { setError('Vui lòng nhập số dư là số tiền nguyên hợp lệ.'); return; }
    if (lastFour && !/^\d{4}$/.test(lastFour)) { setError('Vui lòng nhập đúng 4 chữ số cuối, hoặc để trống.'); return; }
    onSave({ id: account?.id || crypto.randomUUID(), name: name.trim(), type, initialBalance: parsedBalance, lastFour, color });
  }
  return <Modal title={account ? 'Chỉnh sửa tài khoản' : 'Thêm tài khoản'} description="Theo dõi tiền mặt, tài khoản ngân hàng và ví điện tử ở một nơi." onClose={onClose}>
    <form onSubmit={submit}><div className="form-grid">
      <label className="form-field full-width"><span>Tên tài khoản</span><input data-autofocus required maxLength={50} value={name} onChange={event => setName(event.target.value)} placeholder="Ví dụ: Vietcombank" /></label>
      <label className="form-field"><span>Loại tài khoản</span><select value={type} onChange={event => setType(event.target.value as Account['type'])}><option value="bank">Ngân hàng</option><option value="cash">Tiền mặt</option><option value="ewallet">Ví điện tử</option></select></label>
      <label className="form-field"><span>4 số cuối <small>(tùy chọn)</small></span><input type="text" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} value={lastFour} onChange={event => setLastFour(event.target.value.replace(/\D/g, ''))} placeholder="1234" /></label>
      <label className="form-field full-width"><span>Số dư ban đầu (VNĐ)</span><input type="number" inputMode="numeric" step="1" required value={balance} onChange={event => setBalance(event.target.value)} /><small>Số dư hiện tại được tính từ số dư ban đầu cộng các giao dịch.</small></label>
      <div className="form-field full-width"><span>Màu tài khoản</span><ColorPicker value={color} onChange={setColor} /></div>
    </div>{error && <p className="form-error" role="alert">{error}</p>}<div className="form-actions"><button className="btn btn-secondary" type="button" onClick={onClose}>Hủy</button><button className="btn btn-primary" type="submit"><Check size={17} />{account ? 'Lưu tài khoản' : 'Thêm tài khoản'}</button></div></form>
  </Modal>;
}

export function ContributionDialog({ goal, onSave, onClose }: CloseProps & { goal: Goal; onSave: (amount: number) => void }) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState('');
  const remaining = Math.max(0, goal.target - goal.saved);
  function submit(event: FormEvent) {
    event.preventDefault();
    const parsedAmount = positiveMoney(amount);
    if (!parsedAmount || parsedAmount > remaining) { setError(`Vui lòng nhập số tiền từ 1 ₫ đến ${formatMoney(remaining)}.`); return; }
    onSave(parsedAmount);
  }
  return <Modal title="Gần hơn một chút!" description={`${goal.emoji} ${goal.name} · Còn ${formatMoney(remaining)} để hoàn thành.`} onClose={onClose}>
    <form onSubmit={submit}><label className="form-field"><span>Số tiền bổ sung</span><div className="input-prefix"><input data-autofocus type="number" inputMode="numeric" min="1" max={remaining} step="1" required value={amount} onChange={event => setAmount(event.target.value)} placeholder="0" aria-label="Số tiền bổ sung" /><span>VNĐ</span></div></label><p className="form-help">Ghi nhận khoản bạn đã dành riêng cho mục tiêu này. Số dư tài khoản được cập nhật qua giao dịch thu chi.</p>{error && <p className="form-error" role="alert">{error}</p>}<div className="form-actions"><button className="btn btn-secondary" type="button" onClick={onClose}>Hủy</button><button className="btn btn-primary" type="submit" disabled={remaining === 0}><Plus size={17} />Bổ sung tiết kiệm</button></div></form>
  </Modal>;
}

export function ConfirmDialog({ title, description, onConfirm, onClose }: CloseProps & { title: string; description: string; onConfirm: () => void }) {
  return <Modal title={title} description={description} onClose={onClose}><div className="form-actions"><button data-autofocus className="btn btn-secondary" type="button" onClick={onClose}>Hủy</button><button className="btn btn-danger" type="button" onClick={onConfirm}>Xác nhận</button></div></Modal>;
}
