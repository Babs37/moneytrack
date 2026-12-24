import type { AppData, Transaction } from './types'

const dateAt = (monthsAgo: number, day: number) => {
  const date = new Date()
  date.setDate(1)
  date.setMonth(date.getMonth() - monthsAgo)
  date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()))
  return date.toISOString().slice(0, 10)
}

const demoTransactions: Transaction[] = [
  { id: 'demo-1', type: 'income', category: 'Autres', description: 'Argent de poche', amount: 150, date: dateAt(0, 2) },
  { id: 'demo-2', type: 'expense', category: 'Alimentation', description: 'Courses du marché', amount: 32.5, date: dateAt(0, 3) },
  { id: 'demo-3', type: 'expense', category: 'Transport', description: 'Pass mensuel', amount: 28, date: dateAt(0, 5) },
  { id: 'demo-4', type: 'income', category: 'Études', description: 'Cours particuliers', amount: 85, date: dateAt(0, 7) },
  { id: 'demo-5', type: 'expense', category: 'Loisirs', description: 'Cinéma avec les amis', amount: 18, date: dateAt(0, 9) },
  { id: 'demo-6', type: 'expense', category: 'Abonnements', description: 'Musique en ligne', amount: 9.99, date: dateAt(0, 11) },
  { id: 'demo-7', type: 'income', category: 'Autres', description: 'Petit job du week-end', amount: 120, date: dateAt(1, 4) },
  { id: 'demo-8', type: 'expense', category: 'Études', description: 'Manuels scolaires', amount: 42, date: dateAt(1, 8) },
  { id: 'demo-9', type: 'expense', category: 'Vêtements', description: 'Pull en coton', amount: 36, date: dateAt(1, 12) },
  { id: 'demo-10', type: 'income', category: 'Autres', description: 'Argent de poche', amount: 150, date: dateAt(2, 2) },
  { id: 'demo-11', type: 'expense', category: 'Alimentation', description: 'Déjeuner', amount: 14.5, date: dateAt(2, 6) },
  { id: 'demo-12', type: 'expense', category: 'Santé', description: 'Pharmacie', amount: 12, date: dateAt(2, 14) },
  { id: 'demo-13', type: 'income', category: 'Études', description: 'Cours particuliers', amount: 70, date: dateAt(3, 3) },
  { id: 'demo-14', type: 'expense', category: 'Loisirs', description: 'Sortie au musée', amount: 16, date: dateAt(3, 10) },
  { id: 'demo-15', type: 'income', category: 'Autres', description: 'Petit job du week-end', amount: 110, date: dateAt(4, 4) },
  { id: 'demo-16', type: 'expense', category: 'Transport', description: 'Billets de train', amount: 24, date: dateAt(4, 9) },
]

export const initialData: AppData = {
  transactions: demoTransactions,
  goals: [
    { id: 'goal-1', name: 'Mon nouvel ordinateur', target: 1200, saved: 680 },
    { id: 'goal-2', name: 'Escapade à Lisbonne', target: 650, saved: 310 },
    { id: 'goal-3', name: 'Mon fonds de secours', target: 500, saved: 175 },
  ],
  budgets: [
    { id: 'budget-1', category: 'global', amount: 450 },
    { id: 'budget-2', category: 'Alimentation', amount: 120 },
    { id: 'budget-3', category: 'Loisirs', amount: 70 },
    { id: 'budget-4', category: 'Transport', amount: 55 },
  ],
  settings: { currency: 'EUR', darkMode: false, profileName: 'Camille Martin' },
}
