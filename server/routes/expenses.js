import express from 'express';
import { db } from '../db.js';
import { authenticate, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// List expenses (Admin only)
router.get('/', authenticate, requireAdmin, (req, res) => {
  const { startDate, endDate, category } = req.query;

  let list = [...db.data.expenses];

  if (startDate) list = list.filter(e => e.date >= startDate);
  if (endDate) list = list.filter(e => e.date <= endDate);
  if (category && category !== 'all') list = list.filter(e => e.category === category);

  list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const totalExpenses = list.reduce((sum, e) => sum + e.amount, 0);

  res.json({
    expenses: list,
    totalExpenses
  });
});

// Add expense (Admin only)
router.post('/', authenticate, requireAdmin, (req, res) => {
  const { title, category, amount, date, note = '' } = req.body;

  if (!title || title.trim().length === 0) {
    return res.status(400).json({ error: 'Expense title is required' });
  }

  const numericAmount = Number(amount);
  if (isNaN(numericAmount) || numericAmount <= 0) {
    return res.status(400).json({ error: 'Valid positive expense amount is required' });
  }

  const existingCount = db.data.expenses.length;
  const newId = `exp-${String(existingCount + 1).padStart(2, '0')}`;
  const now = new Date();
  const dateStr = date || now.toISOString().split('T')[0];

  const newExpense = {
    id: newId,
    title: title.trim(),
    category: category || 'Other',
    amount: numericAmount,
    date: dateStr,
    note: note.trim(),
    createdBy: req.user.name,
    createdAt: now.toISOString()
  };

  db.data.expenses.push(newExpense);
  db.save();

  res.status(201).json({ expense: newExpense, message: 'Expense recorded successfully' });
});

// Edit expense (Admin only)
router.put('/:id', authenticate, requireAdmin, (req, res) => {
  const expense = db.data.expenses.find(e => e.id === req.params.id);
  if (!expense) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  const { title, category, amount, date, note } = req.body;

  if (title !== undefined) expense.title = title.trim();
  if (category !== undefined) expense.category = category;
  if (amount !== undefined) {
    const num = Number(amount);
    if (isNaN(num) || num <= 0) return res.status(400).json({ error: 'Valid amount required' });
    expense.amount = num;
  }
  if (date !== undefined) expense.date = date;
  if (note !== undefined) expense.note = note.trim();

  db.save();

  res.json({ expense, message: 'Expense updated successfully' });
});

// Delete expense (Admin only)
router.delete('/:id', authenticate, requireAdmin, (req, res) => {
  const index = db.data.expenses.findIndex(e => e.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ error: 'Expense not found' });
  }

  const removed = db.data.expenses.splice(index, 1)[0];
  db.save();

  res.json({ expense: removed, message: 'Expense record deleted' });
});

export default router;
