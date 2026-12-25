import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
async function api(url, method = 'GET', body) {
  const res = await fetch(`${API_BASE}/api${url}`, {
    method,
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  const data = isJson ? await res.json().catch(() => null) : null;
  if (!res.ok) throw new Error(data?.message || 'Cannot reach the server');
  if (!isJson || data === null) throw new Error('Backend API is not connected yet. Set VITE_API_URL in your hosting settings.');
  return data;
}
const inr = (p) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(p / 100);
const inrShort = (p) => inr(p).replace('.00', '');
const day = (d) => new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' });
const today = () => new Date().toLocaleDateString('en-CA');
const CATS = {
  expense: ['Food & Dining', 'Groceries', 'Shopping', 'Transportation', 'Education', 'Entertainment', 'Healthcare', 'Rent', 'Electricity', 'Internet', 'Mobile Recharge', 'Travel', 'Personal Care', 'Other'],
  income: ['Salary', 'Freelancing', 'Business', 'Scholarship', 'Pocket Money', 'Investment Returns', 'Gifts', 'Other'],
  transfer: ['Transfer'],
};
const METHODS = ['UPI', 'Cash', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Other'];
const TYPES = ['Savings Account', 'Current Account', 'Cash Wallet', 'Credit Card', 'Other'];
const HERO_DOTS = ['#00D9FF', '#38BDF8', '#22C55E'];
const PIE_PALETTE = [
  { from: '#00D9FF', to: '#0284C7', swatch: '#00D9FF', text: '#080D1A' },
  { from: '#3B82F6', to: '#1D4ED8', swatch: '#3B82F6', text: '#F8FAFC' },
  { from: '#22C55E', to: '#15803D', swatch: '#22C55E', text: '#080D1A' },
  { from: '#A855F7', to: '#7E22CE', swatch: '#A855F7', text: '#F8FAFC' },
  { from: '#F59E0B', to: '#B45309', swatch: '#F59E0B', text: '#080D1A' },
  { from: '#EF4444', to: '#B91C1C', swatch: '#EF4444', text: '#F8FAFC' },
];
const options = (list) => list.map((x) => <option key={x}>{x}</option>);
const values = (e) => Object.fromEntries(new FormData(e.target));

const polar = (cx, cy, r, deg) => {
  const rad = ((deg - 90) * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
};

const wedgePath = (cx, cy, innerR, outerR, startDeg, endDeg) => {
  const [x1, y1] = polar(cx, cy, outerR, startDeg);
  const [x2, y2] = polar(cx, cy, outerR, endDeg);
  const [x3, y3] = polar(cx, cy, innerR, endDeg);
  const [x4, y4] = polar(cx, cy, innerR, startDeg);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1} ${y1} A ${outerR} ${outerR} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${large} 0 ${x4} ${y4} Z`;
};

const fullRingPath = (cx, cy, innerR, outerR) =>
  `M ${cx - outerR} ${cy} a ${outerR} ${outerR} 0 1 0 ${outerR * 2} 0 a ${outerR} ${outerR} 0 1 0 -${outerR * 2} 0 ` +
  `M ${cx - innerR} ${cy} a ${innerR} ${innerR} 0 1 1 ${innerR * 2} 0 a ${innerR} ${innerR} 0 1 1 -${innerR * 2} 0`;

function SteppedPieChart({ id, items, centerTitle, centerValue, centerSub, emptyText, footer }) {
  const [active, setActive] = useState(null);
  const clean = items.filter((it) => it.value > 0);
  const total = clean.reduce((s, it) => s + it.value, 0);
  const maxVal = clean.reduce((m, it) => Math.max(m, it.value), 0) || 1;
  const cx = 160, cy = 160, innerR = 54, minOuterR = 98, maxOuterR = 136;

  let cursor = 0;
  const slices = clean.map((it, idx) => {
    const share = total ? it.value / total : 0;
    const sweep = share * 360;
    const startDeg = cursor;
    const endDeg = cursor + sweep;
    cursor = endDeg;
    const outerR = clean.length === 1 ? maxOuterR - 6 : minOuterR + (it.value / maxVal) * (maxOuterR - minOuterR);
    const midDeg = startDeg + sweep / 2;
    const labelR = innerR + (outerR - innerR) * 0.62;
    const [lx, ly] = polar(cx, cy, labelR, midDeg);
    const pal = it.palette || PIE_PALETTE[idx % PIE_PALETTE.length];
    return { ...it, idx, share, sweep, startDeg, endDeg, outerR, lx, ly, pal };
  });

  const hovered = active !== null ? slices[active] : null;

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-full max-w-[195px]">
        <svg viewBox="0 0 320 320" className="h-auto w-full drop-shadow-[0_12px_24px_rgba(0,217,255,0.14)]" role="img" aria-label={centerTitle}>
          <defs>
            {slices.map((s) => (
              <linearGradient key={s.idx} id={`${id}-g-${s.idx}`} x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={s.pal.from} />
                <stop offset="100%" stopColor={s.pal.to} />
              </linearGradient>
            ))}
            <filter id={`${id}-hubShadow`} x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="4" stdDeviation="8" floodColor="#000000" floodOpacity="0.65" />
            </filter>
          </defs>

          {!total && (
            <path d={fullRingPath(cx, cy, innerR, 114)} fill="#1E293B" fillRule="evenodd" />
          )}

          {slices.map((s) => {
            const isFull = s.sweep >= 359.9;
            const isActive = active === s.idx;
            const dim = active !== null && !isActive;
            const outer = isActive ? Math.min(s.outerR + 8, 148) : s.outerR;
            const d = isFull ? fullRingPath(cx, cy, innerR, outer) : wedgePath(cx, cy, innerR, outer, s.startDeg, s.endDeg);
            return (
              <g
                key={s.idx}
                onMouseEnter={() => setActive(s.idx)}
                onMouseLeave={() => setActive(null)}
                className="cursor-pointer transition-opacity duration-200"
                style={{ opacity: dim ? 0.38 : 1 }}
              >
                <path d={d} fill={`url(#${id}-g-${s.idx})`} fillRule={isFull ? 'evenodd' : 'nonzero'} stroke="#080D1A" strokeWidth="1.5" />
                {s.share >= 0.08 && (
                  <text
                    x={s.lx}
                    y={s.ly}
                    textAnchor="middle"
                    dominantBaseline="central"
                    fill={s.pal.text}
                    fontSize={s.share >= 0.2 ? '15' : '12.5'}
                    fontWeight="700"
                    className="pointer-events-none select-none"
                  >
                    {Math.round(s.share * 100)}%
                  </text>
                )}
              </g>
            );
          })}

          <circle cx={cx} cy={cy} r={innerR + 9} fill="var(--hub-collar)" className="pointer-events-none" />
          <circle cx={cx} cy={cy} r={innerR} fill="var(--hub-fill)" filter={`url(#${id}-hubShadow)`} stroke="#293548" strokeWidth="1.5" className="pointer-events-none" />
          <circle cx={cx} cy={cy} r={innerR - 6} fill="none" stroke="var(--hub-ring)" strokeWidth="1" className="pointer-events-none" />

          <text x={cx} y={cy - 14} textAnchor="middle" fill="var(--accent)" fontSize="9.5" fontWeight="700" letterSpacing="1" className="pointer-events-none uppercase">
            {hovered ? hovered.label.slice(0, 14) : centerTitle}
          </text>
          <text x={cx} y={cy + 6} textAnchor="middle" fill="var(--text-primary)" fontSize="14.5" fontWeight="700" className="pointer-events-none">
            {hovered ? inrShort(hovered.value) : centerValue}
          </text>
          <text x={cx} y={cy + 23} textAnchor="middle" fill="var(--text-secondary)" fontSize="9.5" fontWeight="600" className="pointer-events-none">
            {hovered ? `${Math.round(hovered.share * 100)}% of total` : centerSub}
          </text>
        </svg>
      </div>

      {!total ? (
        <p className="mt-2 text-center text-xs text-[#94A3B8]">{emptyText}</p>
      ) : (
        <div className="mt-2.5 w-full space-y-1.5">
          {slices.map((s) => (
            <div
              key={s.idx}
              onMouseEnter={() => setActive(s.idx)}
              onMouseLeave={() => setActive(null)}
              className={`saas-subrow flex cursor-pointer items-center justify-between gap-1.5 !rounded-xl px-2.5 py-1.5 text-[11px] ${
                active === s.idx ? '!border-[#00D9FF]' : ''
              }`}
            >
              <span className="flex min-w-0 items-center gap-1.5 font-medium text-[#F8FAFC]">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.pal.swatch }} />
                <span className="truncate">{s.label}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1.5">
                <span className="font-semibold text-[#F8FAFC]">{inrShort(s.value)}</span>
                <span className="rounded-md px-1.5 py-0.5 text-[9px] font-bold" style={{ background: `${s.pal.swatch}22`, color: s.pal.swatch }}>
                  {Math.round(s.share * 100)}%
                </span>
              </span>
            </div>
          ))}
        </div>
      )}
      {footer}
    </div>
  );
}

function BrandMark({ className = 'w-8 h-8' }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="10" fill="#111827" stroke="#00D9FF" strokeOpacity="0.45" strokeWidth="1.5" />
      <circle cx="20" cy="20" r="9.5" stroke="#00D9FF" strokeWidth="2.2" />
      <path d="M17.5 16.5h5m-5 3h5m-4 0 3.2 4.5" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ThemeToggle({ isLight, onToggle }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isLight ? 'Switch to night mode' : 'Switch to light mode'}
      title={isLight ? 'Switch to night mode' : 'Switch to light mode'}
      className="btn-secondary !py-1.5 !px-3 !text-xs"
    >
      {isLight ? (
        <>
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#0284C7]" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
          </svg>
          <span>Night</span>
        </>
      ) : (
        <>
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#00D9FF]" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
          </svg>
          <span>Light</span>
        </>
      )}
    </button>
  );
}

function Auth({ onUser, isLight, onToggleTheme }) {
  const [mode, setMode] = useState(null); // null | 'login' | 'register'
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    try { onUser(await api(`/auth/${mode === 'register' ? 'register' : 'login'}`, 'POST', values(e))); }
    catch (x) { setError(x.message); }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <header className="saas-navbar sticky top-0 z-30">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandMark className="h-8 w-8" />
            <span className="text-lg font-bold tracking-tight text-[#F8FAFC]">
              Paisa<span className="text-[#00D9FF]">Track</span>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle isLight={isLight} onToggle={onToggleTheme} />
            <button type="button" onClick={() => { setMode('login'); setError(''); }} className="btn-secondary !py-1.5 !text-xs">
              Log in
            </button>
            <button type="button" onClick={() => { setMode('register'); setError(''); }} className="btn-primary hidden !py-1.5 !text-xs sm:inline-flex">
              Get Started
            </button>
          </div>
        </div>
      </header>

      <main className="fade-in mx-auto flex flex-1 w-full max-w-md flex-col justify-center px-4 py-12">
        <div className="saas-card !p-7 sm:!p-8">
          <div className="mb-6 text-center">
            <BrandMark className="mx-auto mb-3.5 h-12 w-12" />
            <h1 className="text-2xl font-bold tracking-tight text-[#F8FAFC] sm:text-3xl">
              Master your <span className="text-[#00D9FF]">finances</span>
            </h1>
            <p className="mt-2 text-sm text-[#94A3B8]">
              Track monthly income, expenses, and accounts in one futuristic workspace.
            </p>
          </div>

          {!mode ? (
            <div className="space-y-3">
              <button type="button" onClick={() => { setMode('login'); setError(''); }} className="btn-primary w-full !py-3">
                Log in to Dashboard
              </button>
              <button type="button" onClick={() => { setMode('register'); setError(''); }} className="btn-secondary w-full !py-3">
                Create New Account
              </button>
              {error && <p role="alert" className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">{error}</p>}
            </div>
          ) : (
            <form onSubmit={submit} className="space-y-3.5">
              {mode === 'register' && (
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#94A3B8]">Full name</label>
                  <input name="name" placeholder="Full name" required />
                </div>
              )}
              <div>
                <label className="mb-1 block text-xs font-medium text-[#94A3B8]">Email address</label>
                <input name="email" type="email" placeholder="you@example.com" required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#94A3B8]">Password</label>
                <input name="password" type="password" placeholder="8+ characters" minLength="8" required />
              </div>
              {error && <p role="alert" className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs text-[#EF4444]">{error}</p>}
              <button className="btn-primary w-full !py-3">{mode === 'register' ? 'Create Account' : 'Sign In'}</button>
              <div className="flex items-center justify-between pt-1 text-xs">
                <button type="button" onClick={() => { setMode(null); setError(''); }} className="font-medium text-[#94A3B8] hover:text-[#F8FAFC]">← Back</button>
                <button type="button" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }} className="font-semibold text-[#00D9FF] hover:text-[#38E8FF]">
                  {mode === 'login' ? 'Create account' : 'Already have an account?'}
                </button>
              </div>
            </form>
          )}
        </div>
      </main>

      <footer className="border-t border-[#293548] py-4 text-center text-xs text-[#64748B]">
        © {new Date().getFullYear()} PaisaTrack · Midnight Blue Edition
      </footer>
    </div>
  );
}

function TxnForm({ accounts, editing, onDone, onError }) {
  const [type, setType] = useState(editing?.type || 'expense');
  const submit = async (e) => {
    e.preventDefault();
    const form = e.target, body = values(e);
    if (type === 'transfer') body.category = 'Transfer';
    try {
      await api('/transactions' + (editing ? '/' + editing._id : ''), editing ? 'PUT' : 'POST', body);
      form.reset();
      onDone();
    } catch (x) { onError(x.message); }
  };
  const acc = accounts.map((a) => <option key={a._id} value={a._id}>{a.name}</option>);
  return (
    <form onSubmit={submit} className="saas-card grid gap-3 sm:grid-cols-2">
      <div className="flex items-center justify-between sm:col-span-2">
        <h2 className="text-base font-bold text-[#F8FAFC]">{editing ? 'Edit transaction' : 'Add transaction'}</h2>
        <span className="rounded-lg border border-[#00D9FF]/30 bg-[#00D9FF]/10 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-[#00D9FF] uppercase">{type}</span>
      </div>
      <select name="type" value={type} onChange={(e) => setType(e.target.value)}>
        <option value="expense">Expense</option><option value="income">Income</option><option value="transfer">Transfer</option>
      </select>
      <input name="amount" inputMode="decimal" placeholder="Amount (₹)" defaultValue={editing && editing.amount / 100} required />
      <input name="title" placeholder="Title" defaultValue={editing?.title} required />
      <input name="date" type="date" defaultValue={editing?.date.slice(0, 10) || today()} required />
      {type !== 'transfer' && <select key={type} name="category" defaultValue={editing?.category}>{options(CATS[type])}</select>}
      <select name="paymentMethod" defaultValue={editing?.paymentMethod}>{options(METHODS)}</select>
      <select name="accountId" aria-label="Account" defaultValue={editing?.accountId}>{acc}</select>
      {type === 'transfer' && <select name="toAccountId" aria-label="To account" defaultValue={editing?.toAccountId || ''} required><option value="">To account</option>{acc}</select>}
      <button className="btn-primary">{editing ? 'Save changes' : 'Add transaction'}</button>
      {editing && <button type="button" className="btn-secondary" onClick={onDone}>Cancel</button>}
    </form>
  );
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', desc: 'Net worth & summary' },
  { id: 'monthly-income', label: 'Income', desc: 'Add income & bank account' },
  { id: 'analytics', label: 'Charts', desc: 'Spending & income circles' },
  { id: 'add-txn', label: 'Add Entry', desc: 'Log income or expense' },
  { id: 'transactions', label: 'History', desc: 'Search, edit & delete' },
  { id: 'accounts', label: 'Accounts', desc: 'Wallets & bank balances' },
];

function MonthlyIncomeBar({ accounts, month, onDone, onError }) {
  const [showBank, setShowBank] = useState(false);
  const [notice, setNotice] = useState('');
  const flash = (msg) => { setNotice(msg); setTimeout(() => setNotice(''), 2800); };
  const submitIncome = async (e) => {
    e.preventDefault();
    const form = e.target;
    const raw = values(e);
    try {
      await api('/transactions', 'POST', {
        type: 'income',
        amount: raw.amount,
        category: raw.category,
        title: raw.title?.trim() || `Monthly ${raw.category}`,
        paymentMethod: raw.paymentMethod,
        accountId: raw.accountId,
        date: raw.date,
      });
      form.reset();
      flash('Income added!');
      onDone();
    } catch (x) { onError(x.message); }
  };
  const submitBank = async (e) => {
    e.preventDefault();
    const form = e.target;
    try {
      await api('/accounts', 'POST', values(e));
      form.reset();
      setShowBank(false);
      flash('Bank account added!');
      onDone();
    } catch (x) { onError(x.message); }
  };
  const defaultDate = today().startsWith(month) ? today() : `${month}-01`;
  return (
    <section id="monthly-income" className="saas-card scroll-mt-20 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-[#F8FAFC]">
            Monthly <span className="text-[#00D9FF]">Income</span>
          </h2>
          <p className="text-xs text-[#94A3B8]">Log salary, freelance, or link a bank account</p>
        </div>
        <div className="flex items-center gap-2">
          {notice && <span className="rounded-lg border border-[#22C55E]/35 bg-[#22C55E]/15 px-2.5 py-1 text-xs font-semibold text-[#22C55E]">{notice}</span>}
          <button type="button" onClick={() => setShowBank((v) => !v)} className="btn-secondary !py-1.5 !text-xs">
            {showBank ? '× Close' : '+ Add Bank Account'}
          </button>
        </div>
      </div>

      <form onSubmit={submitIncome} className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
        <input name="amount" inputMode="decimal" placeholder="Income (₹)" required />
        <select name="category" aria-label="Income source" defaultValue="Salary">{options(CATS.income)}</select>
        <input name="title" placeholder="Title (optional)" />
        <select name="accountId" aria-label="Deposit account" key={'inc-acc-' + accounts.length}>
          {accounts.map((a) => <option key={a._id} value={a._id}>{a.name}</option>)}
        </select>
        <select name="paymentMethod" aria-label="Payment method" defaultValue="Bank Transfer">{options(METHODS)}</select>
        <input name="date" type="date" aria-label="Date" key={'inc-date-' + defaultDate} defaultValue={defaultDate} required />
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 sm:col-span-2 lg:col-span-6">
          <p className="text-xs text-[#94A3B8]">
            Need a new bank? Click <button type="button" onClick={() => setShowBank(true)} className="font-semibold text-[#00D9FF] hover:text-[#38E8FF]">+ Add Bank Account</button>
          </p>
          <button className="btn-primary !py-2">+ Add Monthly Income</button>
        </div>
      </form>

      {showBank && (
        <form onSubmit={submitBank} className="fade-in saas-card-elevated grid gap-2.5 sm:grid-cols-4">
          <p className="text-[11px] font-bold tracking-wider text-[#00D9FF] uppercase sm:col-span-4">Add Bank Account</p>
          <input name="name" placeholder="Bank name (e.g. SBI, HDFC)" required />
          <select name="type" defaultValue="Savings Account">{options(TYPES)}</select>
          <input name="openingBalance" inputMode="decimal" placeholder="Opening balance (₹)" required />
          <button className="btn-primary w-full">Save Account</button>
        </form>
      )}
    </section>
  );
}

function safeCalc(expr) {
  const cleaned = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/\s+/g, '');
  if (!cleaned || !/^[0-9+\-*/.%()]+$/.test(cleaned)) return null;
  // Convert percentage literals like 50% -> (50/100)
  const normalized = cleaned.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  const tokens = normalized.match(/\d+(?:\.\d+)?|[+\-*/()]/g);
  if (!tokens) return null;
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];
  const parseExpr = () => {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };
  const parseTerm = () => {
    let left = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const right = parseFactor();
      left = op === '*' ? left * right : left / right;
    }
    return left;
  };
  const parseFactor = () => {
    if (peek() === '+') { consume(); return parseFactor(); }
    if (peek() === '-') { consume(); return -parseFactor(); }
    if (peek() === '(') {
      consume();
      const val = parseExpr();
      if (consume() !== ')') throw new Error('Paren');
      return val;
    }
    const num = Number(consume());
    if (Number.isNaN(num)) throw new Error('Num');
    return num;
  };
  try {
    const val = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(val)) return null;
    return Math.round(val * 1e6) / 1e6;
  } catch {
    return null;
  }
}

function CalculatorModal({ onClose }) {
  const [expr, setExpr] = useState('');
  const [copied, setCopied] = useState(false);
  const result = expr ? safeCalc(expr) : null;
  const displayResult = result !== null ? String(result) : '0';

  const press = useCallback((key) => {
    setCopied(false);
    if (key === 'AC') return setExpr('');
    if (key === '⌫') return setExpr((e) => e.slice(0, -1));
    if (key === '=') {
      setExpr((e) => {
        const r = safeCalc(e);
        return r !== null ? String(r) : e;
      });
      return;
    }
    setExpr((e) => {
      const ops = ['+', '−', '×', '÷'];
      if (ops.includes(key) && (!e || ops.includes(e.slice(-1)))) {
        return e ? e.slice(0, -1) + key : key === '−' ? key : '';
      }
      if (key === '.') {
        const lastNum = e.split(/[+−×÷]/).pop() || '';
        if (lastNum.includes('.')) return e;
      }
      return e + key;
    });
  }, []);

  useEffect(() => {
    const onKey = (ev) => {
      if (ev.key === 'Escape') { onClose(); return; }
      const map = { '*': '×', '/': '÷', '-': '−', '+': '+', '%': '%', '.': '.', Enter: '=', '=': '=', Backspace: '⌫' };
      if (/^[0-9]$/.test(ev.key)) press(ev.key);
      else if (map[ev.key]) {
        if (ev.key === 'Enter') ev.preventDefault();
        press(map[ev.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, press]);

  const copyResult = async () => {
    if (result === null) return;
    try {
      await navigator.clipboard.writeText(String(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch { /* ignore clipboard denied */ }
  };

  const keys = [
    ['AC', '⌫', '%', '÷'],
    ['7', '8', '9', '×'],
    ['4', '5', '6', '−'],
    ['1', '2', '3', '+'],
    ['00', '0', '.', '='],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="fixed inset-0 bg-[#080D1A]/70 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
      <div role="dialog" aria-label="Calculator" className="fade-in saas-card-elevated relative z-10 w-full max-w-[320px] !p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#00D9FF]/15 text-xs font-bold text-[#00D9FF]">±</span>
            <h2 className="text-sm font-bold text-[#F8FAFC]">Calculator</h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" onClick={copyResult} className="btn-secondary !px-2.5 !py-1 !text-[11px]">
              {copied ? 'Copied!' : 'Copy'}
            </button>
            <button type="button" onClick={onClose} aria-label="Close calculator" className="btn-secondary !h-7 !w-7 !p-0 text-sm">×</button>
          </div>
        </div>

        <div className="mb-3 rounded-xl border border-[#293548] bg-[#080D1A] px-3.5 py-3 text-right">
          <p className="min-h-[18px] truncate text-xs text-[#94A3B8]">{expr || '0'}</p>
          <p className="mt-1 truncate text-2xl font-bold tracking-tight text-[#00D9FF]">{displayResult}</p>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {keys.flat().map((k) => {
            const isEq = k === '=';
            const isOp = ['÷', '×', '−', '+', '%'].includes(k);
            const isClear = k === 'AC' || k === '⌫';
            return (
              <button
                key={k}
                type="button"
                onClick={() => press(k)}
                className={
                  isEq
                    ? 'btn-primary !py-3 text-base'
                    : isOp
                      ? 'btn-secondary !border-[#00D9FF]/30 !py-3 text-base !font-semibold !text-[#00D9FF] hover:!bg-[#00D9FF]/15'
                      : isClear
                        ? 'btn-secondary !py-3 text-sm !font-semibold !text-[#EF4444]'
                        : 'calc-num-btn'
                }
              >
                {k}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Dashboard({ user, onLogout, isLight, onToggleTheme }) {
  const [month, setMonth] = useState(today().slice(0, 7));
  const [accounts, setAccounts] = useState([]), [list, setList] = useState([]);
  const [editing, setEditing] = useState(null), [error, setError] = useState(''), [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [activeNav, setActiveNav] = useState('overview');
  const goTo = (id) => {
    setActiveNav(id);
    setMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const load = useCallback(async () => {
    try {
      const [a, t] = await Promise.all([api('/accounts'), api('/transactions?month=' + month)]);
      setAccounts(Array.isArray(a) ? a : []);
      setList(Array.isArray(t) ? t : []);
      setError('');
    } catch (x) { setError(x.message); }
  }, [month]);
  useEffect(() => { load(); }, [load]);

  const sum = (items, key = 'amount') => items.reduce((n, x) => n + x[key], 0);
  const spent = list.filter((t) => t.type === 'expense');
  const income = sum(list.filter((t) => t.type === 'income')), expense = sum(spent);
  const totalBalance = sum(accounts, 'balance');
  const savings = income - expense;
  const savingsPct = income ? Math.round((savings / income) * 100) : 0;
  const savingsRate = income ? `${savingsPct}%` : '—';
  const spendRatio = income ? Math.min(Math.round((expense / income) * 100), 100) : expense > 0 ? 100 : 0;
  const healthLabel = !income ? 'New' : savingsPct >= 40 ? 'Excellent' : savingsPct >= 15 ? 'Good' : 'Watch';
  const healthStyle = healthLabel === 'Excellent'
    ? 'border-[#22C55E]/35 bg-[#22C55E]/15 text-[#22C55E]'
    : healthLabel === 'Watch'
      ? 'border-[#EF4444]/35 bg-[#EF4444]/15 text-[#EF4444]'
      : 'border-[#00D9FF]/35 bg-[#00D9FF]/12 text-[#00D9FF]';

  const byCat = Object.entries(spent.reduce((m, t) => ({ ...m, [t.category]: (m[t.category] || 0) + t.amount }), {})).sort((a, b) => b[1] - a[1]);
  const top3 = byCat.slice(0, 3);
  const remove = async (t) => {
    if (!confirm(`Delete "${t.title}"?`)) return;
    try { await api('/transactions/' + t._id, 'DELETE'); setEditing(null); load(); } catch (x) { setError(x.message); }
  };
  const addAccount = async (e) => {
    e.preventDefault();
    const form = e.target;
    try { await api('/accounts', 'POST', values(e)); form.reset(); load(); } catch (x) { setError(x.message); }
  };
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const shortMonth = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'short' });
  const spendingSlices = byCat.map(([label, value], idx) => ({ label, value, palette: PIE_PALETTE[idx % PIE_PALETTE.length] }));
  const balanceSlices = [
    ...(expense > 0 ? [{ label: 'Total Spending', value: expense, palette: { from: '#EF4444', to: '#B91C1C', swatch: '#EF4444', text: '#F8FAFC' } }] : []),
    ...(income > expense
      ? [{ label: 'Savings Left', value: income - expense, palette: { from: '#22C55E', to: '#15803D', swatch: '#22C55E', text: '#080D1A' } }]
      : income > 0
        ? [{ label: 'Total Income', value: income, palette: { from: '#00D9FF', to: '#0284C7', swatch: '#00D9FF', text: '#080D1A' } }]
        : []),
  ];
  const spentPct = income ? `${Math.round((expense / income) * 100)}% spent` : expense > 0 ? 'No income' : '0% spent';

  return (
    <div className="flex min-h-screen flex-col pb-20 md:pb-0">
      {/* Dark Transparent Sticky Navbar */}
      <header className="saas-navbar sticky top-0 z-40">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle navigation menu"
              aria-expanded={menuOpen}
              className="btn-secondary !h-9 !w-9 !p-0"
            >
              {menuOpen ? (
                <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#00D9FF]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
              ) : (
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
              )}
            </button>
            <button type="button" onClick={() => goTo('overview')} className="flex items-center gap-2">
              <BrandMark className="h-8 w-8" />
              <span className="text-base font-bold tracking-tight text-[#F8FAFC] sm:text-lg">
                Paisa<span className="text-[#00D9FF]">Track</span>
              </span>
            </button>
          </div>

          <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
            {NAV_ITEMS.filter((n) => n.id !== 'add-txn').map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => goTo(item.id)}
                className={`saas-nav-link ${activeNav === item.id ? 'saas-nav-link-active' : ''}`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCalcOpen(true)}
              aria-label="Open calculator"
              title="Open calculator"
              className="btn-secondary !px-2.5 !py-1.5 !text-xs"
            >
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-[#00D9FF]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="4" y="2" width="16" height="20" rx="2" />
                <path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h4" />
              </svg>
              <span className="hidden sm:inline">Calc</span>
            </button>
            <ThemeToggle isLight={isLight} onToggle={onToggleTheme} />
            <button type="button" onClick={() => goTo('monthly-income')} className="btn-primary hidden !py-1.5 !text-xs sm:inline-flex">
              + Add Income
            </button>
            <button
              type="button"
              onClick={async () => { await api('/auth/logout', 'POST'); onLogout(); }}
              className="btn-secondary hidden !py-1.5 !text-xs sm:inline-flex"
            >
              Sign out
            </button>
          </div>
        </div>

        {/* Hamburger Navigation Drawer */}
        {menuOpen && (
          <>
            <div className="fixed inset-0 top-[61px] z-30 bg-[#080D1A]/70 backdrop-blur-sm" onClick={() => setMenuOpen(false)} aria-hidden="true" />
            <nav aria-label="Hamburger menu" className="fade-in absolute top-full left-4 z-40 mt-2 w-[calc(100%-2rem)] max-w-xs saas-card-elevated !p-4">
              <div className="mb-3 flex items-center justify-between border-b border-[#293548] pb-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-[#F8FAFC]">{user.name}</p>
                  <p className="truncate text-xs text-[#94A3B8]">{user.email}</p>
                </div>
                <span className="rounded-md bg-[#00D9FF]/15 px-2 py-0.5 text-[10px] font-bold text-[#00D9FF] uppercase">Pro</span>
              </div>
              <div className="space-y-1">
                {NAV_ITEMS.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => goTo(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left transition ${
                      activeNav === item.id ? 'bg-[#00D9FF]/12 text-[#00D9FF]' : 'text-[#F8FAFC] hover:bg-[#111827]'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold">{item.label}</p>
                      <p className="text-[11px] text-[#94A3B8]">{item.desc}</p>
                    </div>
                    <span className="text-xs font-bold text-[#00D9FF]">→</span>
                  </button>
                ))}
              </div>
              <div className="mt-3 flex items-center gap-2">
                <ThemeToggle isLight={isLight} onToggle={onToggleTheme} />
                <button
                  className="btn-secondary flex-1 !py-1.5 !text-xs"
                  onClick={async () => { await api('/auth/logout', 'POST'); onLogout(); }}
                >
                  Sign out
                </button>
              </div>
            </nav>
          </>
        )}
      </header>

      <main className="fade-in mx-auto w-full max-w-6xl flex-1 space-y-5 px-4 py-6 sm:px-6">
        {/* Hero Overview Card */}
        <section id="overview" className="saas-hero-card scroll-mt-20 p-5 sm:p-7">
          <div className="grid items-center gap-6 md:grid-cols-[1.35fr_1fr]">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs font-semibold tracking-wider text-[#00D9FF] uppercase">
                  Net Worth · {monthLabel}
                </p>
                <div className="w-40">
                  <input type="month" aria-label="Month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="!py-1.5 !text-xs" />
                </div>
              </div>
              <p className="mt-2 text-4xl font-extrabold tracking-tight text-[#F8FAFC] sm:text-5xl">
                {inr(totalBalance)}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2.5 text-xs">
                <span className="rounded-lg border border-[#22C55E]/35 bg-[#22C55E]/15 px-3 py-1 font-semibold text-[#22C55E]">
                  ↗ Income {inrShort(income)}
                </span>
                <span className="rounded-lg border border-[#EF4444]/35 bg-[#EF4444]/15 px-3 py-1 font-semibold text-[#EF4444]">
                  ↘ Spent {inrShort(expense)}
                </span>
                <span className="rounded-lg border border-[#00D9FF]/35 bg-[#00D9FF]/12 px-3 py-1 font-semibold text-[#00D9FF]">
                  {spendRatio}% utilized
                </span>
              </div>
              <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[#1E293B]">
                <div className="cyan-bar h-full rounded-full transition-all duration-500" style={{ width: `${spendRatio}%` }} />
              </div>
            </div>

            <div className="saas-card-elevated !p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">Top Categories</span>
                <button type="button" onClick={() => goTo('analytics')} className="text-xs font-semibold text-[#00D9FF] hover:text-[#38E8FF]">View charts →</button>
              </div>
              {!top3.length ? (
                <p className="text-xs text-[#94A3B8]">No expenses recorded this month.</p>
              ) : (
                <div className="space-y-2.5">
                  {top3.map(([cat, amt], idx) => (
                    <div key={cat} className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2 font-medium text-[#F8FAFC]">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ background: HERO_DOTS[idx % HERO_DOTS.length] }} />
                        <span>{cat}</span>
                      </span>
                      <span className="font-semibold text-[#94A3B8]">{inrShort(amt)}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Cash Flow & Savings Rate Cards */}
        <div className="grid grid-cols-2 gap-3 sm:gap-5">
          <section className="saas-card">
            <p className="text-xs font-medium text-[#94A3B8]">Cash Flow · Left in {shortMonth}</p>
            <p className="mt-1.5 text-2xl font-bold text-[#F8FAFC] sm:text-3xl">{inrShort(savings)}</p>
            <p className="mt-2 text-xs font-semibold text-[#22C55E]">Total Income {inrShort(income)}</p>
          </section>

          <section className="saas-card">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#94A3B8]">Savings Rate</p>
              <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${healthStyle}`}>{healthLabel}</span>
            </div>
            <p className="mt-1.5 text-2xl font-bold text-[#00D9FF] sm:text-3xl">{savingsRate}</p>
            <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-[#1E293B]">
              <div className="cyan-bar h-full rounded-full transition-all duration-500" style={{ width: `${Math.max(0, Math.min(savingsPct, 100))}%` }} />
            </div>
          </section>
        </div>

        {error && <p role="alert" className="rounded-xl border border-[#EF4444]/40 bg-[#EF4444]/12 px-4 py-3 text-sm font-medium text-[#EF4444]">{error}</p>}

        {/* Quick Monthly Income + Add Bank Account */}
        <MonthlyIncomeBar accounts={accounts} month={month} onDone={load} onError={setError} />

        {/* Horizontally Side-by-Side Stepped Pie Charts */}
        <div id="analytics" className="grid scroll-mt-20 grid-cols-2 items-stretch gap-3 sm:gap-5">
          <section className="saas-card !p-3 sm:!p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC] sm:text-base">
                  Spending <span className="text-[#00D9FF]">Breakdown</span>
                </h2>
                <p className="text-[10px] text-[#94A3B8] sm:text-xs">By category</p>
              </div>
              <span className="rounded-md bg-[#1E293B] px-2 py-0.5 text-[10px] font-bold text-[#00D9FF]">{spent.length}</span>
            </div>
            <SteppedPieChart
              id="spend-pie"
              items={spendingSlices}
              centerTitle="SPENDING"
              centerValue={inrShort(expense)}
              centerSub={`${byCat.length} cats`}
              emptyText="No expenses yet."
            />
          </section>

          <section className="saas-card !p-3 sm:!p-5">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-1">
              <div>
                <h2 className="text-sm font-bold text-[#F8FAFC] sm:text-base">
                  Income vs <span className="text-[#00D9FF]">Spending</span>
                </h2>
                <p className="text-[10px] text-[#94A3B8] sm:text-xs">Overview</p>
              </div>
              <span className="rounded-md bg-[#22C55E]/15 px-2 py-0.5 text-[10px] font-bold text-[#22C55E]">{spentPct}</span>
            </div>
            <SteppedPieChart
              id="income-pie"
              items={balanceSlices}
              centerTitle={income > 0 ? 'INCOME' : 'SPENDING'}
              centerValue={inrShort(income > 0 ? income : expense)}
              centerSub={income > 0 ? `${savingsRate} saved` : 'Add income'}
              emptyText="No entries yet."
              footer={(income > 0 || expense > 0) && (
                <div className="saas-subrow mt-2.5 flex w-full items-center justify-between !rounded-xl px-2.5 py-1.5 text-[11px]">
                  <span className="font-medium text-[#94A3B8]">Total Income</span>
                  <span className="font-bold text-[#22C55E]">{inrShort(income)}</span>
                </div>
              )}
            />
          </section>
        </div>

        {/* Add Transaction & Compact Category Bars */}
        <div className="grid items-start gap-5 md:grid-cols-2">
          <div id="add-txn" className="scroll-mt-20">
            <TxnForm key={editing?._id || 'new' + accounts.length} accounts={accounts} editing={editing} onError={setError} onDone={() => { setEditing(null); load(); }} />
          </div>

          <section className="saas-card">
            <h2 className="mb-3 text-base font-bold text-[#F8FAFC]">Category Bars</h2>
            {!byCat.length && <p className="py-4 text-center text-xs text-[#94A3B8]">No expenses recorded for {monthLabel}.</p>}
            <div className="space-y-2.5">
              {byCat.map(([c, n]) => (
                <div key={c}>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-medium text-[#F8FAFC]">{c}</span>
                    <span className="font-semibold text-[#94A3B8]">{inrShort(n)}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1E293B]">
                    <div className="cyan-bar h-full rounded-full transition-all duration-500" style={{ width: `${(n / expense) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Transactions & Accounts */}
        <div className="grid items-start gap-5 md:grid-cols-2">
          <section id="transactions" className="saas-card scroll-mt-20">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#F8FAFC]">Transactions</h2>
              <span className="rounded-md bg-[#1E293B] px-2.5 py-0.5 text-[11px] font-bold text-[#94A3B8]">{list.length} items</span>
            </div>
            <input placeholder="Search title or category" value={query} onChange={(e) => setQuery(e.target.value)} className="mb-3" />
            {!list.length && <p className="py-4 text-center text-xs text-[#94A3B8]">Nothing this month yet. Add your first transaction.</p>}
            <div className="divide-y divide-[#293548]">
              {list.filter((t) => `${t.title} ${t.category}`.toLowerCase().includes(query.toLowerCase())).map((t) => (
                <div key={t._id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#F8FAFC]">{t.title}</p>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#94A3B8]">
                      <span>{t.category} · {day(t.date)}</span>
                      <button className="font-semibold text-[#00D9FF] hover:text-[#38E8FF]" onClick={() => setEditing(t)}>Edit</button>
                      <button className="font-semibold text-[#EF4444] hover:underline" onClick={() => remove(t)}>Delete</button>
                    </div>
                  </div>
                  <span className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-bold ${
                    t.type === 'income'
                      ? 'bg-[#22C55E]/15 text-[#22C55E]'
                      : t.type === 'expense'
                        ? 'bg-[#EF4444]/15 text-[#EF4444]'
                        : 'bg-[#00D9FF]/15 text-[#00D9FF]'
                  }`}>
                    {t.type === 'income' ? '+' : t.type === 'expense' ? '−' : ''}{inrShort(t.amount)}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section id="accounts" className="saas-card scroll-mt-20 space-y-3">
            <h2 className="text-base font-bold text-[#F8FAFC]">Accounts</h2>
            <div className="space-y-2">
              {accounts.map((a) => (
                <div key={a._id} className="saas-subrow flex items-center justify-between px-3.5 py-2.5">
                  <div>
                    <p className="text-sm font-semibold text-[#F8FAFC]">{a.name}</p>
                    <p className="text-[11px] text-[#94A3B8]">{a.type}</p>
                  </div>
                  <span className="text-sm font-bold text-[#00D9FF]">{inrShort(a.balance)}</span>
                </div>
              ))}
            </div>
            <form onSubmit={addAccount} className="space-y-2.5 border-t border-[#293548] pt-3">
              <p className="text-[11px] font-bold tracking-wider text-[#94A3B8] uppercase">New account</p>
              <input name="name" placeholder="Account name" required />
              <select name="type">{options(TYPES)}</select>
              <input name="openingBalance" inputMode="decimal" placeholder="Opening balance (₹)" required />
              <button className="btn-primary w-full">Add account</button>
            </form>
          </section>
        </div>
      </main>

      <footer className="mt-4 hidden border-t border-[#293548] py-4 text-center text-xs text-[#64748B] md:block">
        © {new Date().getFullYear()} PaisaTrack · Crafted in Midnight Blue &amp; Electric Cyan
      </footer>

      {/* Floating Quick Calculator Button */}
      <button
        type="button"
        onClick={() => setCalcOpen(true)}
        aria-label="Open calculator"
        title="Calculator"
        className="btn-primary fixed right-5 bottom-20 z-30 !h-12 !w-12 !rounded-full !p-0 shadow-lg md:bottom-6"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="2" width="16" height="20" rx="2" />
          <path d="M8 6h8M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h4" />
        </svg>
      </button>

      {calcOpen && <CalculatorModal onClose={() => setCalcOpen(false)} />}

      {/* Mobile Bottom Navigation */}
      <nav aria-label="Bottom navigation" className="saas-bottom-nav fixed right-0 bottom-0 left-0 z-30 md:hidden">
        <div className="mx-auto flex items-center justify-around px-2 py-2">
          {[
            { id: 'overview', label: 'Home', icon: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
            { id: 'monthly-income', label: 'Income', icon: 'M12 5v14M5 12h14' },
            { id: 'analytics', label: 'Charts', icon: 'M12 20V10M18 20V4M6 20v-6' },
            { id: 'transactions', label: 'History', icon: 'M3 7h18v10H3zM12 12h.01' },
            { id: 'accounts', label: 'Accounts', icon: 'M3 10h18M5 10V7l7-4 7 4v3M5 10v8M12 10v8M19 10v8M3 18h18' },
          ].map((tab) => {
            const active = activeNav === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => goTo(tab.id)}
                className={`flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-[10px] font-semibold transition ${
                  active ? 'text-[#00D9FF]' : 'text-[#94A3B8]'
                }`}
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d={tab.icon} />
                </svg>
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

function App() {
  const [user, setUser] = useState(undefined);
  const [isLight, setIsLight] = useState(() => localStorage.getItem('paisatrack-theme') === 'light');
  useEffect(() => {
    document.documentElement.classList.toggle('light', isLight);
    localStorage.setItem('paisatrack-theme', isLight ? 'light' : 'dark');
  }, [isLight]);
  useEffect(() => {
    api('/auth/me')
      .then((u) => setUser(u && u.email ? u : null))
      .catch(() => setUser(null));
  }, []);
  const toggleTheme = () => setIsLight((v) => !v);
  if (user === undefined) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <div className="spin-loader" />
        <p className="text-xs font-medium text-[#94A3B8]">Loading PaisaTrack…</p>
      </div>
    );
  }
  return user
    ? <Dashboard user={user} onLogout={() => setUser(null)} isLight={isLight} onToggleTheme={toggleTheme} />
    : <Auth onUser={setUser} isLight={isLight} onToggleTheme={toggleTheme} />;
}
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>);
