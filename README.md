# SpendLog 💸

I needed one app that does two things — track my expenses properly, and also remember who owes me money (and who I owe).

Most finance apps don't have the lend/borrow thing. Splitwise doesn't track your personal expenses. So I built SpendLog — a personal finance tracker with a people ledger built right into it.

---

## What it does

### Finance Tracker
- Log income and expense transactions
- Categorize them (food, transport, bills, subscriptions, etc.)

### People & Ledger
- Create profiles for people (friends, family, anyone)
- Mark any transaction as **Lend** or **Borrow** → links it to a person's profile
- **Split a transaction** — e.g. paid ₹20 for tea for two, split ₹10 as lend to Saswath
- Open any person's profile → full log + net balance (how much to give or receive)

### AI Summary (Gemini)
- Monthly spending breakdown by category
- Pending lend/borrow summary — who owes you, who you owe
- Ask in plain English — "How much does Rahul owe me?"

---

## Tech Stack

- **Frontend** — Next.js
- **Backend** — Flask (Python)
- **Database** — PostgreSQL
- **AI** — Gemini API

---

## Project Structure

```
spendlog/
├── backend/
│   ├── app.py                      # Flask entry point
│   ├── models/
│   │   ├── transaction.py          # Transaction class (Income / Expense)
│   │   ├── person.py               # Person profile class
│   │   └── lend_borrow.py          # LendBorrow class (linked to Transaction + Person)
│   ├── routes/
│   │   ├── transactions.py         # Transaction CRUD routes
│   │   ├── people.py               # People profile routes
│   │   └── ledger.py               # Ledger + split routes
│   ├── services/
│   │   └── gemini.py               # Gemini API — summary + natural language query
│   └── db/
│       └── connection.py           # PostgreSQL connection
├── frontend/
│   └── (Next.js app)
├── requirements.txt
└── README.md
```

---

## Core Flow

```
Log a transaction (₹20 — Tea — Expense)
  → Optionally split it → ₹10 tagged as Lend → linked to Rahul
    → Rahul's profile updates → net balance recalculated
      → Ask Gemini: "What does Rahul owe me?" → instant answer
```

---

## Setup (local)

```bash
# Clone the repo
git clone https://github.com/Starkkk24/SpendLog
cd spendlog

# Backend
cd backend
pip install -r requirements.txt

# Add your keys in .env
GEMINI_API_KEY=your_key_here
DATABASE_URL=your_postgresql_url

# Run Flask
python app.py

# Frontend
cd ../frontend
npm install
npm run dev
```

---

## Status

🚧 actively building — transaction logging + people profiles done, split and Gemini integration in progress.

---

## Why I built this

Built because every friend group has that one person who 'forgot' they owe you money.