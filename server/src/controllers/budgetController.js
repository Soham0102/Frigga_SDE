import {
  checkAffordability,
  copyPreviousBudget,
  getBudgetOverview,
  saveBudget,
  transferBudget,
} from '../services/budgetService.js';

/** Every change answers with the recalculated budget, so the client never shows old numbers. */
async function sendOverview(req, res) {
  const { today } = req.valid.query;
  res.json(await getBudgetOverview(req.user._id, req.valid.params.month, today));
}

export const getBudget = sendOverview;

export async function putBudget(req, res) {
  await saveBudget(req.user._id, req.valid.params.month, req.valid.body.allocations);
  await sendOverview(req, res);
}

export async function copyBudget(req, res) {
  await copyPreviousBudget(req.user._id, req.valid.params.month);
  await sendOverview(req, res);
}

export async function moveBudget(req, res) {
  const { month } = req.valid.params;
  const { today } = req.valid.query;
  await transferBudget(req.user._id, month, { ...req.valid.body, today });
  await sendOverview(req, res);
}

export async function checkPurchase(req, res) {
  res.json(await checkAffordability(req.user._id, req.valid.body));
}
