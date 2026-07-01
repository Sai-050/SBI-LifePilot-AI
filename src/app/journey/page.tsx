'use client';

import React from 'react';
import Sidebar from '@/components/sidebar';
import { useFinanceData } from '@/hooks/useFinanceData';
import { DBLifeEvent } from '@/lib/types';
import { 
  Milestone, 
  TrendingUp, 
  AlertTriangle, 
  Plane, 
  Target, 
  Award,
  Sparkles,
  ArrowRight,
  Info
} from 'lucide-react';

interface TimelineDisplayEvent {
  id: string;
  title: string;
  date: string;
  description: string;
  category: string;
  confidence: number;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  evidence: string[];
}

export default function JourneyPage() {
  const {
    loading,
    error,
    userProfile,
    healthScore,
    lifeEvents
  } = useFinanceData();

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

  // Helper to map DB events to Timeline visual configurations
  const getTimelineConfig = (event: DBLifeEvent): TimelineDisplayEvent => {
    let icon = Award;
    let color = 'bg-primary border-primary/20 text-white';
    
    switch (event.name) {
      case 'Salary Increase':
        icon = TrendingUp;
        color = 'bg-emerald-500 border-emerald-500/20 text-white';
        break;
      case 'Expense Spike':
        icon = AlertTriangle;
        color = 'bg-red-500 border-red-500/20 text-white';
        break;
      case 'Travel Pattern':
        icon = Plane;
        color = 'bg-cyan-500 border-cyan-500/20 text-white';
        break;
      case 'Investment Growth':
        icon = Sparkles;
        color = 'bg-amber-500 border-amber-500/20 text-slate-900';
        break;
      case 'Goal Milestone':
        icon = Target;
        color = 'bg-purple-500 border-purple-500/20 text-white';
        break;
    }

    // Format Date string: e.g. "2026-02-15" -> "Feb 2026"
    let formattedDate = event.date;
    try {
      const d = new Date(event.date);
      formattedDate = d.toLocaleString('default', { month: 'long', year: 'numeric' });
    } catch {
      // fallback
    }

    return {
      id: event.id,
      title: event.name,
      date: formattedDate,
      description: event.description,
      category: event.name,
      confidence: event.confidence,
      icon,
      color,
      evidence: event.evidence || []
    };
  };

  // Sort chronological (ascending by date)
  const sortedDisplayEvents = [...lifeEvents]
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .map(getTimelineConfig);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row">
      {/* Navigation Sidebar */}
      <Sidebar wellnessScore={healthScore} userProfile={userProfile} />

      {/* Main Timeline Panel */}
      <main className="flex-grow p-6 lg:p-8 space-y-8 overflow-y-auto max-w-4xl mx-auto w-full">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-wide flex items-center gap-2">
              <Milestone className="w-8 h-8 text-secondary animate-pulse" />
              Life & Wealth Journey
            </h1>
            <p className="text-sm text-slate-400">Chronological history of major customer events and proactive SBI interactions</p>
          </div>
        </div>

        {/* Dynamic Vertical Timeline */}
        {sortedDisplayEvents.length === 0 ? (
          <div className="glass-card p-8 border-white/5 text-center text-slate-400 text-xs">
            No journey milestones recorded yet. Load your demo transactions to run the Life Event Agent!
          </div>
        ) : (
          <div className="relative border-l border-white/5 ml-4 md:ml-8 pl-8 md:pl-10 space-y-12 py-4">
            {sortedDisplayEvents.map((event) => {
              const Icon = event.icon;
              
              return (
                <div key={event.id} className="relative text-left">
                  
                  {/* Node Dot Icon */}
                  <div className={`
                    absolute -left-[53px] md:-left-[57px] top-1.5 w-10 h-10 rounded-xl flex items-center justify-center border font-bold shadow-lg
                    ${event.color}
                  `}>
                    <Icon className="w-5 h-5" />
                  </div>

                  {/* Timeline Card */}
                  <div className="glass-card p-6 border-white/5 space-y-3 hover:border-white/10 transition-colors">
                    <div className="flex justify-between items-start">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wider block">
                          {event.date}
                        </span>
                        <h3 className="text-md font-extrabold text-white mt-1">{event.title}</h3>
                      </div>
                      
                      <div className="text-right leading-none">
                        <span className="text-[9px] text-slate-500 uppercase block font-semibold">Confidence</span>
                        <span className="text-xs font-black text-secondary">{event.confidence}%</span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-400 leading-relaxed">{event.description}</p>

                    {/* Evidence List */}
                    {event.evidence.length > 0 && (
                      <div className="bg-slate-900/40 p-2.5 rounded-lg border border-white/5 mt-2 space-y-1">
                        <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest block">Agent Audited Signals:</span>
                        <ul className="space-y-0.5 pl-1.5">
                          {event.evidence.map((sig, sIdx) => (
                            <li key={sIdx} className="text-[10px] text-slate-400 list-disc list-inside">
                              {sig}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="pt-2">
                      <a 
                        href="/insights"
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-secondary hover:text-white transition-colors"
                      >
                        Check AI Wealth Insights <ArrowRight className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}

        {/* Safety/Summary card */}
        <div className="p-4 rounded-xl border border-white/5 bg-white/5 flex items-start gap-3 text-left">
          <Info className="w-5 h-5 text-secondary shrink-0 mt-0.5" />
          <div className="text-xs text-slate-400 leading-normal">
            <span className="font-bold text-white block">Agentic Journey Tracking</span>
            This timeline compiles transaction signals into structured lifecycle indices. As you swipe cards, direct deposits, or transfer salaries, the LifeEventAgent re-calculates the milestone nodes automatically.
          </div>
        </div>

      </main>
    </div>
  );
}
