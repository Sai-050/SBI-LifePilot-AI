'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import { useFinanceData } from '@/hooks/useFinanceData';
import { createGoal, updateGoalProgress, deleteGoal, DEMO_USER_ID } from '@/services/dbService';
import { DBGoal } from '@/lib/types';
import { 
  Target, 
  Plus, 
  Trash2, 
  HelpCircle, 
  ArrowRight,
  Award,
  RefreshCw
} from 'lucide-react';

export default function GoalsPage() {
  const {
    loading,
    error,
    userProfile,
    healthScore,
    goals,
    refetch
  } = useFinanceData();

  // Local state for new goal form
  const [name, setName] = useState('');
  const [targetVal, setTargetVal] = useState('');
  const [currentVal, setCurrentVal] = useState('');
  const [monthsVal, setMonthsVal] = useState('');
  const [category, setCategory] = useState<DBGoal['category']>('Other');
  
  // Local state for updating progress of specific goals
  const [editAmounts, setEditAmounts] = useState<{ [goalId: string]: string }>({});
  const [isUpdating, setIsUpdating] = useState<{ [goalId: string]: boolean }>({});

  // Local state for calculator widget
  const [calcTarget, setCalcTarget] = useState('1000000');
  const [calcCurrent, setCalcCurrent] = useState('200000');
  const [calcMonths, setCalcMonths] = useState('24');
  const [calcResult, setCalcResult] = useState(33333);

  // Update calculator result automatically
  useEffect(() => {
    const t = parseFloat(calcTarget) || 0;
    const c = parseFloat(calcCurrent) || 0;
    const m = parseFloat(calcMonths) || 1;
    const monthly = Math.max(0, (t - c) / m);
    setCalcResult(Math.round(monthly));
  }, [calcTarget, calcCurrent, calcMonths]);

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

  const handleAddGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !targetVal || !monthsVal) return;

    await createGoal(userProfile?.id || DEMO_USER_ID, {
      name,
      target_amount: parseFloat(targetVal),
      current_amount: parseFloat(currentVal) || 0,
      months: parseInt(monthsVal),
      category
    });

    // Reset Form
    setName('');
    setTargetVal('');
    setCurrentVal('');
    setMonthsVal('');
    setCategory('Other');
    
    // Refetch Supabase state
    refetch();
  };

  const handleUpdateProgress = async (goalId: string) => {
    const amountStr = editAmounts[goalId];
    if (!amountStr) return;
    
    const amount = parseFloat(amountStr);
    if (isNaN(amount)) return;

    setIsUpdating(prev => ({ ...prev, [goalId]: true }));
    try {
      await updateGoalProgress(userProfile?.id || DEMO_USER_ID, goalId, amount);
      // Clear input
      setEditAmounts(prev => ({ ...prev, [goalId]: '' }));
      refetch();
    } catch (e) {
      console.error(e);
    } finally {
      setIsUpdating(prev => ({ ...prev, [goalId]: false }));
    }
  };

  const handleDeleteGoal = async (id: string) => {
    const success = await deleteGoal(userProfile?.id || DEMO_USER_ID, id);
    if (success) {
      refetch();
    }
  };

  const getGoalColor = (cat: string) => {
    switch(cat) {
      case 'Home': return 'from-primary to-secondary';
      case 'Wedding': return 'from-purple-500 to-pink-500';
      case 'Emergency': return 'from-red-500 to-orange-500';
      case 'Education': return 'from-emerald-500 to-teal-500';
      default: return 'from-slate-600 to-slate-400';
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row">
      {/* Navigation Sidebar */}
      <Sidebar wellnessScore={healthScore} userProfile={userProfile} />

      {/* Main Panel */}
      <main className="flex-grow p-6 lg:p-8 space-y-8 overflow-y-auto max-w-7xl mx-auto w-full">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-wide flex items-center gap-2">
              <Target className="w-8 h-8 text-secondary" />
              Wealth Planner & Goals
            </h1>
            <p className="text-sm text-slate-400">Establish target horizons, track progress, and calculate savings paths</p>
          </div>
        </div>

        {/* Goals Progress Grid */}
        <section className="space-y-4">
          <h2 className="text-sm font-bold text-white tracking-wide">Active Financial Targets</h2>
          
          {goals.length === 0 ? (
            <div className="glass-card p-8 border-white/5 text-center text-slate-400 text-xs">
              No active goals configured. Use the form below to establish one.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {goals.map((goal) => {
                const progress = Math.min(100, Math.round((goal.current_amount / goal.target_amount) * 100));
                const needed = Math.max(0, goal.target_amount - goal.current_amount);
                const monthlyNeeded = Math.round(needed / goal.months);
                
                return (
                  <div key={goal.id} className="glass-card p-6 border-white/5 flex flex-col justify-between h-[310px] relative overflow-hidden">
                    {/* Category Accent Badge */}
                    <div className="flex justify-between items-start">
                      <span className="text-[9px] uppercase tracking-widest font-extrabold text-secondary px-2.5 py-1 rounded bg-secondary/10 border border-secondary/20">
                        {goal.category}
                      </span>
                      <button 
                        onClick={() => handleDeleteGoal(goal.id)}
                        className="p-1 text-slate-500 hover:text-red-400 transition-colors"
                        title="Delete Goal"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Goal Name */}
                    <div className="mt-2 text-left">
                      <h3 className="text-sm font-bold text-white leading-snug">{goal.name}</h3>
                      <div className="flex justify-between items-baseline mt-1 text-xs">
                        <span className="text-slate-400">Saved: ₹{goal.current_amount.toLocaleString('en-IN')}</span>
                        <span className="font-bold text-white">Target: ₹{goal.target_amount.toLocaleString('en-IN')}</span>
                      </div>
                    </div>

                    {/* Progress Slider */}
                    <div className="space-y-1 mt-3">
                      <div className="h-2 w-full bg-slate-900 rounded-full overflow-hidden border border-white/5">
                        <div 
                          className={`h-full bg-gradient-to-r ${getGoalColor(goal.category)} rounded-full`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[10px] font-bold text-slate-500">
                        <span>{progress}% Completed</span>
                        <span>₹{needed.toLocaleString('en-IN')} Remaining</span>
                      </div>
                    </div>

                    {/* Quick Update Saved Amount Input */}
                    <div className="flex gap-2 mt-2">
                      <input
                        type="number"
                        placeholder="Update saved..."
                        value={editAmounts[goal.id] ?? ''}
                        onChange={(e) => setEditAmounts({ ...editAmounts, [goal.id]: e.target.value })}
                        className="p-1.5 text-[11px] glass-input flex-grow"
                      />
                      <button
                        onClick={() => handleUpdateProgress(goal.id)}
                        disabled={isUpdating[goal.id]}
                        className="px-3 py-1.5 bg-secondary hover:opacity-90 rounded-lg text-[10px] font-bold text-white flex items-center justify-center gap-1"
                      >
                        {isUpdating[goal.id] ? <RefreshCw className="w-3 h-3 animate-spin" /> : 'Save'}
                      </button>
                    </div>

                    {/* Goal calculations */}
                    <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5 text-left text-[11px] text-slate-400 mt-4">
                      <div className="flex justify-between">
                        <span>Timeline Remaining:</span>
                        <span className="font-semibold text-white">{goal.months} Months</span>
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-secondary font-semibold">Monthly Savings Needed:</span>
                        <span className="font-bold text-white">₹{monthlyNeeded.toLocaleString('en-IN')}/mo</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Add Goal Form & Calculator */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Create Goal Form */}
          <div className="glass-card p-6 border-white/5 space-y-4">
            <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
              <Plus className="w-4 h-4 text-secondary" />
              Establish a New Goal
            </h2>

            <form onSubmit={handleAddGoal} className="space-y-3.5 text-left">
              <div>
                <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Goal Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Electric Vehicle Deposit"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full p-2.5 text-xs glass-input"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Target Amount (₹)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 300000"
                    value={targetVal}
                    onChange={(e) => setTargetVal(e.target.value)}
                    className="w-full p-2.5 text-xs glass-input"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Currently Saved (₹)</label>
                  <input
                    type="number"
                    placeholder="e.g. 50000"
                    value={currentVal}
                    onChange={(e) => setCurrentVal(e.target.value)}
                    className="w-full p-2.5 text-xs glass-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Timeline (Months)</label>
                  <input
                    type="number"
                    required
                    placeholder="e.g. 12"
                    value={monthsVal}
                    onChange={(e) => setMonthsVal(e.target.value)}
                    className="w-full p-2.5 text-xs glass-input"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 font-bold uppercase tracking-wider block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as DBGoal['category'])}
                    className="w-full p-2.5 text-xs glass-input text-slate-300"
                  >
                    <option value="Home">Home Purchase</option>
                    <option value="Wedding">Wedding</option>
                    <option value="Emergency">Emergency</option>
                    <option value="Education">Education</option>
                    <option value="Vehicle">Vehicle</option>
                    <option value="Travel">Travel</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3 mt-4 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-primary to-secondary hover:opacity-95 transition-opacity"
              >
                Create Financial Goal
              </button>
            </form>
          </div>

          {/* Goal Calculator Widget */}
          <div className="glass-card p-6 border-white/5 space-y-4 flex flex-col justify-between">
            <div>
              <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-secondary" />
                Dynamic Savings Calculator
              </h2>
              <p className="text-xs text-slate-400">Quickly estimate what you need to allocate to meet custom wealth plans.</p>
            </div>

            <div className="space-y-4 my-2 text-left">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Target (₹)</label>
                  <input
                    type="number"
                    value={calcTarget}
                    onChange={(e) => setCalcTarget(e.target.value)}
                    className="w-full p-2 text-xs glass-input"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Saved (₹)</label>
                  <input
                    type="number"
                    value={calcCurrent}
                    onChange={(e) => setCalcCurrent(e.target.value)}
                    className="w-full p-2 text-xs glass-input"
                  />
                </div>
                <div>
                  <label className="text-[9px] text-slate-500 font-bold uppercase tracking-wider block mb-1">Tenure (Mo)</label>
                  <input
                    type="number"
                    value={calcMonths}
                    onChange={(e) => setCalcMonths(e.target.value)}
                    className="w-full p-2 text-xs glass-input"
                  />
                </div>
              </div>

              {/* Calculator Output Display */}
              <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 text-center space-y-1">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-extrabold">Estimated Savings Required</span>
                <h3 className="text-2xl font-black text-secondary">₹{calcResult.toLocaleString('en-IN')} <span className="text-xs text-slate-400 font-semibold">/ month</span></h3>
              </div>
            </div>

            {/* Recommended Action */}
            <div className="bg-white/5 border border-white/5 p-4 rounded-xl flex items-start gap-3 text-left">
              <div className="p-1 rounded bg-secondary/10 border border-secondary/20 text-secondary shrink-0">
                <Award className="w-4 h-4" />
              </div>
              <div className="text-xs leading-normal space-y-1">
                <span className="font-bold text-white block">AI Savings Lock</span>
                At a monthly requirement of ₹{calcResult.toLocaleString('en-IN')}, we recommend setting up an **SBI Bluechip SIP** for timelines &gt; 12 months, or **SBI MODS (Sweep)** for immediate targets.
                <button className="text-[10px] text-secondary font-bold hover:underline block mt-1.5 flex items-center gap-0.5">
                  Link with SBI MODS <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

          </div>

        </div>

      </main>
    </div>
  );
}
