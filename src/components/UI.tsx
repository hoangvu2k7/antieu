import { ArrowDownLeft, ArrowUpRight, BriefcaseBusiness, CarFront, CircleDollarSign, Coffee, Ellipsis, Gift, GraduationCap, HeartPulse, House, Landmark, ShoppingBag, Sparkles, TrendingUp, Utensils, Wallet } from 'lucide-react';
import { CATEGORIES } from '../lib/finance';

const categoryIcons: Record<string, typeof Wallet> = { food: Utensils, shopping: ShoppingBag, transport: CarFront, bills: House, entertainment: Coffee, health: HeartPulse, education: GraduationCap, other: Ellipsis, salary: BriefcaseBusiness, freelance: Sparkles, investment: TrendingUp, gift: Gift };

export function CategoryIcon({ category, small = false }: { category: string; small?: boolean }) {
  const detail = CATEGORIES.find(item => item.id === category);
  const Icon = categoryIcons[category] || CircleDollarSign;
  return <span className={`category-icon ${small ? 'small' : ''}`} style={{ color: detail?.color || '#7b8292', background: `${detail?.color || '#7b8292'}14` }}><Icon size={small ? 17 : 20} strokeWidth={1.8} /></span>;
}

export function AccountIcon({ type }: { type: string }) { const Icon = type === 'bank' ? Landmark : Wallet; return <Icon size={20} strokeWidth={1.8} />; }

export function TransactionArrow({ income }: { income: boolean }) { return income ? <ArrowDownLeft size={15} /> : <ArrowUpRight size={15} />; }
