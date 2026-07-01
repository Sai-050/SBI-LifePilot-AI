'use client';

import { useState, useEffect, useCallback } from 'react';
import { 
  DEMO_USER_ID, 
  fetchTransactions, 
  fetchGoals, 
  fetchLifeEvents, 
  fetchRecommendations, 
  fetchFinancialScores,
  fetchUserProfile
} from '../services/dbService';
import { DBTransaction, DBGoal, DBLifeEvent, DBRecommendation, DBFinancialScore, UserProfile } from '../lib/types';
import { auth } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';

export interface FinanceDataSummary {
  loading: boolean;
  error: string | null;
  userProfile: UserProfile | null;
  balance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsRate: number;
  healthScore: number;
  scoreBreakdown: DBFinancialScore | null;
  transactions: DBTransaction[];
  goals: DBGoal[];
  lifeEvents: DBLifeEvent[];
  recommendations: DBRecommendation[];
  monthlyTrends: { name: string; Income: number; Expenses: number; Savings: number }[];
  categoryBreakdown: { category: string; amount: number; percentage: number }[];
  refetch: () => void;
}

export function useFinanceData(): FinanceDataSummary {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  
  const [balance, setBalance] = useState(1500000);
  const [monthlyIncome, setMonthlyIncome] = useState(0);
  const [monthlyExpenses, setMonthlyExpenses] = useState(0);
  const [savingsRate, setSavingsRate] = useState(0);
  const [healthScore, setHealthScore] = useState(50);
  const [scoreBreakdown, setScoreBreakdown] = useState<DBFinancialScore | null>(null);
  
  const [transactions, setTransactions] = useState<DBTransaction[]>([]);
  const [goals, setGoals] = useState<DBGoal[]>([]);
  const [lifeEvents, setLifeEvents] = useState<DBLifeEvent[]>([]);
  const [recommendations, setRecommendations] = useState<DBRecommendation[]>([]);
  
  const [monthlyTrends, setMonthlyTrends] = useState<{ name: string; Income: number; Expenses: number; Savings: number }[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<{ category: string; amount: number; percentage: number }[]>([]);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const currentUser = auth.currentUser;
      
      let userId = DEMO_USER_ID;
      let profile: UserProfile | null = null;

      if (currentUser) {
        userId = currentUser.uid;
        profile = await fetchUserProfile(userId);
        if (!profile) {
          profile = {
            id: userId,
            email: currentUser.email || '',
            full_name: currentUser.displayName || 'Valued Customer'
          };
        }
      } else {
        profile = {
          id: DEMO_USER_ID,
          email: 'aditya@demo.sbi.co.in',
          full_name: 'Aditya Sharma'
        };
      }

      setUserProfile(profile);

      // Fetch everything in parallel
      const [txList, goalList, eventList, recList, scoreItem] = await Promise.all([
        fetchTransactions(userId),
        fetchGoals(userId),
        fetchLifeEvents(userId),
        fetchRecommendations(userId),
        fetchFinancialScores(userId)
      ]);


      setTransactions(txList);
      setGoals(goalList);
      setLifeEvents(eventList);
      setRecommendations(recList);
      setScoreBreakdown(scoreItem);

      if (scoreItem) {
        setHealthScore(scoreItem.score);
      }

      // Perform calculations and summaries on fetched data
      const baseBalance = 1500000;
      const totalCredits = txList.filter(t => t.type === 'credit').reduce((sum, t) => sum + t.amount, 0);
      const totalDebits = txList.filter(t => t.type === 'debit').reduce((sum, t) => sum + t.amount, 0);
      setBalance(baseBalance + totalCredits - totalDebits);

      // Group transactions by month for trend calculations
      const monthlySummary: { [month: string]: { income: number; expenses: number; savings: number; discretionary: number } } = {};
      const categorySummary: { [cat: string]: number } = {};
      let totalExpenseSum = 0;

      txList.forEach(t => {
        const dateObj = new Date(t.date);
        const monthName = dateObj.toLocaleString('default', { month: 'short' });
        const year = dateObj.getFullYear();
        const monthKey = `${monthName} ${year}`;

        if (!monthlySummary[monthKey]) {
          monthlySummary[monthKey] = { income: 0, expenses: 0, savings: 0, discretionary: 0 };
        }

        if (t.type === 'credit') {
          monthlySummary[monthKey].income += t.amount;
        } else {
          monthlySummary[monthKey].expenses += t.amount;
          totalExpenseSum += t.amount;
          categorySummary[t.category] = (categorySummary[t.category] || 0) + t.amount;
        }
      });

      // Income / Expense Averages (based on last 3 months if available, otherwise total average)
      const sortedKeys = Object.keys(monthlySummary).sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
      const last3Months = sortedKeys.slice(-3);
      
      let incomeSum = 0;
      let expenseSum = 0;
      
      if (last3Months.length > 0) {
        last3Months.forEach(m => {
          incomeSum += monthlySummary[m].income;
          expenseSum += monthlySummary[m].expenses;
        });
        setMonthlyIncome(incomeSum / last3Months.length);
        setMonthlyExpenses(expenseSum / last3Months.length);
      } else {
        setMonthlyIncome(0);
        setMonthlyExpenses(0);
      }

      // Savings Rate calculation
      const avgInc = last3Months.length > 0 ? incomeSum / last3Months.length : 0;
      const avgExp = last3Months.length > 0 ? expenseSum / last3Months.length : 0;
      const rate = avgInc > 0 ? ((avgInc - avgExp) / avgInc) * 100 : 0;
      setSavingsRate(Math.max(0, rate));

      // Category breakdown
      const breakdown = Object.keys(categorySummary)
        .map(cat => ({
          category: cat,
          amount: categorySummary[cat],
          percentage: totalExpenseSum > 0 ? Math.round((categorySummary[cat] / totalExpenseSum) * 100) : 0
        }))
        .sort((a, b) => b.amount - a.amount);
      setCategoryBreakdown(breakdown);

      // Monthly trends mapped to chart array
      const trends = sortedKeys.map(key => {
        const inc = monthlySummary[key].income;
        const exp = monthlySummary[key].expenses;
        return {
          name: key,
          Income: inc,
          Expenses: exp,
          Savings: Math.max(0, inc - exp)
        };
      });
      setMonthlyTrends(trends);

    } catch (e) {
      console.error('Error loading finance summary from Firebase Firestore:', e);
      setError('Could not connect to Firebase Firestore database. Seeding state or environment settings may be incorrect.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Subscribe to auth changes to reload data automatically
    const unsubscribe = onAuthStateChanged(auth, () => {
      loadAllData();
    });

    return () => {
      unsubscribe();
    };
  }, [loadAllData]);

  return {
    loading,
    error,
    userProfile,
    balance,
    monthlyIncome,
    monthlyExpenses,
    savingsRate,
    healthScore,
    scoreBreakdown,
    transactions,
    goals,
    lifeEvents,
    recommendations,
    monthlyTrends,
    categoryBreakdown,
    refetch: loadAllData
  };
}
export default useFinanceData;
