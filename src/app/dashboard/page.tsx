'use client';

import React from 'react';
import Sidebar from '@/components/sidebar';
import { useFinanceData } from '@/hooks/useFinanceData';
import Link from 'next/link';
import { 
  TrendingUp, 
  Wallet, 
  Calendar, 
  ArrowUpRight, 
  ArrowDownRight, 
  Percent,
  AlertCircle,
  ArrowRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar
} from 'recharts';

export default function Dashboard() {
  const {
    loading,
    error,
    userProfile,
    balance,
    monthlyIncome,
    monthlyExpenses,
    savingsRate,
    healthScore,
    transactions,
    monthlyTrends,
    categoryBreakdown
  } = useFinanceData();

  // Colors for Category Breakdown Pie Chart
  const COLORS = ['#00a4e4', '#0054a6', '#f1b317', '#10b981', '#a855f7', '#ef4444', '#f97316', '#64748b'];

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-12 h-12 rounded-full border-4 border-secondary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6 text-center">
        <div className="glass-card p-8 max-w-md border-red-500/30">
          <h2 className="text-xl font-bold text-red-400 mb-2">Connection Error</h2>
          <p className="text-xs text-slate-400 mb-4">{error}</p>
          <button onClick={() => window.location.reload()} className="px-4 py-2 bg-slate-800 text-white rounded-lg text-xs hover:bg-slate-700">
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  // Get first 5 transactions
  const recentTransactions = transactions.slice(0, 5);

  const getWellnessGrade = (score: number) => {
    if (score >= 85) return 'Excellent';
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Average';
    return 'Needs Improvement';
  };

  // Sum of total debits for center of pie chart
  const totalDebits = transactions
    .filter(t => t.type === 'debit')
    .reduce((sum, t) => sum + t.amount, 0);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row">
      {/* Navigation Sidebar */}
      <Sidebar wellnessScore={healthScore} userProfile={userProfile} />

      {/* Main Dashboard Panel */}
      <main className="flex-grow p-6 lg:p-8 space-y-6 overflow-y-auto max-w-7xl mx-auto w-full">
        
        {/* Top welcome row */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-wide">Financial Command Center</h1>
            <p className="text-sm text-slate-400">SBI Digital Wealth Management Portal</p>
          </div>
          <div className="flex items-center gap-2 bg-slate-900/60 border border-white/5 px-4 py-2 rounded-xl text-xs font-semibold text-slate-300">
            <Calendar className="w-4 h-4 text-secondary" />
            {new Date().toLocaleString('default', { month: 'long', year: 'numeric' })} Sandbox
          </div>
        </div>

        {/* Google User Details Pending Banner */}
        {userProfile && !userProfile.onboarded && (
          <div className="glass-card p-6 border-amber-500/20 bg-amber-500/5 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 glow-amber/5 animate-fadeIn">
            <div className="space-y-1 text-left">
              <h3 className="text-sm font-bold text-amber-400 tracking-wide flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                Additional Profile Information Required
              </h3>
              <p className="text-xs text-slate-400 leading-normal max-w-2xl">
                Welcome! Since you logged in with Google, we need your basic information (Date of Birth, Mobile, Occupation, City) and your financial profile parameters to seed your sandbox transaction database and enable LifePilot AI analytics.
              </p>
            </div>
            <Link 
              href="/profile" 
              className="px-4 py-2.5 rounded-xl font-bold bg-amber-500 text-slate-950 hover:bg-amber-400 text-xs shrink-0 flex items-center gap-1.5 transition-all shadow-[0_4px_12px_rgba(245,158,11,0.2)] hover:scale-[1.02]"
            >
              <span>Update User Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Metrics Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          
          {/* Account Balance */}
          <div className="glass-card p-5 border-white/5 flex flex-col justify-between h-32">
            <div className="flex justify-between items-start">
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">Available Balance</span>
              <div className="p-1.5 rounded-lg bg-secondary/10 border border-secondary/20 text-secondary">
                <Wallet className="w-4 h-4" />
              </div>
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-black text-white">₹{balance.toLocaleString('en-IN')}</h2>
              <span className="text-[10px] text-emerald-400 font-semibold flex items-center gap-1 mt-1">
                <TrendingUp className="w-3.5 h-3.5" /> +8.5% Net Assets
              </span>
            </div>
          </div>

          {/* Monthly Income */}
          <div className="glass-card p-5 border-white/5 flex flex-col justify-between h-32">
            <div className="flex justify-between items-start">
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">Average Income</span>
              <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <ArrowUpRight className="w-4 h-4" />
              </div>
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-black text-white">₹{Math.round(monthlyIncome).toLocaleString('en-IN')}</h2>
              <span className="text-[10px] text-secondary font-semibold mt-1 block">
                {userProfile?.monthlyIncome ? 'Based on profile income' : 'From transaction history'}
              </span>
            </div>
          </div>

          {/* Monthly Expenses */}
          <div className="glass-card p-5 border-white/5 flex flex-col justify-between h-32">
            <div className="flex justify-between items-start">
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">Average Expenses</span>
              <div className="p-1.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400">
                <ArrowDownRight className="w-4 h-4" />
              </div>
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-black text-white">₹{Math.round(monthlyExpenses).toLocaleString('en-IN')}</h2>
              <span className="text-[10px] text-slate-400 mt-1 block">
                {monthlyIncome > 0 ? `${Math.round((monthlyExpenses / monthlyIncome) * 100)}% of monthly income` : 'Avg monthly spend'}
              </span>
            </div>
          </div>

          {/* Savings Rate */}
          <div className="glass-card p-5 border-white/5 flex flex-col justify-between h-32">
            <div className="flex justify-between items-start">
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">Savings Rate</span>
              <div className="p-1.5 rounded-lg bg-accent/10 border border-accent/20 text-accent">
                <Percent className="w-4 h-4" />
              </div>
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-black text-white">{Math.round(savingsRate)}%</h2>
              <span className={`text-[10px] font-semibold flex items-center gap-1 mt-1 ${savingsRate >= 20 ? 'text-emerald-400' : savingsRate >= 5 ? 'text-yellow-400' : 'text-red-400'}`}>
                <TrendingUp className="w-3.5 h-3.5" />
                {savingsRate >= 20 ? 'High surplus capacity' : savingsRate >= 5 ? 'Moderate surplus' : 'Thin margin — review spend'}
              </span>
            </div>
          </div>

          {/* Wellness Score */}
          <div className="glass-card p-5 border-white/5 flex flex-col justify-between h-32 glow-cyan/5">
            <div className="flex justify-between items-start">
              <span className="text-[11px] uppercase tracking-wider font-bold text-slate-400">Wellness Index</span>
              <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-primary to-secondary flex items-center justify-center font-bold text-[10px] text-white">
                AI
              </div>
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-black text-secondary">{healthScore} <span className="text-xs text-slate-400">/ 100</span></h2>
              <span className="text-[10px] text-slate-300 font-medium bg-white/5 border border-white/10 px-1.5 py-0.5 rounded mt-1 inline-block">
                Grade: {getWellnessGrade(healthScore)}
              </span>
            </div>
          </div>

        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Spending Trend (Area Chart) */}
          <div className="glass-card p-6 border-white/5 lg:col-span-2 space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">Cash Flow Trends</h3>
                <p className="text-xs text-slate-500">Comparing income and expenses chronologically</p>
              </div>
              <div className="flex gap-4 text-xs text-slate-400 font-medium">
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-secondary" /> Income</span>
                <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-sm bg-red-500" /> Expenses</span>
              </div>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyTrends} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="incomeColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00a4e4" stopOpacity={0.2}/>
                      <stop offset="95%" stopColor="#00a4e4" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="expenseColor" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#ef4444" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ background: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '0.75rem' }} 
                    labelStyle={{ color: '#94a3b8', fontSize: '11px', fontWeight: 'bold' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="Income" stroke="#00a4e4" strokeWidth={2} fillOpacity={1} fill="url(#incomeColor)" />
                  <Area type="monotone" dataKey="Expenses" stroke="#ef4444" strokeWidth={1.5} fillOpacity={1} fill="url(#expenseColor)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Breakdown (Pie Chart) */}
          <div className="glass-card p-6 border-white/5 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">Category Allocation</h3>
              <p className="text-xs text-slate-500">Distribution of debits across categories</p>
            </div>
            
            <div className="h-44 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={70}
                    paddingAngle={3}
                    dataKey="amount"
                  >
                    {categoryBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{ background: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '0.75rem' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Spend']}
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center">
                <span className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Total Debits</span>
                <span className="text-sm font-black text-white">₹{totalDebits.toLocaleString('en-IN')}</span>
              </div>
            </div>

            {/* Custom Pie Legend */}
            <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-400">
              {categoryBreakdown.slice(0, 4).map((c, i) => (
                <div key={c.category} className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                  <span className="truncate max-w-[80px] font-medium">{c.category} ({c.percentage}%)</span>
                </div>
              ))}
            </div>
          </div>

        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Savings Trend (Bar Chart) */}
          <div className="glass-card p-6 border-white/5 lg:col-span-2 space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">Monthly Savings Growth</h3>
              <p className="text-xs text-slate-500">Unallocated surplus retained month-by-month</p>
            </div>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrends} margin={{ top: 10, right: 5, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#64748b" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ background: '#0f172a', borderColor: 'rgba(255,255,255,0.1)', borderRadius: '0.75rem' }}
                    itemStyle={{ color: '#fff', fontSize: '12px' }}
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    formatter={(value: any) => [`₹${Number(value).toLocaleString('en-IN')}`, 'Saved']}
                  />
                  <Bar dataKey="Savings" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Recent Activity Logs */}
          <div className="glass-card p-6 border-white/5 flex flex-col justify-between space-y-4">
            <div>
              <h3 className="text-sm font-bold text-white tracking-wide">Recent Financial Actions</h3>
              <p className="text-xs text-slate-500">Latest transactions posted to account</p>
            </div>
            <div className="space-y-3.5 flex-grow overflow-y-auto max-h-[250px]">
              {recentTransactions.map((t) => (
                <div key={t.id} className="flex justify-between items-center text-xs border-b border-white/5 pb-2">
                  <div className="text-left space-y-0.5">
                    <p className="font-semibold text-white truncate max-w-[150px]">{t.description}</p>
                    <p className="text-[10px] text-slate-500">{t.date} • {t.category}</p>
                  </div>
                  <span className={`font-bold ${t.type === 'credit' ? 'text-emerald-400' : 'text-red-400'}`}>
                    {t.type === 'credit' ? '+' : '-'} ₹{t.amount.toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
            <div className="text-center pt-2">
              <span className="text-[10px] font-bold text-secondary uppercase tracking-widest border border-secondary/20 bg-secondary/5 px-3 py-1.5 rounded-lg block">
                Audited & Verified Sandbox
              </span>
            </div>
          </div>

        </div>

      </main>
    </div>
  );
}
