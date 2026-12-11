# Bin Ehsan Building - Expense Management System

A modern, clean, and professional residential building expense management web application built with Next.js 14, TypeScript, and Tailwind CSS.

## Features

- **Dashboard Overview**: Summary cards showing total expenses, transactions, highest category, and monthly averages
- **Expense Visualization**: Interactive charts showing expense trends and category breakdowns
- **Expense Management**: Add and track building expenses with categories like electricity, water, gas, maintenance, etc.
- **Responsive Design**: Desktop-first design with full mobile support
- **Modern UI**: Professional, trustworthy look using shadcn/ui components

## Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **UI Components**: shadcn/ui + Radix UI primitives
- **Icons**: Lucide React

## Getting Started

### Prerequisites

- Node.js 18+ 
- npm or yarn
- A [Supabase](https://supabase.com) project

### Installation

1. Install dependencies:
```bash
npm install
```

2. Connect Supabase. Copy `.env.example` to `.env.local` and fill in the two
   values from the Supabase dashboard (Project Settings → API):
```
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon / publishable key>
```
   Never put the `service_role` key in this file. The app does not need it.

3. Create the database. In the Supabase dashboard open the SQL Editor and run
   the files in `supabase/migrations` in order:
   `0001_schema.sql`, `0002_rls_triggers.sql`, `0003_functions.sql`, `0004_seed.sql`.

4. Create the people who may sign in (Authentication → Users → Add user, with
   email and password), and turn off public sign-ups (Authentication → Sign In /
   Providers → "Allow new users to sign up"). Every signed-in user can see and
   change all buildings.

5. Run the development server (restart it after changing `.env.local`):
```bash
npm run dev
```

6. Open [http://localhost:3000](http://localhost:3000) in your browser and sign in.

## Project Structure

```
supabase/
└── migrations/            # Tables, security rules, functions and starting data
src/
├── middleware.ts          # Requires sign-in for every page and /api route
├── app/
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Dashboard page
│   ├── login/             # Sign-in page
│   ├── api/               # Backend routes (the only way the app reads or writes data)
│   └── globals.css        # Global styles
├── components/            # UI, by area (expenses, income, rental, settings, ...)
├── lib/
│   ├── api.ts             # Typed client for the /api routes
│   ├── supabase/          # Supabase clients (server and browser)
│   ├── server/            # Shared code for the API routes
│   ├── validation/        # Input checks for the API routes
│   └── utils.ts           # Utility functions
└── types/                 # Shapes shared by the API and the frontend
```

## Where the data lives

Nothing is hardcoded in the frontend. Buildings, payment methods, flat types,
expense types, income types, expenses, incomes, flats, rent payments and the
profit split are all rows in the database, and every total and chart is
calculated by the backend.

- Custom expense types and income types are added and removed in the app
  (Settings). Removing one keeps the entries already recorded under it.
- Buildings, payment methods, flat types and the built-in expense and income
  types are edited in the Supabase dashboard (Table Editor).
- Recording a rent payment creates the matching "Rental income" entry
  automatically. That entry is changed by changing the rent payment.

## Future Improvements

- [ ] Expense and income editing and deletion in the UI (the API supports both)
- [ ] Editing the profit split in the UI (the API supports it)
- [ ] Export to PDF/Excel
- [ ] Multi-language support (Urdu/English)
- [ ] Monthly reports and analytics
- [ ] Budget tracking and alerts

## License

Private - All rights reserved.


