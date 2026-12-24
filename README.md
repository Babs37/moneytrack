# MoneyTrack

MoneyTrack est une application de suivi budgétaire en français, construite avec React, TypeScript, Vite et Tailwind CSS. Les transactions, objectifs, budgets et préférences sont enregistrés dans le stockage local du navigateur. Aucun compte bancaire n’est connecté et aucune donnée n’est envoyée à un serveur.

## Lancer le projet

Prérequis : Node.js 20.19+ ou 22.12+.

```bash
npm install
npm run dev
```

Ouvre l’adresse locale indiquée par Vite. Pour vérifier la version de production :

```bash
npm run build
npm run preview
```

## Fonctionnalités

- Tableau de bord avec soldes calculés, graphiques, transactions récentes et objectifs.
- Ajout, modification, suppression et filtrage des transactions.
- Création et suivi d’objectifs d’épargne.
- Budgets mensuels globaux et par catégorie avec indicateur à partir de 80 %.
- Statistiques sur les six derniers mois et répartition des dépenses.
- Devise (EUR, USD, GBP ou FCFA), thème clair/sombre, profil, export CSV et restauration des données de démonstration.
- Mise en page adaptée aux écrans mobiles et de bureau.

Les données de démonstration se chargent au premier lancement. « Réinitialiser les données » dans les paramètres restaure cet exemple sur l’appareil.

## Organisation

- `src/App.tsx` : navigation, vues, formulaires et interactions.
- `src/data.ts` : jeu de données de démonstration.
- `src/types.ts` : types de domaine partagés.
- `src/App.css` et `src/index.css` : composants visuels, responsive et thème.
- `vite.config.ts` : configuration Vite et intégration Tailwind CSS.

L’accès aux données est isolé derrière le stockage local pour permettre de le remplacer ultérieurement par une API ou une base de données.
