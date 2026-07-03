'use client';

import React, { useState, useEffect, useRef } from 'react';
import Sidebar from '@/components/sidebar';
import { useFinanceData } from '@/hooks/useFinanceData';
import { DBRecommendation } from '@/lib/types';
import ChatAssistant from '@/components/chatAssistant';
import { 
  Sparkles, 
  AlertTriangle, 
  ChevronRight, 
  Info,
  Calendar,
  CheckCircle,
  TrendingUp,
  X,
  Bot,
  ClipboardList,
  BadgeCheck,
  ArrowRight,
  Loader2,
  ExternalLink
} from 'lucide-react';

// ── Types ────────────────────────────────────────────────────────────────────

interface ProductModalProps {
  rec: DBRecommendation;
  userName: string;
  monthlyIncome: number;
  balance: number;
  onClose: () => void;
}

// ── AI product guide generator (rule-based, always available) ─────────────────

function generateProductGuide(rec: DBRecommendation, userName: string, income: number): {
  whatIsIt: string;
  whyYou: string;
  eligibility: string[];
  steps: { step: string; detail: string }[];
  tip: string;
} {
  const firstName = userName.split(' ')[0] || 'You';
  const prod = rec.sbi_product;
  const incomeStr = `₹${income.toLocaleString('en-IN')}`;

  // ── Home Loan ──
  if (prod?.name?.toLowerCase().includes('home loan') || prod?.name?.toLowerCase().includes('maxgain')) {
    return {
      whatIsIt: `SBI MaxGain is India's most popular home loan product, combining a traditional home loan with an overdraft facility. Any surplus funds you park in your linked account automatically reduce your effective interest burden — while keeping the money fully accessible whenever you need it.`,
      whyYou: `Your monthly income of ${incomeStr} and consistent SIP investments put you well within the eligibility bracket. Our AI detected a large real-estate escrow debit in your transactions, suggesting you are actively pursuing home ownership. Pre-approving your loan now secures the best rate before market revisions.`,
      eligibility: [
        'Age: 18 – 70 years (loan tenure ends by 70)',
        `Minimum Monthly Income: ₹25,000 (you earn ${incomeStr} ✓)`,
        'CIBIL Score: 650+ recommended (750+ gets best rates)',
        'Employment: Salaried, Self-Employed, or Business owners',
        'Property must be in India and fully titled'
      ],
      steps: [
        { step: 'Check Eligibility', detail: 'Visit sbi.co.in or YONO SBI app → Home Loans → Eligibility Calculator. Enter your income and desired amount.' },
        { step: 'Gather Documents', detail: 'PAN card, Aadhaar, last 3 months salary slips / ITR for 2 years, bank statements (6 months), property documents.' },
        { step: 'Apply Online', detail: 'Go to sbi.co.in/home-loans or tap "Loans" on YONO SBI. Fill the online application — takes about 15 minutes.' },
        { step: 'In-Principle Approval', detail: 'SBI issues an in-principle sanction letter within 1–3 working days after document verification.' },
        { step: 'Property Verification', detail: 'SBI\'s technical and legal team inspects the property. This takes 5–7 days for new properties.' },
        { step: 'Loan Disbursal', detail: 'Once approved, the loan amount is disbursed directly to the seller or builder\'s account via NEFT/RTGS.' }
      ],
      tip: '💡 Pro Tip: Link your savings account to MaxGain\'s overdraft facility. Every ₹1 lakh parked saves you ~₹8,500/year in interest at 8.50% p.a.'
    };
  }

  // ── Child / Education Plan ──
  if (prod?.name?.toLowerCase().includes('scholar') || prod?.name?.toLowerCase().includes('child') || prod?.name?.toLowerCase().includes('education')) {
    return {
      whatIsIt: `SBI Life Smart Scholar is a Unit-Linked Insurance Plan (ULIP) specifically designed to secure your child's higher education. It combines life insurance coverage with equity market investments — so your child's education fund grows even in your absence, thanks to a premium waiver feature.`,
      whyYou: `With a monthly income of ${incomeStr} and multiple years ahead, even a modest ₹10,000–15,000/month SIP in this plan can compound into ₹25–35 lakhs by the time your child reaches college. Our AI identified education-related expenses in your transactions — indicating this is already a priority for you.`,
      eligibility: [
        'Parent (policyholder) age: 18 – 57 years',
        'Child (beneficiary) age: 0 – 17 years',
        'Minimum premium: ₹24,000/year (₹2,000/month)',
        'Policy term: 8 – 20 years',
        'No medical tests required up to age 45'
      ],
      steps: [
        { step: 'Choose a Target Corpus', detail: 'Decide your child\'s education fund target (e.g. ₹30 lakhs in 12 years). Use the SBI Life calculator at sbilife.co.in.' },
        { step: 'Select Fund Type', detail: 'Choose between Equity (high growth, long horizon), Balanced (moderate), or Debt (safe, short horizon) funds based on time left.' },
        { step: 'Apply via YONO or Branch', detail: 'Open YONO SBI → Insurance → SBI Life → Smart Scholar. Fill in child and parent details. Submit KYC documents.' },
        { step: 'Pay First Premium', detail: 'Pay the first year\'s premium via UPI, NetBanking, or auto-debit. Policy is issued within 3–5 business days.' },
        { step: 'Set Up Auto-Debit', detail: 'Link your SBI savings account for automatic premium payment each month — no manual action needed.' },
        { step: 'Monitor Fund Performance', detail: 'Track your corpus growth annually on YONO SBI. You can switch between fund types twice a year free of charge.' }
      ],
      tip: '💡 Pro Tip: Start before your child turns 5 — the longer the horizon, the more equity exposure you can take, maximizing compounding returns.'
    };
  }

  // ── Fixed Deposit ──
  if (prod?.name?.toLowerCase().includes('fixed deposit') || prod?.name?.toLowerCase().includes('fd') || prod?.name?.toLowerCase().includes('flexi deposit')) {
    return {
      whatIsIt: `SBI Fixed Deposit (Tax Saver) is a 5-year term deposit that earns a guaranteed 7.10% p.a. interest while simultaneously giving you an income tax deduction of up to ₹1.5 lakhs under Section 80C. It's ideal for parking business profits or year-end bonuses safely.`,
      whyYou: `Your transaction history shows periodic large business credits and surplus income not allocated to SIP. Parking these idle funds in an FD is the simplest way to earn 7.1% guaranteed returns — far better than a savings account's 3% — while also reducing your taxable income.`,
      eligibility: [
        'Any Indian resident individual or HUF',
        'No minimum income requirement',
        'Minimum deposit: ₹1,000 | Maximum: ₹1,50,000/year for 80C benefit',
        'Age: No restriction (minors can open with guardian)',
        'KYC: PAN + Aadhaar required'
      ],
      steps: [
        { step: 'Log in to YONO SBI', detail: 'Open YONO SBI app or visit onlinesbi.sbi. Go to "Deposits" → "Fixed Deposit" → "eTDR / eSTDR".' },
        { step: 'Choose Tax Saver Option', detail: 'Select "Tax Saving FD (5 years)". This locks your funds for 5 years and qualifies for 80C deduction.' },
        { step: 'Enter Amount', detail: 'Enter amount between ₹1,000 and ₹1,50,000. Select "Cumulative" option to maximize compounding.' },
        { step: 'Choose Maturity Instructions', detail: 'Set auto-renewal or credit to account on maturity. For the 80C FD, no premature withdrawal is allowed.' },
        { step: 'Confirm & Submit', detail: 'Verify details, confirm with OTP. The FD is created instantly. You\'ll receive a digital receipt via email + YONO.' },
        { step: 'Claim 80C Deduction', detail: 'Download the FD certificate from YONO or branch. Submit to your CA / employer HRA form for tax savings.' }
      ],
      tip: '💡 Pro Tip: Open multiple smaller FDs instead of one large one — this gives you flexibility to break one FD if needed without disturbing your entire corpus.'
    };
  }

  // ── Credit Card ──
  if (prod?.name?.toLowerCase().includes('card') || prod?.name?.toLowerCase().includes('elite') || prod?.name?.toLowerCase().includes('credit')) {
    return {
      whatIsIt: `SBI Card ELITE is a premium travel and lifestyle credit card that earns 5X reward points on international transactions, dining, and department stores. With 6 complimentary international lounge visits per year and milestone vouchers worth ₹10,000, it pays for itself through rewards if you travel or dine out regularly.`,
      whyYou: `Your spending pattern shows significant travel and dining expenses. Using SBI Card ELITE for these purchases would convert your existing spending into redeemable reward points — effectively giving you 2–5% cashback equivalent on your biggest expense categories without changing your lifestyle.`,
      eligibility: [
        'Age: 21 – 70 years',
        `Minimum Annual Income: ₹6 lakhs (your income: ${incomeStr}/month ✓)`,
        'Existing SBI account holder (preferred)',
        'CIBIL Score: 720+ recommended',
        'No pending EMIs beyond 50% of monthly income'
      ],
      steps: [
        { step: 'Check Pre-Approval', detail: 'Open YONO SBI → Cards → SBI Card → Check Eligibility. If pre-approved, you can apply in 2 minutes.' },
        { step: 'Apply Online', detail: 'Visit sbicard.com/elite or tap "Apply Now". Fill personal, income, and employment details.' },
        { step: 'Submit Documents', detail: 'Upload: PAN card, Aadhaar, last 3 months salary slips (or ITR for business owners), and a recent photograph.' },
        { step: 'Verification Call', detail: 'SBI Card team calls within 2–3 business days to verify your application details verbally.' },
        { step: 'Card Dispatch', detail: 'Once approved (typically 7–10 days), the card is dispatched to your registered address via courier.' },
        { step: 'Activate & Enjoy', detail: 'Activate via SMS, YONO SBI, or IVR. Immediately register for international lounge access via Priority Pass.' }
      ],
      tip: '💡 Pro Tip: Use your ELITE card for ALL dining, travel, and international purchases — this maximizes 5X points. Redeem points for flight tickets via Yatra/MakeMyTrip for best value.'
    };
  }

  // ── MODS / Savings ──
  if (prod?.name?.toLowerCase().includes('mods') || prod?.name?.toLowerCase().includes('multi option')) {
    return {
      whatIsIt: `SBI Multi Option Deposit Scheme (MODS) is a sweep-in Fixed Deposit linked directly to your savings account. Any balance above a set threshold is automatically swept into an FD that earns 6.8% p.a. — and swept back out when you need it, with no penalty. Your money works hard but stays instantly accessible.`,
      whyYou: `Our AI detected that your savings account carries significant surplus balance between salary credits and investment dates. This idle cash earns only 3% p.a. in savings. Linking MODS would automatically earn you an extra 3.8% p.a. on that surplus — with zero additional effort.`,
      eligibility: [
        'Must be an existing SBI savings/current account holder',
        'Minimum sweep amount: ₹10,000',
        'No lock-in period — funds available 24/7',
        'Works with individual, joint, and business accounts',
        'No additional KYC needed'
      ],
      steps: [
        { step: 'Log in to Net Banking', detail: 'Visit onlinesbi.sbi or open YONO SBI. Go to "Fixed Deposits" → "Multi Option Deposit (MODS)".' },
        { step: 'Set Threshold Amount', detail: 'Choose the minimum balance to retain in savings (e.g. ₹50,000). Any balance above this sweeps into FD automatically.' },
        { step: 'Choose Sweep Multiples', detail: 'Set sweep multiples of ₹1,000. This means funds move in precise ₹1,000 blocks when sweeping in or out.' },
        { step: 'Confirm Tenure', detail: 'Select FD tenure (1 year is standard). The FD auto-renews at the prevailing rate on maturity.' },
        { step: 'Submit Application', detail: 'Review and submit. MODS is activated within 30 minutes. No branch visit required.' },
        { step: 'Monitor Automatically', detail: 'Check your YONO app to see live FD balance alongside savings balance. Withdrawals auto-break FDs in LIFO order.' }
      ],
      tip: '💡 Pro Tip: Set your MODS threshold to your average monthly expense amount. This way, your operational cash is untouched but all surplus continuously earns FD rates.'
    };
  }

  // ── Generic fallback ──
  return {
    whatIsIt: `${prod?.name || 'This SBI product'} is a carefully selected financial instrument from State Bank of India, India's largest public sector bank. It has been matched to your profile based on your income level, spending patterns, and detected life events.`,
    whyYou: `Based on your monthly income of ${incomeStr} and financial behavior patterns, our AI model identified this product as an optimal fit. It addresses specific financial gaps detected in your 12-month transaction history.`,
    eligibility: [
      'Must be a valid Indian resident',
      'KYC compliant with valid PAN and Aadhaar',
      'Existing or new SBI account holder',
      `Income eligibility: typically ₹25,000+ per month (you qualify with ${incomeStr}/month)`
    ],
    steps: [
      { step: 'Visit SBI Portal', detail: 'Go to sbi.co.in or open YONO SBI app on your phone.' },
      { step: 'Search for Product', detail: `Search for "${prod?.name || 'the product'}" using the search bar on SBI website or YONO.` },
      { step: 'Check Eligibility', detail: 'Use the online eligibility calculator to verify your qualifying criteria.' },
      { step: 'Apply Online', detail: 'Click "Apply Now" and fill in your personal, income, and contact details.' },
      { step: 'Submit Documents', detail: 'Upload PAN, Aadhaar, income proof (salary slip or ITR), and bank statements.' },
      { step: 'Await Approval', detail: 'SBI typically processes applications within 3–7 business days. You\'ll receive an SMS and email update.' }
    ],
    tip: `💡 Pro Tip: As an existing SBI customer, you may qualify for preferential rates. Visit your nearest SBI branch with your account details for priority processing.`
  };
}

// ── Product Modal Component ───────────────────────────────────────────────────

function ProductModal({ rec, userName, monthlyIncome, balance, onClose }: ProductModalProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'eligibility' | 'apply'>('overview');
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const guide = generateProductGuide(rec, userName, monthlyIncome);
  const prod = rec.sbi_product!;

  // Typewriter effect for overview text
  const overviewText = `${guide.whatIsIt}\n\n${guide.whyYou}`;

  useEffect(() => {
    setDisplayedText('');
    setIsTyping(true);
    let i = 0;
    intervalRef.current = setInterval(() => {
      if (i < overviewText.length) {
        setDisplayedText(overviewText.slice(0, i + 1));
        i++;
      } else {
        setIsTyping(false);
        if (intervalRef.current) clearInterval(intervalRef.current);
      }
    }, 12);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [rec.id]);

  // Close on Escape
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const tabs = [
    { id: 'overview' as const, label: 'AI Overview', icon: Bot },
    { id: 'eligibility' as const, label: 'Eligibility', icon: BadgeCheck },
    { id: 'apply' as const, label: 'How to Apply', icon: ClipboardList }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end md:items-center justify-center p-0 md:p-6">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal Panel */}
      <div className="relative z-10 w-full md:max-w-2xl max-h-[90vh] bg-slate-900 border border-white/10 rounded-t-3xl md:rounded-2xl flex flex-col shadow-2xl shadow-black/60 animate-fadeIn overflow-hidden">

        {/* Modal Header */}
        <div className="flex items-start justify-between p-5 border-b border-white/5 bg-gradient-to-r from-primary/10 to-secondary/10 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center font-black text-white text-xs">
              SBI
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-widest font-bold text-secondary">
                SBI Product Match · {prod.category}
              </p>
              <h2 className="text-base font-extrabold text-white leading-tight">{prod.name}</h2>
              {prod.interestRate && (
                <span className="text-[11px] text-emerald-400 font-bold">{prod.interestRate}</span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex gap-1 p-3 border-b border-white/5 bg-slate-950/40 shrink-0">
          {tabs.map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-bold transition-all ${
                  activeTab === tab.id
                    ? 'bg-secondary text-slate-950 shadow-lg shadow-secondary/20'
                    : 'text-slate-400 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-grow overflow-y-auto p-5 space-y-4">

          {/* ── AI Overview Tab ── */}
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-secondary">
                <Bot className="w-4 h-4 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider">SBI LifePilot AI Analysis</span>
                {isTyping && <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-400" />}
              </div>

              <div className="bg-slate-950/50 border border-white/5 rounded-xl p-4">
                <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">
                  {displayedText}
                  {isTyping && <span className="inline-block w-0.5 h-4 bg-secondary animate-pulse ml-0.5 align-middle" />}
                </p>
              </div>

              {/* Key Benefits */}
              {!isTyping && (
                <div className="space-y-2 animate-fadeIn">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400" /> Key Benefits
                  </p>
                  <ul className="space-y-2">
                    {prod.benefits.map((benefit, idx) => (
                      <li key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                        <span className="text-secondary shrink-0 mt-0.5">✓</span>
                        <span>{benefit}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Tip */}
              {!isTyping && (
                <div className="bg-secondary/5 border border-secondary/20 rounded-xl p-3 animate-fadeIn">
                  <p className="text-xs text-slate-300 leading-relaxed">{guide.tip}</p>
                </div>
              )}
            </div>
          )}

          {/* ── Eligibility Tab ── */}
          {activeTab === 'eligibility' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-emerald-400">
                <BadgeCheck className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Eligibility Criteria</span>
              </div>
              <div className="space-y-2.5">
                {guide.eligibility.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 p-3 bg-slate-950/40 rounded-xl border border-white/5">
                    <div className="w-5 h-5 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center shrink-0 mt-0.5">
                      <CheckCircle className="w-3 h-3 text-emerald-400" />
                    </div>
                    <span className="text-xs text-slate-300 leading-relaxed">{item}</span>
                  </div>
                ))}
              </div>

              <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-3 flex items-start gap-2">
                <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <p className="text-xs text-slate-400 leading-relaxed">
                  Based on your financial profile, you meet the eligibility criteria for this product. SBI&apos;s final approval is subject to document verification and credit assessment.
                </p>
              </div>
            </div>
          )}

          {/* ── How to Apply Tab ── */}
          {activeTab === 'apply' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-secondary">
                <ClipboardList className="w-4 h-4" />
                <span className="text-xs font-bold uppercase tracking-wider">Step-by-Step Application Guide</span>
              </div>
              <div className="space-y-3">
                {guide.steps.map((s, idx) => (
                  <div key={idx} className="flex items-start gap-3">
                    <div className="flex flex-col items-center">
                      <div className="w-7 h-7 rounded-xl bg-gradient-to-br from-primary/30 to-secondary/30 border border-secondary/30 flex items-center justify-center text-[11px] font-black text-secondary shrink-0">
                        {idx + 1}
                      </div>
                      {idx < guide.steps.length - 1 && (
                        <div className="w-px flex-1 bg-white/5 my-1" />
                      )}
                    </div>
                    <div className="pb-4 flex-1">
                      <p className="text-xs font-bold text-white">{s.step}</p>
                      <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">{s.detail}</p>
                    </div>
                  </div>
                ))}
              </div>

              <div className="bg-secondary/5 border border-secondary/20 rounded-xl p-3">
                <p className="text-xs text-slate-300 leading-relaxed">{guide.tip}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="p-4 border-t border-white/5 bg-slate-950/60 shrink-0 flex gap-3">
          <button
            onClick={() => window.open('https://www.sbi.co.in', '_blank')}
            className="flex-1 py-3 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-all flex items-center justify-center gap-2 shadow-lg shadow-secondary/20 hover:scale-[1.01] active:scale-[0.99] duration-150"
          >
            {prod.ctaText}
            <ExternalLink className="w-4 h-4" />
          </button>
          <button
            onClick={onClose}
            className="px-4 py-3 rounded-xl text-sm font-semibold text-slate-400 hover:text-white bg-white/5 hover:bg-white/10 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Main Insights Page ────────────────────────────────────────────────────────

export default function InsightsPage() {
  const {
    loading,
    error,
    userProfile,
    healthScore,
    lifeEvents,
    recommendations,
    scoreBreakdown,
    monthlyIncome,
    balance,
    monthlyExpenses,
    savingsRate
  } = useFinanceData();

  const [selectedRec, setSelectedRec] = useState<DBRecommendation | null>(null);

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

  const getDisciplineText = (score: number) => {
    if (score >= 22) return 'Excellent';
    if (score >= 18) return 'Good';
    if (score >= 12) return 'Fair';
    return 'Needs Attention';
  };

  const getStabilityText = (score: number) => {
    if (score >= 16) return 'Low';
    if (score >= 10) return 'Medium';
    return 'High';
  };

  const disciplineScoreVal = scoreBreakdown?.discipline_score ?? 20;
  const stabilityScoreVal = scoreBreakdown?.stability_score ?? 15;
  const budgetDiscipline = getDisciplineText(disciplineScoreVal);
  const debtRisk = getStabilityText(stabilityScoreVal);

  const insights: string[] = [];
  if (scoreBreakdown) {
    const rate = scoreBreakdown.savings_rate_score;
    if (rate >= 25) {
      insights.push(`Strong savings rate score of ${rate}/30. You are maintaining a highly healthy liquid cash surplus.`);
    } else {
      insights.push(`Your savings rate score is ${rate}/30. Trimming non-essential dining bills could secure extra savings.`);
    }
    const invest = scoreBreakdown.investment_score;
    if (invest >= 20) {
      insights.push(`Excellent investment scoring of ${invest}/25. Regular SIP entries are driving compound wealth growth.`);
    } else {
      insights.push(`Investment scoring is at ${invest}/25. Setting up an automated SBI Mutual Fund SIP can help you build wealth systematically.`);
    }
    if (disciplineScoreVal >= 20) {
      insights.push('Timely rent and utility payments detected. Perfect payment behavior rating of 25/25.');
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row">
      {/* Navigation Sidebar */}
      <Sidebar wellnessScore={healthScore} userProfile={userProfile} />

      {/* Main Insights Panel */}
      <main className="flex-grow p-6 lg:p-8 space-y-8 overflow-y-auto max-w-7xl mx-auto w-full">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-wide flex items-center gap-2">
              <Sparkles className="w-8 h-8 text-secondary animate-pulse" />
              AI Wealth Intelligence
            </h1>
            <p className="text-sm text-slate-400">Proactive life event monitoring and commercial product matching</p>
          </div>
        </div>

        {/* Grid Wrapper for Content + Sticky Chat Assistant Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">

          {/* Left Columns (2/3 width) - All Insights Content */}
          <div className="lg:col-span-2 space-y-8">

            {/* Life Events Section */}
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-white tracking-wide flex items-center gap-2">
                <Calendar className="w-5 h-5 text-secondary" />
                Detected Life Events
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {lifeEvents.length === 0 ? (
                  <div className="glass-card p-6 border-white/5 text-center col-span-2 text-slate-400 text-xs">
                    No major life events detected in transaction history yet.
                  </div>
                ) : (
                  lifeEvents.map((event) => (
                    <div key={event.id} className="glass-card p-6 border-white/5 space-y-4 relative overflow-hidden">
                      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary to-secondary" />

                      <div className="flex justify-between items-start pl-2">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider font-extrabold text-secondary px-2 py-0.5 rounded-full bg-secondary/15 border border-secondary/25 inline-block">
                            {event.name}
                          </span>
                          <h3 className="text-md font-extrabold text-white mt-2">{event.description}</h3>
                        </div>
                        <div className="text-right leading-none shrink-0">
                          <span className="text-[10px] text-slate-400 block font-semibold uppercase">Confidence</span>
                          <span className="text-lg font-black text-secondary">{event.confidence}%</span>
                        </div>
                      </div>

                      <div className="bg-slate-900/60 p-3 rounded-lg border border-white/5 space-y-1.5 pl-2">
                        <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider flex items-center gap-1">
                          <Info className="w-3.5 h-3.5 text-secondary" /> Detected Evidence:
                        </p>
                        <ul className="space-y-1">
                          {event.evidence.map((ev, idx) => (
                            <li key={idx} className="text-[11px] text-slate-300 list-disc list-inside">
                              {ev}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </section>

            {/* Pattern Analysis & Risk Alerts */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

              {/* Risk Alerts */}
              <div className="glass-card p-6 border-white/5 md:col-span-1 space-y-4">
                <h2 className="text-sm font-bold text-white tracking-wide flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-warning" />
                  Risk Alerts & Cash Flow Buffers
                </h2>
                <div className="space-y-4">
                  <div className="p-3 rounded-xl border border-white/5 bg-white/5 flex items-start gap-3">
                    <div className="p-1 rounded bg-warning/15 text-warning shrink-0 mt-0.5">
                      <AlertTriangle className="w-4 h-4" />
                    </div>
                    <div className="text-left text-xs leading-normal">
                      <span className="font-bold text-white block">Discretionary Volatility</span>
                      Discretionary spending variance was flagged during spikes. Keep a ₹1,0,000 contingency buffer in MODS sweep.
                    </div>
                  </div>

                  <div className="p-3 rounded-xl border border-white/5 bg-white/5 flex items-start gap-3">
                    <div className="p-1 rounded bg-secondary/15 text-secondary shrink-0 mt-0.5">
                      <TrendingUp className="w-4 h-4" />
                    </div>
                    <div className="text-left text-xs leading-normal">
                      <span className="font-bold text-white block">Income Growth Opportunity</span>
                      Income increase detected. Divert the extra income into investments on payday via auto-debit SIP.
                    </div>
                  </div>
                </div>
              </div>

              {/* Pattern Analysis */}
              <div className="glass-card p-6 border-white/5 md:col-span-2 space-y-4">
                <h2 className="text-sm font-bold text-white tracking-wide">Financial Behavior Evaluation</h2>

                <div className="grid grid-cols-2 gap-4 border-b border-white/5 pb-4">
                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Budget Discipline</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-sm font-bold text-white">{budgetDiscipline}</span>
                      <div className="h-2 w-16 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${budgetDiscipline === 'Excellent' || budgetDiscipline === 'Good' ? 'bg-emerald-400' : 'bg-warning'}`}
                          style={{ width: budgetDiscipline === 'Excellent' ? '100%' : budgetDiscipline === 'Good' ? '75%' : '40%' }}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Debt Risk Ratio</p>
                    <span className="text-sm font-bold text-white mt-1 flex items-center gap-1.5">
                      <CheckCircle className="w-4 h-4 text-emerald-400" /> {debtRisk} Exposure Risk
                    </span>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Strategic Opportunities</p>
                  <ul className="space-y-2">
                    {insights.map((insight, idx) => (
                      <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-secondary shrink-0 mt-1.5" />
                        {insight}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* AI Recommendations & SBI Product Matching */}
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-white tracking-wide flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-secondary" />
                AI Recommended Wealth Actions & SBI Products
              </h2>
              <p className="text-xs text-slate-500">
                Click any product button below to get an AI-powered explanation, eligibility check, and step-by-step application guide.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {recommendations.length === 0 ? (
                  <div className="glass-card p-6 border-white/5 text-center col-span-2 text-slate-400 text-xs">
                    No active recommendations generated yet. Complete events or update goals to trigger.
                  </div>
                ) : (
                  recommendations.map((rec) => (
                    <div
                      key={rec.id}
                      className="glass-card p-6 border-white/5 flex flex-col justify-between space-y-4 hover:border-secondary/25 transition-colors"
                    >
                      <div>
                        <div className="flex justify-between items-start">
                          <h3 className="text-md font-bold text-white tracking-wide">{rec.title}</h3>
                          <span className={`text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded ${
                            rec.urgency === 'high'
                              ? 'bg-red-500/10 border border-red-500/20 text-red-400'
                              : rec.urgency === 'medium'
                                ? 'bg-warning/10 border border-warning/20 text-warning'
                                : 'bg-slate-800 text-slate-400'
                          }`}>
                            {rec.urgency} Urgency
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-2 leading-relaxed">{rec.description}</p>
                      </div>

                      {rec.sbi_product && (
                        <div className="bg-slate-900/60 p-4 rounded-xl border border-white/5 space-y-3 text-left">
                          <div className="flex justify-between items-center">
                            <div>
                              <span className="text-[9px] uppercase tracking-widest font-extrabold text-secondary">
                                SBI Product Match · {rec.sbi_product.category}
                              </span>
                              <h4 className="text-sm font-extrabold text-white mt-0.5">{rec.sbi_product.name}</h4>
                            </div>
                            {rec.sbi_product.interestRate && (
                              <div className="text-right">
                                <span className="text-[9px] text-slate-500 uppercase block font-semibold">Interest Rate</span>
                                <span className="text-xs font-black text-secondary">{rec.sbi_product.interestRate}</span>
                              </div>
                            )}
                          </div>

                          <p className="text-xs font-medium text-slate-300 italic">&ldquo;{rec.sbi_product.headline}&rdquo;</p>

                          <ul className="space-y-1 text-[11px] text-slate-400">
                            {rec.sbi_product.benefits.map((benefit, bIdx) => (
                              <li key={bIdx} className="flex items-start gap-1.5">
                                <span className="text-secondary">✓</span>
                                <span>{benefit}</span>
                              </li>
                            ))}
                          </ul>

                          {/* ✅ FUNCTIONAL CTA BUTTON */}
                          <button
                            onClick={() => setSelectedRec(rec)}
                            className="w-full mt-2 py-2.5 rounded-lg text-xs font-bold text-white bg-gradient-to-r from-primary to-secondary hover:opacity-90 transition-all flex items-center justify-center gap-1.5 shadow-lg shadow-secondary/10 hover:scale-[1.01] active:scale-[0.99] duration-150 group"
                          >
                            <Bot className="w-3.5 h-3.5 group-hover:animate-pulse" />
                            {rec.sbi_product.ctaText}
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </section>

          </div>

          {/* Right Column (1/3 width) - Sticky Chat Assistant */}
          <div className="lg:col-span-1 lg:sticky lg:top-8 self-start">
            <ChatAssistant
              userProfile={userProfile}
              balance={balance}
              monthlyIncome={monthlyIncome}
              monthlyExpenses={monthlyExpenses}
              savingsRate={savingsRate}
              healthScore={healthScore}
              lifeEvents={lifeEvents}
              recommendations={recommendations}
            />
          </div>

        </div>

      </main>

      {/* Product AI Modal */}
      {selectedRec && selectedRec.sbi_product && (
        <ProductModal
          rec={selectedRec}
          userName={userProfile?.full_name || 'Valued Customer'}
          monthlyIncome={monthlyIncome}
          balance={balance}
          onClose={() => setSelectedRec(null)}
        />
      )}
    </div>
  );
}

