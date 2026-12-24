export const categories = [
  'Alimentation',
  'Transport',
  'Loisirs',
  'Vêtements',
  'Études',
  'Santé',
  'Abonnements',
  'Autres',
] as const

export type Category = (typeof categories)[number]
export type TransactionType = 'income' | 'expense'
export type Currency = 'EUR' | 'USD' | 'GBP' | 'XOF'

export interface Transaction {
  id: string
  type: TransactionType
  category: Category
  description: string
  amount: number
  date: string
}

export interface Goal {
  id: string
  name: string
  target: number
  saved: number
}

export interface Budget {
  id: string
  category: Category | 'global'
  amount: number
}

export interface Settings {
  currency: Currency
  darkMode: boolean
  profileName: string
}

export interface AppData {
  transactions: Transaction[]
  goals: Goal[]
  budgets: Budget[]
  settings: Settings
}
