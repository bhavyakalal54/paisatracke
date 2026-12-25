# PaisaTrack
Needs Node 20+ and MongoDB (local or Atlas).

    cp .env.example .env      # set JWT_SECRET and MONGO_URI
    npm install
    npm run dev               # open http://localhost:5173

Production: `npm run build`, then run `npm start` with NODE_ENV=production behind HTTPS.

Done: sign up/in/out, accounts (add), income/expense/transfer (add, edit, delete, search), monthly summary.
Not yet: budgets, savings goals, bills, reports/exports, notifications, settings, password reset, tests.
