'use client';

import React from 'react';
import Link from 'next/link';
import { 
  Target, 
  ShieldCheck, 
  ArrowRight, 
  Layers, 
  TrendingUp 
} from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="relative min-h-screen bg-slate-950 overflow-hidden flex flex-col justify-between">
      
      {/* Background Neon Glowing Orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] rounded-full bg-primary/10 blur-[150px] pointer-events-none animate-pulse-slow" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[700px] h-[700px] rounded-full bg-secondary/10 blur-[180px] pointer-events-none" />
      <div className="absolute top-[30%] right-[20%] w-[400px] h-[400px] rounded-full bg-accent/5 blur-[120px] pointer-events-none" />

      {/* Grid Overlay */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(120,119,198,0.08),rgba(255,255,255,0))]" />
      <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.003)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.003)_1px,transparent_1px)] bg-[size:32px_32px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_40%,#000_70%,transparent_100%)] pointer-events-none" />

      <header className="fixed top-0 left-0 right-0 z-50 border-b border-white/5 bg-slate-950/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center font-black text-white tracking-wider shadow-[0_0_20px_rgba(0,164,228,0.2)]">
              SBI
            </div>
            <div>
              <span className="font-bold text-white tracking-wide text-lg block leading-none">LifePilot AI</span>
              <span className="text-[10px] text-secondary font-semibold uppercase tracking-widest">Digital Engagement</span>
            </div>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-400">
            <a href="#features" className="hover:text-white transition-colors">Agents</a>
            <a href="#demo" className="hover:text-white transition-colors">Interface</a>
          </div>
          <div>
            <Link 
              href="/auth?mode=register" 
              className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white bg-white/5 border border-white/15 hover:bg-white/10 transition-all flex items-center gap-2"
            >
              Access Platform <ArrowRight className="w-4 h-4 text-secondary" />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 flex-grow pt-20">
        <section className="max-w-7xl mx-auto px-6 pt-16 pb-20 text-center">
          


          {/* Heading */}
          <h1 className="text-4xl md:text-7xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight md:leading-[1.1]">
            Proactive Banking Guided by <span className="bg-clip-text text-transparent bg-gradient-to-r from-secondary via-blue-400 to-accent glow-text">Agentic AI</span>
          </h1>

          {/* Subtitle */}
          <p className="mt-6 text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Instead of waiting for you to ask, SBI LifePilot AI constantly monitors your cash flow milestones, flags lifecycle events, and serves personalized wealth strategies.
          </p>

          {/* CTA Buttons */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link 
              href="/auth?mode=register" 
              className="w-full sm:w-auto px-8 py-4 rounded-xl text-md font-bold text-white bg-gradient-to-r from-primary to-secondary hover:opacity-95 transition-all shadow-[0_4px_25px_rgba(0,164,228,0.3)] hover:scale-105 transform duration-200 flex items-center justify-center gap-2"
            >
              Start Free Demo <ArrowRight className="w-5 h-5" />
            </Link>
            <a 
              href="#demo" 
              className="w-full sm:w-auto px-8 py-4 rounded-xl text-md font-bold text-slate-300 hover:text-white bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center justify-center gap-2"
            >
              Explore Dashboard Mockup
            </a>
          </div>

          {/* Features Grid */}
          <div id="features" className="mt-28 grid grid-cols-1 md:grid-cols-4 gap-6 text-left">
            
            {/* Feature 1 */}
            <div className="glass-card p-6 glass-card-hover">
              <div className="w-12 h-12 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-secondary mb-5">
                <Layers className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Life Event Agent</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Tracks transaction logs to capture major milestones like promotions, vacations, marriages, childcare, and home acquisitions automatically.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="glass-card p-6 glass-card-hover">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-5">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Pattern Agent</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Aggregates 12 months of expenditures, assesses debt ratios, classifies discretionary spending, and triggers smart budget alerts.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="glass-card p-6 glass-card-hover">
              <div className="w-12 h-12 rounded-xl bg-accent/15 border border-accent/25 flex items-center justify-center text-accent mb-5">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Recommendation Engine</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Bridges spending habits with tailored product pitches. Links home buying to SBI MaxGain, and cash surpluses to systematic SIPs.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="glass-card p-6 glass-card-hover">
              <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-5">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Wellness Agent</h3>
              <p className="text-sm text-slate-400 leading-relaxed">
                Generates a granular Financial Wellness Index out of 100 checking liquid savings, investments, credit cards, and payment habits.
              </p>
            </div>

          </div>

          {/* Interactive Demo UI Mockup */}
          <div id="demo" className="mt-28 relative">
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent z-10" />
            <div className="glass-card border-white/10 p-4 md:p-6 overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.5)] max-w-5xl mx-auto">
              
              {/* Fake Window Controls */}
              <div className="flex items-center gap-2 mb-4 border-b border-white/5 pb-4">
                <div className="w-3.5 h-3.5 rounded-full bg-red-500/50" />
                <div className="w-3.5 h-3.5 rounded-full bg-yellow-500/50" />
                <div className="w-3.5 h-3.5 rounded-full bg-green-500/50" />
                <span className="text-xs text-slate-500 ml-4 font-mono">https://lifepilot.sbi.co.in/dashboard</span>
              </div>

              {/* Mockup Dashboard Body */}
              <div className="space-y-4 text-left">
                
                {/* Metric cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5">
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-bold">Total Account Balance</p>
                    <h4 className="text-2xl font-black text-white mt-1">₹4,28,450</h4>
                    <span className="text-[10px] text-emerald-400 font-semibold mt-1 block">▲ +12% from last month</span>
                  </div>
                  <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5">
                    <p className="text-xs text-slate-500 uppercase tracking-wider font-bold">Wellness Index</p>
                    <h4 className="text-2xl font-black text-secondary mt-1">82 / 100</h4>
                    <span className="text-[10px] text-slate-400 font-medium mt-1 block">Grade: Excellent Performance</span>
                  </div>
                </div>

                {/* Mock Chart Area */}
                <div className="bg-slate-900/60 p-5 rounded-xl border border-white/5 h-[200px] flex flex-col justify-between">
                  <div className="flex justify-between items-center">
                    <h4 className="text-xs font-bold text-white">Monthly Cash Flow Trend (12 Months)</h4>
                    <div className="flex gap-3 text-[10px] text-slate-400 font-semibold">
                      <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-secondary" /> Income</span>
                      <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded bg-destructive" /> Expenses</span>
                    </div>
                  </div>
                  {/* Simulated SVG Chart bars */}
                  <div className="flex items-end justify-between h-[120px] px-2">
                    {[40, 45, 42, 50, 48, 55, 75, 72, 70, 78, 80, 85].map((h, i) => (
                      <div key={i} className="flex gap-1.5 items-end w-[6%]">
                        <div className="bg-secondary/40 rounded-t-sm w-full" style={{ height: `${h}%` }} />
                        <div className="bg-destructive/40 rounded-t-sm w-full" style={{ height: `${h * 0.6}%` }} />
                      </div>
                    ))}
                  </div>
                </div>

              </div>

            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-white/5 bg-slate-950/60 py-8 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-4">
          <p>© 2026 State Bank of India. Built for Digital Engagement.</p>
        </div>
      </footer>

    </div>
  );
}
