import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowDownRight,
  ArrowLeftRight,
  ArrowUpRight,
  Bell,
  BookOpen,
  Bus,
  CalendarDays,
  ChartNoAxesCombined,
  Check,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Download,
  Gamepad2,
  HeartPulse,
  LayoutDashboard,
  Menu,
  MoreHorizontal,
  Moon,
  Pencil,
  Plus,
  Search,
  Settings as SettingsIcon,
  Shirt,
  ShoppingBag,
  Sun,
  Target,
  Trash2,
  TrendingDown,
  TrendingUp,
  Utensils,
  Wallet,
  X,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { initialData } from './data'
import { categories, type AppData, type Budget, type Category, type Currency, type Goal, type Transaction, type TransactionType } from './types'
import './App.css'

type Page = 'dashboard' | 'transactions' | 'goals' | 'budgets' | 'statistics' | 'settings'
type Period = 'month' | 'year' | 'all'
type Toast = { message: string; tone: 'success' | 'error' } | null

const STORAGE_KEY = 'moneytrack-data-v1'
const currencyLabels: Record<Currency, string> = { EUR: 'Euro (€)', USD: 'Dollar américain ($)', GBP: 'Livre sterling (£)', XOF: 'Franc CFA (FCFA)' }
const currencyLocale: Record<Currency, string> = { EUR: 'fr-FR', USD: 'en-US', GBP: 'en-GB', XOF: 'fr-FR' }
const chartColors = ['#16a879', '#5b8def', '#f3a64a', '#9868e8', '#ef7184', '#40b6c4', '#e6c34d', '#8b95a6']
const navItems: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Vue d’ensemble', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'goals', label: 'Objectifs', icon: Target },
  { id: 'budgets', label: 'Budgets', icon: Wallet },
  { id: 'statistics', label: 'Statistiques', icon: ChartNoAxesCombined },
]

function readSavedData(): { data: AppData; error: string | null } {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    if (!saved) return { data: initialData, error: null }
    const parsed: unknown = JSON.parse(saved)
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      !Array.isArray((parsed as AppData).transactions) ||
      !Array.isArray((parsed as AppData).goals) ||
      !Array.isArray((parsed as AppData).budgets) ||
      !(parsed as AppData).settings
    ) {
      throw new Error('Les données enregistrées ne sont pas valides.')
    }
    return { data: parsed as AppData, error: null }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur de lecture des données locales.'
    console.error('MoneyTrack local data could not be loaded:', error)
    return { data: initialData, error: `${message} Les données de démonstration sont affichées.` }
  }
}

function formatMoney(amount: number, currency: Currency, compact = false) {
  const options: Intl.NumberFormatOptions = {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }
  if (compact && Math.abs(amount) >= 1000) {
    options.notation = 'compact'
    options.maximumFractionDigits = 1
  } else {
    options.maximumFractionDigits = Number.isInteger(amount) ? 0 : 2
  }
  return new Intl.NumberFormat(currencyLocale[currency], options).format(amount)
}

function dateLabel(date: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat('fr-FR', options).format(new Date(`${date}T12:00:00`))
}

function sameMonth(date: string, now = new Date()) {
  const parsed = new Date(`${date}T12:00:00`)
  return parsed.getMonth() === now.getMonth() && parsed.getFullYear() === now.getFullYear()
}

function useToday() {
  const [today] = useState(() => new Date())
  return today
}

function categoryIcon(category: Category) {
  const iconMap = {
    Alimentation: Utensils,
    Transport: Bus,
    Loisirs: Gamepad2,
    Vêtements: Shirt,
    Études: BookOpen,
    Santé: HeartPulse,
    Abonnements: CreditCard,
    Autres: ShoppingBag,
  }
  const Icon = iconMap[category]
  return <Icon size={17} strokeWidth={1.9} />
}

function categoryClass(category: Category) {
  return `category-icon category-${categories.indexOf(category)}`
}

function monthName(date: Date, options: Intl.DateTimeFormatOptions = { month: 'short' }) {
  return new Intl.DateTimeFormat('fr-FR', options).format(date)
}

function App() {
  const [loaded] = useState(readSavedData)
  const [data, setData] = useState<AppData>(loaded.data)
  const [page, setPage] = useState<Page>('dashboard')
  const [toast, setToast] = useState<Toast>(loaded.error ? { message: loaded.error, tone: 'error' } : null)
  const now = useToday()
  const [modal, setModal] = useState<'transaction' | 'goal' | 'budget' | null>(null)
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null)
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null)
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [filterPeriod, setFilterPeriod] = useState<Period>('all')
  const [filterCategory, setFilterCategory] = useState('Toutes les catégories')

  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.darkMode ? 'dark' : 'light'
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    } catch (error) {
      console.error('MoneyTrack could not save local data:', error)
      window.dispatchEvent(new CustomEvent('moneytrack-storage-error'))
    }
  }, [data])

  useEffect(() => {
    const showStorageError = () => setToast({ message: 'Impossible d’enregistrer les modifications sur cet appareil.', tone: 'error' })
    window.addEventListener('moneytrack-storage-error', showStorageError)
    return () => window.removeEventListener('moneytrack-storage-error', showStorageError)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const thisMonthTransactions = useMemo(() => data.transactions.filter((transaction) => sameMonth(transaction.date, now)), [data.transactions, now])
  const totalIncome = useMemo(() => data.transactions.filter((transaction) => transaction.type === 'income').reduce((sum, transaction) => sum + transaction.amount, 0), [data.transactions])
  const totalExpenses = useMemo(() => data.transactions.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0), [data.transactions])
  const thisMonthIncome = thisMonthTransactions.filter((transaction) => transaction.type === 'income').reduce((sum, transaction) => sum + transaction.amount, 0)
  const thisMonthExpenses = thisMonthTransactions.filter((transaction) => transaction.type === 'expense').reduce((sum, transaction) => sum + transaction.amount, 0)
  const available = totalIncome - totalExpenses
  const monthlySavings = thisMonthIncome - thisMonthExpenses
  const currency = data.settings.currency
  const filteredTransactions = useMemo(() => data.transactions
    .filter((transaction) => {
      if (filterPeriod === 'month' && !sameMonth(transaction.date, now)) return false
      if (filterPeriod === 'year' && new Date(`${transaction.date}T12:00:00`).getFullYear() !== now.getFullYear()) return false
      if (filterCategory !== 'Toutes les catégories' && transaction.category !== filterCategory) return false
      if (search && !`${transaction.description} ${transaction.category}`.toLocaleLowerCase('fr').includes(search.toLocaleLowerCase('fr'))) return false
      return true
    })
    .sort((a, b) => b.date.localeCompare(a.date)), [data.transactions, filterPeriod, filterCategory, search, now])

  const changePage = (nextPage: Page) => {
    setPage(nextPage)
    setMobileNavOpen(false)
  }

  const openTransaction = (transaction?: Transaction) => {
    setEditingTransaction(transaction ?? null)
    setModal('transaction')
  }
  const openGoal = (goal?: Goal) => {
    setEditingGoal(goal ?? null)
    setModal('goal')
  }
  const openBudget = (budget?: Budget) => {
    setEditingBudget(budget ?? null)
    setModal('budget')
  }
  const closeModal = () => setModal(null)

  const saveTransaction = (transaction: Omit<Transaction, 'id'>) => {
    setData((current) => ({
      ...current,
      transactions: editingTransaction
        ? current.transactions.map((item) => item.id === editingTransaction.id ? { ...transaction, id: item.id } : item)
        : [{ ...transaction, id: crypto.randomUUID() }, ...current.transactions],
    }))
    setToast({ message: editingTransaction ? 'Transaction modifiée avec succès.' : 'Transaction ajoutée avec succès.', tone: 'success' })
    closeModal()
  }
  const removeTransaction = (transaction: Transaction) => {
    if (!window.confirm(`Supprimer « ${transaction.description} » ?`)) return
    setData((current) => ({ ...current, transactions: current.transactions.filter((item) => item.id !== transaction.id) }))
    setToast({ message: 'Transaction supprimée.', tone: 'success' })
  }
  const saveGoal = (goal: Omit<Goal, 'id'>) => {
    setData((current) => ({
      ...current,
      goals: editingGoal
        ? current.goals.map((item) => item.id === editingGoal.id ? { ...goal, id: item.id } : item)
        : [...current.goals, { ...goal, id: crypto.randomUUID() }],
    }))
    setToast({ message: editingGoal ? 'Objectif mis à jour.' : 'Objectif créé avec succès.', tone: 'success' })
    closeModal()
  }
  const removeGoal = (goal: Goal) => {
    if (!window.confirm(`Supprimer l’objectif « ${goal.name} » ?`)) return
    setData((current) => ({ ...current, goals: current.goals.filter((item) => item.id !== goal.id) }))
    setToast({ message: 'Objectif supprimé.', tone: 'success' })
  }
  const saveBudget = (budget: Omit<Budget, 'id'>) => {
    setData((current) => {
      const duplicate = current.budgets.find((item) => item.category === budget.category && item.id !== editingBudget?.id)
      if (duplicate) {
        return { ...current, budgets: current.budgets.map((item) => item.id === duplicate.id ? { ...budget, id: duplicate.id } : item) }
      }
      return {
        ...current,
        budgets: editingBudget
          ? current.budgets.map((item) => item.id === editingBudget.id ? { ...budget, id: item.id } : item)
          : [...current.budgets, { ...budget, id: crypto.randomUUID() }],
      }
    })
    setToast({ message: editingBudget ? 'Budget mis à jour.' : 'Budget enregistré.', tone: 'success' })
    closeModal()
  }
  const removeBudget = (budget: Budget) => {
    if (!window.confirm('Supprimer ce budget ?')) return
    setData((current) => ({ ...current, budgets: current.budgets.filter((item) => item.id !== budget.id) }))
    setToast({ message: 'Budget supprimé.', tone: 'success' })
  }

  const exportCsv = () => {
    const header = ['Date', 'Type', 'Catégorie', 'Description', 'Montant']
    const rows = [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)).map((transaction) => [
      transaction.date,
      transaction.type === 'income' ? 'Revenu' : 'Dépense',
      transaction.category,
      transaction.description,
      transaction.amount.toString(),
    ])
    const csv = [header, ...rows].map((row) => row.map((value) => `"${value.replaceAll('"', '""')}"`).join(';')).join('\n')
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `moneytrack-transactions-${new Date().toISOString().slice(0, 10)}.csv`
    anchor.click()
    URL.revokeObjectURL(url)
    setToast({ message: 'Votre fichier CSV est prêt.', tone: 'success' })
  }
  const resetData = () => {
    if (!window.confirm('Réinitialiser toutes vos données et restaurer la démonstration ? Cette action est irréversible.')) return
    setData(initialData)
    setToast({ message: 'Les données de démonstration ont été restaurées.', tone: 'success' })
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && <button type="button" className="mobile-scrim" aria-label="Fermer le menu" onClick={() => setMobileNavOpen(false)} />}
      <aside className={`sidebar ${mobileNavOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark"><span /><span /><span /></div>
          <span>money<span className="brand-accent">track</span></span>
        </div>
        <div className="workspace-label">ESPACE PERSONNEL</div>
        <nav className="main-nav" aria-label="Navigation principale">
          {navItems.map(({ id, label, icon: Icon }) => (
            <button type="button" className={`nav-link ${page === id ? 'active' : ''}`} key={id} onClick={() => changePage(id)}>
              <Icon size={19} strokeWidth={1.8} /><span>{label}</span>
              {id === 'goals' && <span className="nav-count">{data.goals.length}</span>}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <div className="tip-icon"><TrendingUp size={17} /></div>
            <p>Chaque petit pas compte.</p>
            <span>Continue à prendre soin de ton argent !</span>
          </div>
          <button className={`nav-link ${page === 'settings' ? 'active' : ''}`} onClick={() => changePage('settings')} type="button">
            <SettingsIcon size={19} strokeWidth={1.8} /><span>Paramètres</span>
          </button>
          <div className="profile">
            <div className="avatar">{data.settings.profileName.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</div>
            <div className="profile-copy"><strong>{data.settings.profileName}</strong><span>Mon espace</span></div>
            <button className="icon-button profile-more" type="button" aria-label="Ouvrir les paramètres du profil" onClick={() => changePage('settings')}><MoreHorizontal size={19} /></button>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" type="button" aria-label="Ouvrir le menu" onClick={() => setMobileNavOpen(true)}><Menu size={21} /></button>
            <div className="breadcrumb"><span>Mon espace</span><span className="crumb-slash">/</span><strong>{pageTitle(page)}</strong></div>
          </div>
          <div className="topbar-actions">
            <div className="today-label"><CalendarDays size={15} />{new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(now)}</div>
            <button className="icon-button topbar-bell" type="button" aria-label="Notifications" onClick={() => setToast({ message: 'Tout est à jour, aucune nouvelle notification.', tone: 'success' })}><Bell size={19} /><i /></button>
            <button className="quick-add" type="button" onClick={() => openTransaction()}><Plus size={17} /><span>Nouvelle transaction</span></button>
          </div>
        </header>

        <div className="page-content">
          {page === 'dashboard' && (
            <Dashboard
              data={data} currency={currency} income={totalIncome} expenses={totalExpenses} available={available}
              monthIncome={thisMonthIncome} monthExpenses={thisMonthExpenses} monthSavings={monthlySavings}
              onNavigate={changePage} onAddTransaction={() => openTransaction()} onEditTransaction={openTransaction} onDeleteTransaction={removeTransaction}
            />
          )}
          {page === 'transactions' && (
            <TransactionsPage
              transactions={filteredTransactions} currency={currency} filterPeriod={filterPeriod} filterCategory={filterCategory}
              search={search} onPeriodChange={setFilterPeriod} onCategoryChange={setFilterCategory} onSearchChange={setSearch}
              onAdd={() => openTransaction()} onEdit={openTransaction} onDelete={removeTransaction}
            />
          )}
          {page === 'goals' && <GoalsPage goals={data.goals} currency={currency} onAdd={() => openGoal()} onEdit={openGoal} onDelete={removeGoal} />}
          {page === 'budgets' && (
            <BudgetsPage budgets={data.budgets} transactions={thisMonthTransactions} currency={currency}
              onAdd={() => openBudget()} onEdit={openBudget} onDelete={removeBudget} />
          )}
          {page === 'statistics' && <StatisticsPage transactions={data.transactions} currency={currency} />}
          {page === 'settings' && (
            <SettingsPage data={data} onChange={setData} onExport={exportCsv} onReset={resetData} onToast={setToast} />
          )}
        </div>
      </main>

      {modal === 'transaction' && <TransactionModal transaction={editingTransaction} onClose={closeModal} onSave={saveTransaction} />}
      {modal === 'goal' && <GoalModal goal={editingGoal} onClose={closeModal} onSave={saveGoal} />}
      {modal === 'budget' && <BudgetModal budget={editingBudget} budgets={data.budgets} onClose={closeModal} onSave={saveBudget} />}
      {toast && <div className={`toast toast-${toast.tone}`} role="status"><span className="toast-symbol">{toast.tone === 'success' ? <Check size={15} /> : <CircleHelp size={15} />}</span>{toast.message}</div>}
    </div>
  )
}

function pageTitle(page: Page) {
  return ({ dashboard: 'Vue d’ensemble', transactions: 'Transactions', goals: 'Objectifs d’épargne', budgets: 'Mes budgets', statistics: 'Statistiques', settings: 'Paramètres' })[page]
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1>{title}</h1><p>{description}</p></div>{action}</div>
}

function Dashboard({
  data, currency, income, expenses, available, monthIncome, monthExpenses, monthSavings, onNavigate, onAddTransaction, onEditTransaction, onDeleteTransaction,
}: {
  data: AppData; currency: Currency; income: number; expenses: number; available: number; monthIncome: number; monthExpenses: number; monthSavings: number
  onNavigate: (page: Page) => void; onAddTransaction: () => void; onEditTransaction: (transaction: Transaction) => void; onDeleteTransaction: (transaction: Transaction) => void
}) {
  const today = useToday()
  const chartData = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const month = new Date(today)
    month.setDate(1)
    month.setMonth(month.getMonth() - (5 - index))
    const entries = data.transactions.filter((transaction) => {
      const date = new Date(`${transaction.date}T12:00:00`)
      return date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear()
    })
    return {
      mois: monthName(month),
      Revenus: entries.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0),
      Dépenses: entries.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0),
    }
  }), [data.transactions, today])
  const recentTransactions = [...data.transactions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5)
  const savingsTarget = data.goals.reduce((sum, goal) => sum + goal.target, 0)
  const savingsTotal = data.goals.reduce((sum, goal) => sum + goal.saved, 0)

  return (
    <>
      <PageHeading eyebrow={new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }).format(today).toLocaleUpperCase('fr-FR')} title={`Bonjour, ${data.settings.profileName.split(' ')[0]} 👋`} description="Voici où en sont tes finances aujourd’hui." action={<button className="button-secondary" type="button" onClick={onAddTransaction}><Plus size={17} />Ajouter une transaction</button>} />
      <section className="metrics-grid" aria-label="Résumé financier">
        <article className="metric-card balance-card">
          <div className="metric-top"><span>Solde disponible</span><span className="metric-icon balance-icon"><Wallet size={18} /></span></div>
          <div className="metric-value">{formatMoney(available, currency)}</div>
          <div className="metric-note"><span className="trend-positive"><TrendingUp size={14} />Solde cumulé</span><span>depuis le début</span></div>
          <div className="balance-decoration"><i /><i /><i /><i /></div>
        </article>
        <MetricCard title="Revenus totaux" amount={income} currency={currency} comparison={monthIncome} type="income" />
        <MetricCard title="Dépenses totales" amount={expenses} currency={currency} comparison={monthExpenses} type="expense" />
        <MetricCard title="Économisé ce mois" amount={monthSavings} currency={currency} comparison={savingsTotal} type="savings" />
      </section>

      <section className="dashboard-grid">
        <article className="panel chart-panel">
          <div className="panel-heading"><div><h2>Revenus & dépenses</h2><p>Une vue claire de tes mouvements</p></div><button type="button" className="select-like" onClick={() => onNavigate('statistics')}>6 derniers mois<ChevronDown size={15} /></button></div>
          <div className="chart-legend"><span><i className="legend-dot income-dot" />Revenus</span><span><i className="legend-dot expense-dot" />Dépenses</span></div>
          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                <defs>
                  <linearGradient id="incomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#18a878" stopOpacity={0.17} /><stop offset="95%" stopColor="#18a878" stopOpacity={0} /></linearGradient>
                  <linearGradient id="expenseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#6c8ff0" stopOpacity={0.12} /><stop offset="95%" stopColor="#6c8ff0" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--chart-grid)" />
                <XAxis dataKey="mois" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} dy={9} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} tickFormatter={(value: number) => `${value}€`} />
                <Tooltip content={<ChartTooltip currency={currency} />} />
                <Area type="monotone" dataKey="Revenus" stroke="#16a879" strokeWidth={2.5} fill="url(#incomeFill)" activeDot={{ r: 4, strokeWidth: 0 }} />
                <Area type="monotone" dataKey="Dépenses" stroke="#718fea" strokeWidth={2.5} fill="url(#expenseFill)" activeDot={{ r: 4, strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-footnote"><span>Ce mois-ci</span><strong className={monthSavings >= 0 ? 'positive-text' : 'negative-text'}>{monthSavings >= 0 ? '+' : '−'}{formatMoney(Math.abs(monthSavings), currency)}</strong><span>de différence</span></div>
        </article>

        <article className="panel goals-panel">
          <div className="panel-heading"><div><h2>Mes objectifs</h2><p>Chaque euro te rapproche du but</p></div><button type="button" className="text-link" onClick={() => onNavigate('goals')}>Voir tout <ArrowUpRight size={15} /></button></div>
          {data.goals.length === 0 ? <EmptyState title="Aucun objectif pour l’instant" description="Choisis quelque chose qui te motive à économiser." action={<button className="button-secondary small" type="button" onClick={() => onNavigate('goals')}><Plus size={15} />Créer un objectif</button>} /> : (
            <div className="mini-goals">
              {data.goals.slice(0, 3).map((goal) => {
                const progress = Math.min(100, goal.saved / goal.target * 100)
                return <div className="mini-goal" key={goal.id}><div className="mini-goal-title"><span className="goal-emoji">{goal.name.toLowerCase().includes('voyage') || goal.name.toLowerCase().includes('lisbonne') ? '✈️' : goal.name.toLowerCase().includes('ordinateur') ? '💻' : '✨'}</span><strong>{goal.name}</strong><span className="goal-percent">{Math.round(progress)}%</span></div><div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div><div className="mini-goal-values"><span>{formatMoney(goal.saved, currency)} économisés</span><span>sur {formatMoney(goal.target, currency)}</span></div></div>
              })}
            </div>
          )}
          <div className="goal-summary"><span><span className="summary-dot" />Total mis de côté</span><strong>{formatMoney(savingsTotal, currency)} <small>/ {formatMoney(savingsTarget, currency)}</small></strong></div>
        </article>
      </section>

      <section className="panel transactions-panel">
        <div className="panel-heading"><div><h2>Transactions récentes</h2><p>Garde un œil sur les derniers mouvements</p></div><button type="button" className="text-link" onClick={() => onNavigate('transactions')}>Tout voir <ArrowUpRight size={15} /></button></div>
        <TransactionTable transactions={recentTransactions} currency={currency} onEdit={onEditTransaction} onDelete={onDeleteTransaction} compact />
      </section>
    </>
  )
}

function MetricCard({ title, amount, currency, comparison, type }: { title: string; amount: number; currency: Currency; comparison: number; type: 'income' | 'expense' | 'savings' }) {
  const icon = type === 'income' ? <ArrowDownRight size={18} /> : type === 'expense' ? <ArrowUpRight size={18} /> : <Target size={18} />
  return <article className="metric-card"><div className="metric-top"><span>{title}</span><span className={`metric-icon metric-${type}`}>{icon}</span></div><div className="metric-value">{formatMoney(amount, currency)}</div><div className="metric-note"><span className={type === 'expense' ? 'trend-neutral' : 'trend-positive'}>{type === 'income' ? <TrendingUp size={14} /> : type === 'expense' ? <TrendingDown size={14} /> : <Target size={13} />}{formatMoney(comparison, currency)}</span><span>ce mois-ci</span></div></article>
}

function ChartTooltip({ active, payload, label, currency }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; currency: Currency }) {
  if (!active || !payload?.length) return null
  return <div className="chart-tooltip"><strong>{label}</strong>{payload.map((item) => <div key={item.name}><i style={{ background: item.color }} />{item.name}<b>{formatMoney(item.value, currency)}</b></div>)}</div>
}

function TransactionsPage({
  transactions, currency, filterPeriod, filterCategory, search, onPeriodChange, onCategoryChange, onSearchChange, onAdd, onEdit, onDelete,
}: {
  transactions: Transaction[]; currency: Currency; filterPeriod: Period; filterCategory: string; search: string
  onPeriodChange: (period: Period) => void; onCategoryChange: (category: string) => void; onSearchChange: (query: string) => void
  onAdd: () => void; onEdit: (transaction: Transaction) => void; onDelete: (transaction: Transaction) => void
}) {
  const income = transactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0)
  const expenses = transactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0)
  return <>
    <PageHeading eyebrow="SUIVI DE TON ARGENT" title="Transactions" description="Tous tes mouvements, réunis au même endroit." action={<button className="button-primary" type="button" onClick={onAdd}><Plus size={17} />Ajouter une transaction</button>} />
    <div className="transaction-summary"><SummaryStat label="Revenus affichés" value={formatMoney(income, currency)} icon={<ArrowDownRight size={17} />} kind="green" /><SummaryStat label="Dépenses affichées" value={formatMoney(expenses, currency)} icon={<ArrowUpRight size={17} />} kind="blue" /><SummaryStat label="Nombre de mouvements" value={`${transactions.length} transaction${transactions.length === 1 ? '' : 's'}`} icon={<ArrowLeftRight size={17} />} kind="purple" /></div>
    <section className="panel list-panel">
      <div className="filter-row">
        <label className="search-box"><Search size={17} /><input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Rechercher une transaction..." /></label>
        <label className="filter-select"><span className="sr-only">Période</span><select value={filterPeriod} onChange={(event) => onPeriodChange(event.target.value as Period)}><option value="all">Toute période</option><option value="month">Ce mois-ci</option><option value="year">Cette année</option></select><ChevronDown size={15} /></label>
        <label className="filter-select"><span className="sr-only">Catégorie</span><select value={filterCategory} onChange={(event) => onCategoryChange(event.target.value)}><option>Toutes les catégories</option>{categories.map((category) => <option key={category}>{category}</option>)}</select><ChevronDown size={15} /></label>
      </div>
      <TransactionTable transactions={transactions} currency={currency} onEdit={onEdit} onDelete={onDelete} />
    </section>
  </>
}

function SummaryStat({ label, value, icon, kind }: { label: string; value: string; icon: ReactNode; kind: string }) {
  return <div className="summary-stat"><span className={`summary-stat-icon ${kind}`}>{icon}</span><div><span>{label}</span><strong>{value}</strong></div></div>
}

function TransactionTable({ transactions, currency, onEdit, onDelete, compact = false }: { transactions: Transaction[]; currency: Currency; onEdit: (transaction: Transaction) => void; onDelete: (transaction: Transaction) => void; compact?: boolean }) {
  if (transactions.length === 0) return <EmptyState title="Aucune transaction trouvée" description="Essaie de modifier tes filtres ou ajoute un nouveau mouvement." />
  return <div className={`table-scroll ${compact ? 'compact-table' : ''}`}><table className="transaction-table"><thead><tr><th>Transaction</th><th>Catégorie</th><th>Date</th><th className="align-right">Montant</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{transactions.map((transaction) => <tr key={transaction.id}>
    <td><div className="transaction-name"><span className={categoryClass(transaction.category)}>{categoryIcon(transaction.category)}</span><span><strong>{transaction.description}</strong><small>{transaction.type === 'income' ? 'Revenu' : 'Dépense'}</small></span></div></td>
    <td><span className="category-label">{transaction.category}</span></td>
    <td className="date-cell">{dateLabel(transaction.date, { day: 'numeric', month: 'short', year: compact ? undefined : 'numeric' })}</td>
    <td className={`amount-cell align-right ${transaction.type === 'income' ? 'positive-text' : ''}`}>{transaction.type === 'income' ? '+' : '−'}{formatMoney(transaction.amount, currency)}</td>
    <td><div className="row-actions"><button className="icon-button row-action" type="button" aria-label={`Modifier ${transaction.description}`} onClick={() => onEdit(transaction)}><Pencil size={15} /></button><button className="icon-button row-action danger-hover" type="button" aria-label={`Supprimer ${transaction.description}`} onClick={() => onDelete(transaction)}><Trash2 size={15} /></button></div></td>
  </tr>)}</tbody></table></div>
}

function GoalsPage({ goals, currency, onAdd, onEdit, onDelete }: { goals: Goal[]; currency: Currency; onAdd: () => void; onEdit: (goal: Goal) => void; onDelete: (goal: Goal) => void }) {
  const totalSaved = goals.reduce((sum, goal) => sum + goal.saved, 0)
  const totalTarget = goals.reduce((sum, goal) => sum + goal.target, 0)
  return <>
    <PageHeading eyebrow="ÉPARGNER À TON RYTHME" title="Tes objectifs" description="Un projet en tête ? Chaque petite somme te rapproche de sa réalisation." action={<button className="button-primary" type="button" onClick={onAdd}><Plus size={17} />Créer un objectif</button>} />
    <div className="goal-overview"><div className="goal-overview-icon"><Target size={20} /></div><div><span>Tu as déjà mis de côté</span><strong>{formatMoney(totalSaved, currency)} <small>sur {formatMoney(totalTarget, currency)}</small></strong></div><div className="overview-progress"><div className="progress-track"><div className="progress-fill" style={{ width: `${totalTarget ? Math.min(100, totalSaved / totalTarget * 100) : 0}%` }} /></div><span>{totalTarget ? Math.round(totalSaved / totalTarget * 100) : 0}% de tous tes objectifs</span></div></div>
    {goals.length === 0 ? <section className="panel empty-panel"><EmptyState title="Tes rêves commencent ici" description="Crée ton premier objectif d’épargne et donne vie à tes projets." action={<button className="button-primary" type="button" onClick={onAdd}><Plus size={16} />Créer mon premier objectif</button>} /></section> : <div className="goals-grid">{goals.map((goal, index) => {
      const progress = Math.min(100, goal.saved / goal.target * 100)
      const emoji = goal.name.toLowerCase().includes('ordinateur') ? '💻' : goal.name.toLowerCase().includes('voyage') || goal.name.toLowerCase().includes('lisbonne') ? '✈️' : goal.name.toLowerCase().includes('secours') ? '🛟' : ['🌱', '🎧', '🚲', '✨'][index % 4]
      return <article className="panel goal-card" key={goal.id}><div className="goal-card-top"><span className={`goal-illustration goal-illustration-${index % 4}`}>{emoji}</span><div className="goal-card-actions"><button className="icon-button row-action" aria-label={`Modifier l’objectif ${goal.name}`} type="button" onClick={() => onEdit(goal)}><Pencil size={15} /></button><button className="icon-button row-action danger-hover" aria-label={`Supprimer l’objectif ${goal.name}`} type="button" onClick={() => onDelete(goal)}><Trash2 size={15} /></button></div></div><h2>{goal.name}</h2><p className="goal-card-caption">Ton prochain grand projet</p><div className="goal-card-progress"><div className="goal-progress-title"><span>Progression</span><strong>{Math.round(progress)}%</strong></div><div className="progress-track"><div className="progress-fill" style={{ width: `${progress}%` }} /></div></div><div className="goal-card-foot"><div><strong>{formatMoney(goal.saved, currency)}</strong><span>économisés</span></div><div className="goal-target"><strong>{formatMoney(goal.target, currency)}</strong><span>objectif</span></div></div></article>
    })}<button className="add-goal-card" type="button" onClick={onAdd}><span><Plus size={21} /></span><strong>Ajouter un objectif</strong><small>Un nouveau projet t’attend ?</small></button></div>}
  </>
}

function BudgetsPage({ budgets, transactions, currency, onAdd, onEdit, onDelete }: { budgets: Budget[]; transactions: Transaction[]; currency: Currency; onAdd: () => void; onEdit: (budget: Budget) => void; onDelete: (budget: Budget) => void }) {
  const today = useToday()
  const expenseTransactions = transactions.filter((transaction) => transaction.type === 'expense')
  const totalSpent = expenseTransactions.reduce((sum, transaction) => sum + transaction.amount, 0)
  const globalBudget = budgets.find((budget) => budget.category === 'global')
  const globalPercent = globalBudget ? totalSpent / globalBudget.amount * 100 : 0
  const remaining = globalBudget ? globalBudget.amount - totalSpent : 0
  return <>
    <PageHeading eyebrow="DÉPENSER EN CONSCIENCE" title="Mes budgets" description="Fixe tes limites, sans te priver de ce qui compte vraiment." action={<button className="button-primary" type="button" onClick={onAdd}><Plus size={17} />Créer un budget</button>} />
    <section className="budget-hero">
      <div className="budget-hero-copy"><div className="budget-eyebrow"><span className="budget-live-dot" />BUDGET GLOBAL · {monthName(today, { month: 'long', year: 'numeric' }).toLocaleUpperCase('fr-FR')}</div><h2>{globalBudget ? formatMoney(remaining, currency) : 'À toi de jouer !'}</h2><p>{globalBudget ? remaining >= 0 ? 'restants sur ton budget mensuel' : 'au-dessus de ton budget mensuel' : 'Définis un budget global pour suivre tes dépenses'}</p><div className="budget-hero-progress"><div className="budget-progress-track"><div className={`budget-progress-fill ${globalPercent >= 100 ? 'over-budget' : ''}`} style={{ width: `${Math.min(100, globalPercent)}%` }} /></div><div><span>{formatMoney(totalSpent, currency)} dépensés</span><strong>{globalBudget ? formatMoney(globalBudget.amount, currency) : '—'}</strong></div></div></div>
      <div className="budget-hero-art"><div className="budget-orbit orbit-one" /><div className="budget-orbit orbit-two" /><div className="budget-coin"><span>€</span></div><div className="budget-spark spark-one">✦</div><div className="budget-spark spark-two">✧</div></div>
      {!globalBudget && <button className="hero-edit-button" type="button" onClick={onAdd}><Plus size={16} />Définir un budget</button>}
    </section>
    <div className="budget-section-heading"><div><h2>Par catégorie</h2><p>Surveille les postes qui comptent le plus pour toi.</p></div><span>{budgets.filter((budget) => budget.category !== 'global').length} catégories</span></div>
    {budgets.filter((budget) => budget.category !== 'global').length === 0 ? <section className="panel empty-panel"><EmptyState title="Aucun budget par catégorie" description="Crée des limites personnalisées pour mieux répartir tes dépenses." action={<button className="button-secondary" type="button" onClick={onAdd}><Plus size={15} />Créer un budget</button>} /></section> : <div className="budgets-grid">{budgets.filter((budget) => budget.category !== 'global').map((budget, index) => {
      const spent = expenseTransactions.filter((transaction) => transaction.category === budget.category).reduce((sum, transaction) => sum + transaction.amount, 0)
      const percent = spent / budget.amount * 100
      const isNear = percent >= 80
      return <article className="panel budget-card" key={budget.id}><div className="budget-card-top"><span className={`${categoryClass(budget.category as Category)} budget-category-icon`}>{categoryIcon(budget.category as Category)}</span><div className="budget-card-actions"><button className="icon-button row-action" type="button" aria-label={`Modifier le budget ${budget.category}`} onClick={() => onEdit(budget)}><Pencil size={15} /></button><button className="icon-button row-action danger-hover" type="button" aria-label={`Supprimer le budget ${budget.category}`} onClick={() => onDelete(budget)}><Trash2 size={15} /></button></div></div><h3>{budget.category}</h3><div className="budget-amount-line"><strong>{formatMoney(spent, currency)}</strong><span>sur {formatMoney(budget.amount, currency)}</span></div><div className="progress-track budget-bar"><div className={`progress-fill ${isNear ? 'warning-fill' : ''}`} style={{ width: `${Math.min(100, percent)}%` }} /></div><div className={`budget-remaining ${isNear ? 'warning-text' : ''}`}>{isNear && <span className="warning-dot" />}{percent >= 100 ? 'Budget dépassé' : isNear ? 'Tu approches de ta limite' : `${formatMoney(budget.amount - spent, currency)} restants`}<span>{Math.round(percent)}%</span></div>{index === 0 && <div className="budget-card-accent" />}</article>
    })}</div>}
    <div className="budget-tip"><span className="tip-light">✦</span><p><strong>Petit conseil :</strong> un budget n’est pas une contrainte, c’est une façon de donner la priorité à ce qui compte pour toi.</p></div>
  </>
}

function StatisticsPage({ transactions, currency }: { transactions: Transaction[]; currency: Currency }) {
  const today = useToday()
  const monthData = useMemo(() => Array.from({ length: 6 }, (_, index) => {
    const month = new Date(today)
    month.setDate(1)
    month.setMonth(month.getMonth() - (5 - index))
    const entries = transactions.filter((transaction) => {
      const date = new Date(`${transaction.date}T12:00:00`)
      return date.getMonth() === month.getMonth() && date.getFullYear() === month.getFullYear()
    })
    const income = entries.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0)
    const expenses = entries.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0)
    return { month, name: monthName(month), Revenus: income, Dépenses: expenses, Épargne: income - expenses }
  }), [transactions, today])
  const categoryData = categories.map((category) => ({
    name: category,
    value: transactions.filter((item) => item.type === 'expense' && item.category === category && sameMonth(item.date)).reduce((sum, item) => sum + item.amount, 0),
  })).filter((item) => item.value > 0).sort((a, b) => b.value - a.value)
  const currentMonthExpenses = categoryData.reduce((sum, item) => sum + item.value, 0)
  const avgSavings = monthData.reduce((sum, month) => sum + month.Épargne, 0) / (monthData.length || 1)
  return <>
    <PageHeading eyebrow="COMPRENDRE TES HABITUDES" title="Tes statistiques" description="Des chiffres simples pour voir le chemin parcouru." action={<span className="stat-period-pill"><CalendarDays size={15} />6 derniers mois</span>} />
    <div className="stats-highlight-grid"><div className="stats-highlight"><span className="stats-highlight-icon green"><TrendingUp size={17} /></span><div><span>Épargne moyenne mensuelle</span><strong>{formatMoney(avgSavings, currency)}</strong></div></div><div className="stats-highlight"><span className="stats-highlight-icon blue"><ArrowLeftRight size={17} /></span><div><span>Transactions enregistrées</span><strong>{transactions.length}</strong></div></div><div className="stats-highlight"><span className="stats-highlight-icon purple"><Target size={17} /></span><div><span>Dépenses ce mois-ci</span><strong>{formatMoney(currentMonthExpenses, currency)}</strong></div></div></div>
    <div className="stats-grid">
      <section className="panel stats-chart-panel"><div className="panel-heading"><div><h2>Revenus et dépenses</h2><p>Comparaison mois par mois</p></div><div className="chart-legend"><span><i className="legend-dot income-dot" />Revenus</span><span><i className="legend-dot expense-dot" />Dépenses</span></div></div><div className="stats-main-chart"><ResponsiveContainer width="100%" height="100%"><LineChart data={monthData} margin={{ top: 10, right: 12, left: -12, bottom: 2 }}><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--chart-grid)" /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><Tooltip content={<ChartTooltip currency={currency} />} /><Line type="monotone" dataKey="Revenus" stroke="#16a879" strokeWidth={2.5} dot={{ r: 3, fill: '#16a879', strokeWidth: 0 }} activeDot={{ r: 5 }} /><Line type="monotone" dataKey="Dépenses" stroke="#718fea" strokeWidth={2.5} dot={{ r: 3, fill: '#718fea', strokeWidth: 0 }} activeDot={{ r: 5 }} /></LineChart></ResponsiveContainer></div></section>
      <section className="panel category-chart-panel"><div className="panel-heading"><div><h2>Où va ton argent ?</h2><p>Répartition de ce mois-ci</p></div></div>{categoryData.length ? <><div className="donut-wrap"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={categoryData} dataKey="value" nameKey="name" innerRadius={65} outerRadius={88} paddingAngle={3} stroke="none">{categoryData.map((entry) => <Cell key={entry.name} fill={chartColors[categories.indexOf(entry.name as Category)]} />)}</Pie><Tooltip formatter={(value) => formatMoney(Number(value), currency)} /></PieChart></ResponsiveContainer><div className="donut-center"><strong>{formatMoney(currentMonthExpenses, currency, true)}</strong><span>au total</span></div></div><div className="category-legend">{categoryData.slice(0, 5).map((item) => <div key={item.name}><span><i style={{ background: chartColors[categories.indexOf(item.name as Category)] }} />{item.name}</span><strong>{formatMoney(item.value, currency)}</strong></div>)}</div></> : <EmptyState title="Pas encore de dépenses" description="Tes statistiques apparaîtront ici au fil du mois." />}</section>
      <section className="panel savings-chart-panel"><div className="panel-heading"><div><h2>Évolution de ton épargne</h2><p>La différence entre tes revenus et dépenses</p></div></div><div className="stats-savings-chart"><ResponsiveContainer width="100%" height="100%"><AreaChart data={monthData} margin={{ top: 10, right: 12, left: -12, bottom: 2 }}><defs><linearGradient id="savingsFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#16a879" stopOpacity={0.18} /><stop offset="100%" stopColor="#16a879" stopOpacity={0} /></linearGradient></defs><CartesianGrid strokeDasharray="3 5" vertical={false} stroke="var(--chart-grid)" /><XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} dy={8} /><YAxis axisLine={false} tickLine={false} tick={{ fill: 'var(--muted)', fontSize: 11 }} /><Tooltip content={<ChartTooltip currency={currency} />} /><Area type="monotone" dataKey="Épargne" stroke="#16a879" strokeWidth={2.5} fill="url(#savingsFill)" activeDot={{ r: 4 }} /></AreaChart></ResponsiveContainer></div><div className="history-list">{monthData.map((month) => <div key={month.name + month.month.getFullYear()}><span>{monthName(month.month, { month: 'long', year: 'numeric' })}</span><strong className={month.Épargne >= 0 ? 'positive-text' : 'negative-text'}>{month.Épargne >= 0 ? '+' : '−'}{formatMoney(Math.abs(month.Épargne), currency)}</strong></div>)}</div></section>
    </div>
  </>
}

function SettingsPage({ data, onChange, onExport, onReset, onToast }: { data: AppData; onChange: (data: AppData) => void; onExport: () => void; onReset: () => void; onToast: (toast: Toast) => void }) {
  const [profileName, setProfileName] = useState(data.settings.profileName)
  const [saved, setSaved] = useState(true)
  const updateSettings = (settings: AppData['settings']) => onChange({ ...data, settings })
  const saveProfile = (event: FormEvent) => {
    event.preventDefault()
    const name = profileName.trim()
    if (!name) {
      onToast({ message: 'Le nom du profil ne peut pas être vide.', tone: 'error' })
      return
    }
    updateSettings({ ...data.settings, profileName: name })
    setSaved(true)
    onToast({ message: 'Ton profil a été mis à jour.', tone: 'success' })
  }
  return <>
    <PageHeading eyebrow="À TON IMAGE" title="Paramètres" description="Personnalise MoneyTrack selon tes préférences." />
    <div className="settings-layout">
      <div className="settings-main">
        <section className="panel settings-card"><div className="settings-card-heading"><span className="settings-icon"><span className="avatar settings-avatar">{data.settings.profileName.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span></span><div><h2>Mon profil</h2><p>Comment souhaites-tu être appelé·e ?</p></div></div><form onSubmit={saveProfile} className="profile-form"><label className="field-label" htmlFor="profile-name">Nom complet</label><div className="profile-input-row"><input id="profile-name" className="text-input" value={profileName} onChange={(event) => { setProfileName(event.target.value); setSaved(false) }} /><button type="submit" className="button-primary" disabled={saved}>{saved ? <><Check size={16} />Enregistré</> : 'Enregistrer'}</button></div></form></section>
        <section className="panel settings-card"><div className="settings-card-heading"><span className="settings-icon"><Wallet size={19} /></span><div><h2>Devise préférée</h2><p>Elle sera utilisée pour tous tes montants.</p></div></div><div className="currency-options">{(Object.keys(currencyLabels) as Currency[]).map((code) => <button type="button" key={code} onClick={() => updateSettings({ ...data.settings, currency: code })} className={`currency-option ${data.settings.currency === code ? 'currency-selected' : ''}`}><span className="currency-symbol">{code === 'EUR' ? '€' : code === 'USD' ? '$' : code === 'GBP' ? '£' : 'F'}</span><span><strong>{code}</strong><small>{currencyLabels[code]}</small></span>{data.settings.currency === code && <Check size={17} className="currency-check" />}</button>)}</div></section>
        <section className="panel settings-card"><div className="settings-card-heading"><span className="settings-icon">{data.settings.darkMode ? <Moon size={19} /> : <Sun size={19} />}</span><div><h2>Apparence</h2><p>Choisis l’ambiance qui te convient le mieux.</p></div></div><div className="theme-options"><button className={`theme-option ${!data.settings.darkMode ? 'theme-selected' : ''}`} type="button" onClick={() => updateSettings({ ...data.settings, darkMode: false })}><span className="theme-preview theme-light-preview"><i /><i /><i /></span><strong>Mode clair</strong>{!data.settings.darkMode && <Check size={16} />}</button><button className={`theme-option ${data.settings.darkMode ? 'theme-selected' : ''}`} type="button" onClick={() => updateSettings({ ...data.settings, darkMode: true })}><span className="theme-preview theme-dark-preview"><i /><i /><i /></span><strong>Mode sombre</strong>{data.settings.darkMode && <Check size={16} />}</button></div></section>
        <section className="panel settings-card data-card"><div className="settings-card-heading"><span className="settings-icon"><Download size={19} /></span><div><h2>Tes données</h2><p>Garde une copie ou recommence à zéro.</p></div></div><div className="data-action-row"><div><strong>Exporter les transactions</strong><span>Télécharge toutes tes transactions au format CSV.</span></div><button className="button-secondary" type="button" onClick={onExport}><Download size={16} />Exporter CSV</button></div><div className="data-action-row danger-action"><div><strong>Réinitialiser les données</strong><span>Supprime tes changements et restaure l’exemple MoneyTrack.</span></div><button className="button-danger" type="button" onClick={onReset}><Trash2 size={16} />Réinitialiser</button></div></section>
      </div>
      <aside className="settings-aside"><div className="privacy-card"><span className="privacy-symbol">🔒</span><h3>Tes données restent à toi.</h3><p>Pour le moment, toutes tes informations sont enregistrées uniquement sur cet appareil. Aucun compte bancaire n’est connecté.</p><div><Check size={14} />Pas de données bancaires demandées</div><div><Check size={14} />Pas de partage avec des tiers</div></div><div className="settings-help"><CircleHelp size={17} /><span>Besoin d’aide ?<small>MoneyTrack garde les choses simples et privées.</small></span></div></aside>
    </div>
  </>
}

function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="empty-state"><span className="empty-icon"><Wallet size={21} /></span><strong>{title}</strong><p>{description}</p>{action}</div>
}

function ModalShell({ title, description, onClose, children }: { title: string; description: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}><section className="modal-card" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><span className="eyebrow">MONEYTRACK</span><h2 id="modal-title">{title}</h2><p>{description}</p></div><button className="icon-button modal-close" type="button" aria-label="Fermer" onClick={onClose}><X size={19} /></button></div>{children}</section></div>
}

function TransactionModal({ transaction, onClose, onSave }: { transaction: Transaction | null; onClose: () => void; onSave: (transaction: Omit<Transaction, 'id'>) => void }) {
  const today = useToday()
  const [type, setType] = useState<TransactionType>(transaction?.type ?? 'expense')
  const [description, setDescription] = useState(transaction?.description ?? '')
  const [amount, setAmount] = useState(transaction?.amount.toString() ?? '')
  const [category, setCategory] = useState<Category>(transaction?.category ?? 'Alimentation')
  const [date, setDate] = useState(transaction?.date ?? today.toISOString().slice(0, 10))
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const parsedAmount = Number(amount.replace(',', '.'))
    if (!description.trim() || !date || !Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Renseigne une description, une date et un montant supérieur à zéro.')
      return
    }
    onSave({ type, description: description.trim(), amount: parsedAmount, category, date })
  }
  return <ModalShell title={transaction ? 'Modifier la transaction' : 'Nouvelle transaction'} description="Chaque petit mouvement compte." onClose={onClose}><form className="modal-form" onSubmit={submit}>
    <div className="type-toggle"><button type="button" className={type === 'expense' ? 'type-active expense-active' : ''} onClick={() => setType('expense')}><ArrowUpRight size={16} />Dépense</button><button type="button" className={type === 'income' ? 'type-active income-active' : ''} onClick={() => setType('income')}><ArrowDownRight size={16} />Revenu</button></div>
    <label className="field-label" htmlFor="transaction-description">Description</label><input id="transaction-description" className="text-input" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="Ex. Courses du marché" maxLength={80} autoFocus />
    <div className="form-row"><div><label className="field-label" htmlFor="transaction-amount">Montant</label><div className="input-with-symbol"><input id="transaction-amount" className="text-input" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="0,00" /><span>{type === 'income' ? '+' : '−'}</span></div></div><div><label className="field-label" htmlFor="transaction-date">Date</label><input id="transaction-date" className="text-input" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></div></div>
    <label className="field-label" htmlFor="transaction-category">Catégorie</label><div className="select-field"><select id="transaction-category" className="text-input" value={category} onChange={(event) => setCategory(event.target.value as Category)}>{categories.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={16} /></div>
    {error && <p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><button className="button-secondary" type="button" onClick={onClose}>Annuler</button><button className="button-primary" type="submit">{transaction ? 'Enregistrer les changements' : <><Plus size={16} />Ajouter la transaction</>}</button></div>
  </form></ModalShell>
}

function GoalModal({ goal, onClose, onSave }: { goal: Goal | null; onClose: () => void; onSave: (goal: Omit<Goal, 'id'>) => void }) {
  const [name, setName] = useState(goal?.name ?? '')
  const [target, setTarget] = useState(goal?.target.toString() ?? '')
  const [saved, setSaved] = useState(goal?.saved.toString() ?? '0')
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const targetAmount = Number(target.replace(',', '.'))
    const savedAmount = Number(saved.replace(',', '.'))
    if (!name.trim() || !Number.isFinite(targetAmount) || targetAmount <= 0 || !Number.isFinite(savedAmount) || savedAmount < 0 || savedAmount > targetAmount) {
      setError('Vérifie le nom et les montants. L’épargne doit être comprise entre 0 et le montant cible.')
      return
    }
    onSave({ name: name.trim(), target: targetAmount, saved: savedAmount })
  }
  return <ModalShell title={goal ? 'Modifier mon objectif' : 'Nouvel objectif'} description="Donne un nom et un montant à ton prochain projet." onClose={onClose}><form className="modal-form" onSubmit={submit}>
    <label className="field-label" htmlFor="goal-name">Nom de l’objectif</label><input id="goal-name" className="text-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex. Mon premier ordinateur" maxLength={60} autoFocus />
    <div className="form-row"><div><label className="field-label" htmlFor="goal-target">Montant cible</label><input id="goal-target" className="text-input" inputMode="decimal" value={target} onChange={(event) => setTarget(event.target.value)} placeholder="1 000" /></div><div><label className="field-label" htmlFor="goal-saved">Déjà économisé</label><input id="goal-saved" className="text-input" inputMode="decimal" value={saved} onChange={(event) => setSaved(event.target.value)} placeholder="0" /></div></div>
    {error && <p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><button className="button-secondary" type="button" onClick={onClose}>Annuler</button><button className="button-primary" type="submit">{goal ? 'Enregistrer' : <><Plus size={16} />Créer mon objectif</>}</button></div>
  </form></ModalShell>
}

function BudgetModal({ budget, budgets, onClose, onSave }: { budget: Budget | null; budgets: Budget[]; onClose: () => void; onSave: (budget: Omit<Budget, 'id'>) => void }) {
  const [category, setCategory] = useState<Category | 'global'>(budget?.category ?? 'global')
  const [amount, setAmount] = useState(budget?.amount.toString() ?? '')
  const [error, setError] = useState('')
  const submit = (event: FormEvent) => {
    event.preventDefault()
    const parsedAmount = Number(amount.replace(',', '.'))
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError('Indique un montant de budget supérieur à zéro.')
      return
    }
    if (budgets.some((item) => item.category === category && item.id !== budget?.id)) {
      setError('Un budget existe déjà pour cette catégorie. Tu peux le modifier depuis la liste.')
      return
    }
    onSave({ category, amount: parsedAmount })
  }
  return <ModalShell title={budget ? 'Modifier le budget' : 'Créer un budget'} description="Fixe un repère mensuel qui te ressemble." onClose={onClose}><form className="modal-form" onSubmit={submit}>
    <label className="field-label" htmlFor="budget-category">Type de budget</label><div className="select-field"><select id="budget-category" className="text-input" value={category} onChange={(event) => setCategory(event.target.value as Category | 'global')}><option value="global">Budget global</option>{categories.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown size={16} /></div>
    <label className="field-label" htmlFor="budget-amount">Montant mensuel</label><input id="budget-amount" className="text-input" inputMode="decimal" value={amount} onChange={(event) => setAmount(event.target.value)} placeholder="Ex. 300" autoFocus />
    {error && <p className="form-error" role="alert">{error}</p>}<div className="modal-actions"><button className="button-secondary" type="button" onClick={onClose}>Annuler</button><button className="button-primary" type="submit">{budget ? 'Enregistrer' : <><Plus size={16} />Créer le budget</>}</button></div>
  </form></ModalShell>
}

export default App
