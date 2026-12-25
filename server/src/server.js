import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import mongoose from 'mongoose';
import helmet from 'helmet';
import cookies from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User, Account, Transaction } from './models.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
dotenv.config({ path: path.join(root, '.env') });
const { MONGO_URI, JWT_SECRET, PORT = 4000, NODE_ENV, CLIENT_ORIGIN } = process.env;
if (!MONGO_URI || !JWT_SECRET || JWT_SECRET.length < 32) throw new Error('Set MONGO_URI and a 32+ character JWT_SECRET in .env');

const app = express();
app.set('trust proxy', 1);
if (CLIENT_ORIGIN) {
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin === CLIENT_ORIGIN) {
      res.setHeader('Access-Control-Allow-Origin', CLIENT_ORIGIN);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader('Vary', 'Origin');
    }
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
}
app.use(helmet(), express.json({ limit: '50kb' }), cookies());
const wrap = (fn) => (req, res, next) => fn(req, res).catch(next);
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };
const money = z.string().regex(/^\d{1,10}(\.\d{1,2})?$/, 'Enter a valid amount').transform((v) => Math.round(Number(v) * 100));
const id = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');

function signIn(res, user) {
  const crossSite = Boolean(CLIENT_ORIGIN && NODE_ENV === 'production');
  res.cookie('token', jwt.sign({ sub: user.id }, JWT_SECRET, { expiresIn: '1d' }), {
    httpOnly: true,
    sameSite: crossSite ? 'none' : 'strict',
    secure: NODE_ENV === 'production',
    maxAge: 864e5,
  });
  res.json({ name: user.name, email: user.email });
}
const creds = z.object({ email: z.string().email().toLowerCase(), password: z.string().min(8, 'Password needs 8+ characters').max(72) });
app.use('/api/auth', rateLimit({ windowMs: 15 * 60e3, limit: 100 }));
app.post('/api/auth/register', wrap(async (req, res) => {
  const { name, email, password } = creds.extend({ name: z.string().trim().min(2).max(60) }).parse(req.body);
  if (await User.exists({ email })) fail(409, 'That email is already registered');
  const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12) });
  await Account.create({ userId: user.id, name: 'Cash', type: 'Cash Wallet', openingBalance: 0 });
  signIn(res, user);
}));
app.post('/api/auth/login', wrap(async (req, res) => {
  const { email, password } = creds.parse(req.body);
  const user = await User.findOne({ email });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) fail(401, 'Email or password is incorrect');
  signIn(res, user);
}));
app.post('/api/auth/logout', (req, res) => res.clearCookie('token').json({}));

app.use('/api', (req, res, next) => {
  try { req.userId = jwt.verify(req.cookies.token, JWT_SECRET).sub; next(); }
  catch { res.status(401).json({ message: 'Please sign in' }); }
});
app.get('/api/auth/me', wrap(async (req, res) => {
  const u = await User.findById(req.userId) || fail(401, 'Please sign in');
  res.json({ name: u.name, email: u.email });
}));

app.get('/api/accounts', wrap(async (req, res) => {
  const userId = req.userId;
  const [accounts, txns] = await Promise.all([Account.find({ userId }).lean(), Transaction.find({ userId }, 'type amount accountId toAccountId').lean()]);
  const bal = Object.fromEntries(accounts.map((a) => [a._id, a.openingBalance]));
  for (const t of txns) {
    bal[t.accountId] += t.type === 'income' ? t.amount : -t.amount;
    if (t.type === 'transfer') bal[t.toAccountId] += t.amount;
  }
  res.json(accounts.map((a) => ({ ...a, balance: bal[a._id] })));
}));
app.post('/api/accounts', wrap(async (req, res) => {
  const b = z.object({ name: z.string().trim().min(1).max(40), type: z.enum(['Cash Wallet', 'Savings Account', 'Current Account', 'Credit Card', 'Other']), openingBalance: money }).parse(req.body);
  res.status(201).json(await Account.create({ ...b, userId: req.userId }));
}));

const txn = z.object({
  type: z.enum(['income', 'expense', 'transfer']), title: z.string().trim().min(1).max(80),
  amount: money.refine((n) => n > 0, 'Amount must be above zero'), category: z.string().min(1).max(40),
  paymentMethod: z.enum(['Cash', 'UPI', 'Debit Card', 'Credit Card', 'Bank Transfer', 'Other']),
  date: z.string().date(), accountId: id, toAccountId: id.optional(), description: z.string().max(300).optional(),
});
async function checked(req) {
  const b = txn.parse(req.body);
  if (b.type !== 'transfer') b.toAccountId = null;
  else if (!b.toAccountId || b.toAccountId === b.accountId) fail(400, 'Choose two different accounts');
  const ids = [b.accountId, b.toAccountId].filter(Boolean);
  if ((await Account.countDocuments({ _id: { $in: ids }, userId: req.userId })) !== ids.length) fail(404, 'Account not found');
  return b;
}
app.get('/api/transactions', wrap(async (req, res) => {
  const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).parse(req.query.month);
  const from = new Date(`${month}-01`), to = new Date(from);
  to.setUTCMonth(to.getUTCMonth() + 1);
  res.json(await Transaction.find({ userId: req.userId, date: { $gte: from, $lt: to } }).sort({ date: -1, createdAt: -1 }));
}));
app.post('/api/transactions', wrap(async (req, res) => res.status(201).json(await Transaction.create({ ...(await checked(req)), userId: req.userId }))));
app.put('/api/transactions/:id', wrap(async (req, res) => {
  const doc = await Transaction.findOneAndUpdate({ _id: id.parse(req.params.id), userId: req.userId }, await checked(req), { new: true });
  res.json(doc || fail(404, 'Transaction not found'));
}));
app.delete('/api/transactions/:id', wrap(async (req, res) => {
  const doc = await Transaction.findOneAndDelete({ _id: id.parse(req.params.id), userId: req.userId });
  res.json(doc ? {} : fail(404, 'Transaction not found'));
}));

app.use('/api', (req, res) => res.status(404).json({ message: 'Not found' }));
app.use(express.static(path.join(root, 'client/dist')));
app.get('*', (req, res) => res.sendFile(path.join(root, 'client/dist/index.html')));
app.use((err, req, res, next) => {
  const status = err instanceof z.ZodError ? 400 : err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ message: err instanceof z.ZodError ? err.issues[0].message : status === 500 ? 'Something went wrong' : err.message });
});
await mongoose.connect(MONGO_URI);
app.listen(PORT, () => console.log(`API on http://localhost:${PORT}`));
