import { db } from '../lib/firebase';
import { collection, query, where, getDocs, updateDoc, addDoc, doc } from 'firebase/firestore';
import { DBTransaction, DBFinancialScore } from '../lib/types';

export interface ScoreBreakdown {
  score: number;
  savingsRateScore: number;
  investmentScore: number;
  disciplineScore: number;
  stabilityScore: number;
  savingsRate: number;
  totalInvested: number;
  discretionaryVariance: number;
}

export function calculateFinancialHealthScore(transactions: DBTransaction[]): ScoreBreakdown {
  if (transactions.length === 0) {
    return {
      score: 50,
      savingsRateScore: 15,
      investmentScore: 10,
      disciplineScore: 15,
      stabilityScore: 10,
      savingsRate: 0,
      totalInvested: 0,
      discretionaryVariance: 0
    };
  }

  // Group by month to calculate MoM averages
  const monthlyTotals: { [month: string]: { income: number; expenses: number; discretionary: number; investments: number } } = {};
  
  transactions.forEach(t => {
    const month = t.date.substring(0, 7); // YYYY-MM
    if (!monthlyTotals[month]) {
      monthlyTotals[month] = { income: 0, expenses: 0, discretionary: 0, investments: 0 };
    }

    if (t.type === 'credit') {
      if (t.category === 'Salary') {
        monthlyTotals[month].income += t.amount;
      }
    } else {
      monthlyTotals[month].expenses += t.amount;
      
      if (t.category === 'Investments') {
        monthlyTotals[month].investments += t.amount;
      }
      
      if (['Food', 'Shopping', 'Travel', 'Entertainment'].includes(t.category)) {
        monthlyTotals[month].discretionary += t.amount;
      }
    }
  });

  const months = Object.keys(monthlyTotals);

  // 1. Savings Rate Score (Max 30 points)
  // Calculate average savings rate across 12 months
  let totalIncome = 0;
  let totalExpenses = 0;
  transactions.forEach(t => {
    if (t.type === 'credit') totalIncome += t.amount;
    else totalExpenses += t.amount;
  });

  const averageSavings = totalIncome - totalExpenses;
  const savingsRate = totalIncome > 0 ? (averageSavings / totalIncome) * 100 : 0;
  
  let savingsRateScore = 0;
  if (savingsRate >= 25) {
    savingsRateScore = 30;
  } else if (savingsRate > 0) {
    savingsRateScore = Math.round((savingsRate / 25) * 30);
  }

  // 2. Investment Activity Score (Max 25 points)
  // Check investment volume relative to income
  const totalInvested = transactions
    .filter(t => t.category === 'Investments' && t.type === 'debit')
    .reduce((sum, t) => sum + t.amount, 0);

  const investmentRatio = totalIncome > 0 ? (totalInvested / totalIncome) * 100 : 0;
  
  let investmentScore = 0;
  if (investmentRatio >= 15) {
    investmentScore = 25;
  } else if (investmentRatio > 0) {
    investmentScore = 8 + Math.round((investmentRatio / 15) * 17);
  }

  // 3. Payment Discipline Score (Max 25 points)
  // Check if utility bills & rents are paid each month
  let missedPayments = 0;
  months.forEach(m => {
    // If a month has salary but rent was not paid, flag it
    const rentPaid = transactions.some(t => t.date.substring(0, 7) === m && t.category === 'Rent');
    const utilitiesPaid = transactions.some(t => t.date.substring(0, 7) === m && t.category === 'Utilities');
    if (!rentPaid) missedPayments++;
    if (!utilitiesPaid) missedPayments++;
  });

  const disciplineScore = Math.max(0, 25 - missedPayments * 3);

  // 4. Spending Stability Score (Max 20 points)
  // Assess variance in monthly discretionary spending
  const discretionarySpends = months.map(m => monthlyTotals[m].discretionary);
  const meanDiscretionary = discretionarySpends.reduce((a, b) => a + b, 0) / (discretionarySpends.length || 1);
  
  // Standard Deviation
  const variance = discretionarySpends.reduce((sum, val) => sum + Math.pow(val - meanDiscretionary, 2), 0) / (discretionarySpends.length || 1);
  const stdDev = Math.sqrt(variance);
  const coeffOfVar = meanDiscretionary > 0 ? (stdDev / meanDiscretionary) * 100 : 0;

  let stabilityScore = 5;
  if (coeffOfVar < 15) {
    stabilityScore = 20;
  } else if (coeffOfVar < 30) {
    stabilityScore = 15;
  } else if (coeffOfVar < 50) {
    stabilityScore = 10;
  }

  const score = savingsRateScore + investmentScore + disciplineScore + stabilityScore;

  return {
    score: Math.min(100, Math.max(0, score)),
    savingsRateScore,
    investmentScore,
    disciplineScore,
    stabilityScore,
    savingsRate,
    totalInvested,
    discretionaryVariance: coeffOfVar
  };
}

export async function runFinancialHealthEngine(userId: string, transactions: DBTransaction[]): Promise<DBFinancialScore> {
  const breakdown = calculateFinancialHealthScore(transactions);
  
  const scoreData = {
    user_id: userId,
    score: breakdown.score,
    savings_rate_score: breakdown.savingsRateScore,
    investment_score: breakdown.investmentScore,
    discipline_score: breakdown.disciplineScore,
    stability_score: breakdown.stabilityScore
  };

  // Check if score exists for user, if so update it, otherwise insert it
  const scoreCol = collection(db, 'financial_scores');
  const q = query(scoreCol, where('user_id', '==', userId));
  const snap = await getDocs(q);

  const scoreDataWithTime = {
    ...scoreData,
    created_at: new Date().toISOString()
  };

  let existingDoc = null;
  if (!snap.empty) {
    const sortedDocs = snap.docs.slice().sort((a, b) => {
      const aTime = new Date(a.data().created_at || 0).getTime();
      const bTime = new Date(b.data().created_at || 0).getTime();
      return bTime - aTime;
    });
    existingDoc = sortedDocs[0];
  }

  if (existingDoc) {
    const docRef = doc(db, 'financial_scores', existingDoc.id);
    await updateDoc(docRef, scoreData);
    return {
      id: existingDoc.id,
      ...scoreDataWithTime
    } as DBFinancialScore;
  } else {
    const docRef = await addDoc(collection(db, 'financial_scores'), scoreDataWithTime);
    return {
      id: docRef.id,
      ...scoreDataWithTime
    } as DBFinancialScore;
  }
}
