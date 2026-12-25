import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };
const ref = (r) => ({ type: Schema.Types.ObjectId, ref: r });
export const User = model('User', new Schema({ name: String, email: { type: String, unique: true, lowercase: true }, passwordHash: String }, opts));
export const Account = model('Account', new Schema({ userId: { ...ref('User'), index: true }, name: String, type: String, openingBalance: Number }, opts));
// All money is integer paise. Balances are derived, never stored, so they cannot drift.
export const Transaction = model('Transaction', new Schema({
  userId: ref('User'), accountId: ref('Account'), toAccountId: ref('Account'),
  type: String, title: String, amount: Number, category: String, paymentMethod: String, date: Date, description: String,
}, opts).index({ userId: 1, date: -1 }));
