'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import { useFinanceData } from '@/hooks/useFinanceData';
import { saveUserProfile, clearUserSandboxData, seedDemoTransactionsIfEmpty } from '@/services/dbService';
import { auth } from '@/lib/firebase';
import { updateProfile } from 'firebase/auth';
import { 
  User, 
  Mail, 
  Phone, 
  Calendar, 
  Briefcase, 
  MapPin, 
  Save, 
  RefreshCw, 
  AlertCircle, 
  CheckCircle2,
  BrainCircuit,
  Sliders,
  DollarSign
} from 'lucide-react';

type EmploymentTypeUnion = 'Student' | 'Salaried' | 'Self-employed' | 'Business Owner' | 'Retired';

export default function ProfilePage() {
  const { loading, error, userProfile, healthScore, refetch } = useFinanceData();

  // Basic Information
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [dob, setDob] = useState('');
  const [occupation, setOccupation] = useState('');
  const [city, setCity] = useState('');

  // Financial parameters
  const [monthlyIncome, setMonthlyIncome] = useState(120000);
  const [monthlyFixedExpenses, setMonthlyFixedExpenses] = useState(30000);
  const [monthlySavings, setMonthlySavings] = useState(20000);
  const [employmentType, setEmploymentType] = useState<EmploymentTypeUnion>('Salaried');

  // Spending Preferences
  const [spendingPreferences, setSpendingPreferences] = useState({
    Food: 12000,
    Shopping: 15000,
    Transport: 5000,
    Entertainment: 6000,
    Bills: 5000,
    Investments: 15000
  });

  // AI permissions
  const [aiPermissions, setAiPermissions] = useState({
    analyzeBehavior: true,
    generateInsights: true,
    sendRecommendations: true
  });

  const [reseedSandbox, setReseedSandbox] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [seedingStatus, setSeedingStatus] = useState('');
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Sync state with userProfile when loaded
  useEffect(() => {
    if (userProfile) {
      setFullName(userProfile.full_name || '');
      setMobile(userProfile.mobile || '');
      setDob(userProfile.dob || '');
      setOccupation(userProfile.occupation || '');
      setCity(userProfile.city || '');
      setMonthlyIncome(userProfile.monthlyIncome ?? 120000);
      setMonthlyFixedExpenses(userProfile.monthlyFixedExpenses ?? 30000);
      setMonthlySavings(userProfile.monthlySavings ?? 20000);
      setEmploymentType((userProfile.employmentType as EmploymentTypeUnion) || 'Salaried');

      if (userProfile.spendingPreferences) {
        setSpendingPreferences({
          Food: userProfile.spendingPreferences.Food ?? 12000,
          Shopping: userProfile.spendingPreferences.Shopping ?? 15000,
          Transport: userProfile.spendingPreferences.Transport ?? 5000,
          Entertainment: userProfile.spendingPreferences.Entertainment ?? 6000,
          Bills: userProfile.spendingPreferences.Bills ?? 5000,
          Investments: userProfile.spendingPreferences.Investments ?? 15000
        });
      }

      if (userProfile.aiPermissions) {
        setAiPermissions({
          analyzeBehavior: !!userProfile.aiPermissions.analyzeBehavior,
          generateInsights: !!userProfile.aiPermissions.generateInsights,
          sendRecommendations: !!userProfile.aiPermissions.sendRecommendations
        });
      }
    }
  }, [userProfile]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth.currentUser) {
      setSaveError('No authenticated session found.');
      return;
    }

    setIsSaving(true);
    setSaveError(null);
    setSaveSuccess(false);
    setSeedingStatus('Updating profile settings...');

    try {
      const userId = auth.currentUser.uid;
      const email = auth.currentUser.email || '';

      // 1. Update Firebase Auth display name if changed
      if (fullName !== auth.currentUser.displayName) {
        await updateProfile(auth.currentUser, { displayName: fullName });
      }

      // 2. Assemble updated structures
      const onboardingData = {
        fullName,
        email,
        mobile,
        dob,
        occupation,
        city,
        monthlyIncome,
        monthlyFixedExpenses,
        monthlySavings,
        employmentType,
        goals: userProfile?.onboarding?.goals && userProfile.onboarding.goals.length > 0 ? userProfile.onboarding.goals : ['Emergency Fund'],
        customGoal: userProfile?.onboarding?.customGoal || '',
        existingProducts: userProfile?.onboarding?.existingProducts && userProfile.onboarding.existingProducts.length > 0 ? userProfile.onboarding.existingProducts : ['Savings Account'],
        spendingPreferences,
        aiPermissions
      };

      const profileData = {
        full_name: fullName,
        mobile,
        dob,
        occupation,
        city,
        monthlyIncome,
        monthlyFixedExpenses,
        monthlySavings,
        employmentType,
        spendingPreferences,
        aiPermissions,
        onboarding: onboardingData
      };

      // 3. Save to Firestore
      const finalProfileData = {
        ...profileData,
        onboarded: true
      };
      await saveUserProfile(userId, finalProfileData);

      // 4. Optionally clear and re-seed transactions (forced if first-time onboarding)
      const isFirstTimeOnboarding = !userProfile?.onboarded;
      if (reseedSandbox || isFirstTimeOnboarding) {
        if (isFirstTimeOnboarding) {
          setSeedingStatus('Initializing transaction database for first time...');
        } else {
          setSeedingStatus('Clearing old transaction database...');
          await clearUserSandboxData(userId);
        }
        
        setSeedingStatus('Re-generating 12 months of scaled expenditures...');
        await seedDemoTransactionsIfEmpty(userId, onboardingData);
        
        setReseedSandbox(false);
      }

      // 5. Refetch and show success
      refetch();
      setSaveSuccess(true);
      
      // Auto fade success message
      setTimeout(() => {
        setSaveSuccess(false);
      }, 4000);

    } catch (err: unknown) {
      console.error('Failed to save profile:', err);
      const errMsg = err instanceof Error ? err.message : 'An error occurred while saving.';
      setSaveError(errMsg);
    } finally {
      setIsSaving(false);
      setSeedingStatus('');
    }
  };

  const handleSliderChange = (key: string, value: number) => {
    setSpendingPreferences(prev => ({
      ...prev,
      [key]: value
    }));
  };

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
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col lg:flex-row">
      <Sidebar wellnessScore={healthScore} userProfile={userProfile} />

      <main className="flex-grow p-6 lg:p-8 space-y-6 overflow-y-auto max-w-7xl mx-auto w-full">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/5 pb-6">
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-wide">User Details Settings</h1>
            <p className="text-sm text-slate-400">Manage personal details, financial profiles, and sandboxing parameters</p>
          </div>
        </div>

        {/* Form Messages */}
        {saveError && (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{saveError}</span>
          </div>
        )}

        {saveSuccess && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 flex items-start gap-2.5 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>Profile and sandbox configurations updated successfully!</span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* COLUMN 1: Basic Information */}
            <div className="glass-card p-6 border-white/5 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                <User className="w-4 h-4 text-secondary" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Basic Information</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Email (Read-Only)</label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="email"
                      disabled
                      value={userProfile?.email || ''}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-900/30 border border-white/5 rounded-xl text-sm text-slate-500 cursor-not-allowed"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Mobile Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="tel"
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                      placeholder="+91 XXXXX XXXXX"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Date of Birth</label>
                  <div className="relative">
                    <Calendar className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="date"
                      required
                      value={dob}
                      onChange={(e) => setDob(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Occupation</label>
                  <div className="relative">
                    <Briefcase className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={occupation}
                      onChange={(e) => setOccupation(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">City</label>
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-3 w-4 h-4 text-slate-500" />
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* COLUMN 2: Employment & Finance */}
            <div className="glass-card p-6 border-white/5 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                <DollarSign className="w-4 h-4 text-secondary" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Financial Profile</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Income (₹)</label>
                  <input
                    type="number"
                    required
                    value={monthlyIncome}
                    onChange={(e) => setMonthlyIncome(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Fixed Expenses (₹)</label>
                  <input
                    type="number"
                    required
                    value={monthlyFixedExpenses}
                    onChange={(e) => setMonthlyFixedExpenses(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Savings (₹)</label>
                  <input
                    type="number"
                    required
                    value={monthlySavings}
                    onChange={(e) => setMonthlySavings(Number(e.target.value))}
                    className="w-full px-4 py-2.5 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">Employment Type</label>
                <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                  {['Student', 'Salaried', 'Self-employed', 'Business Owner', 'Retired'].map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setEmploymentType(type as EmploymentTypeUnion)}
                      className={`py-2 px-1.5 rounded-xl border text-[11px] font-semibold text-center transition-all ${
                        employmentType === type 
                          ? 'bg-secondary/20 border-secondary text-white glow-cyan/10' 
                          : 'bg-slate-900/60 border-white/10 text-slate-400 hover:border-white/20'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>
            </div>

          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            
            {/* COLUMN 3: Spending Preferences Sliders */}
            <div className="glass-card p-6 border-white/5 space-y-4">
              <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                <Sliders className="w-4 h-4 text-secondary" />
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">Spending Preferences</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 bg-white/5 border border-white/5 p-4 rounded-xl">
                {[
                  { key: 'Food', label: 'Food & Groceries', max: 50000, step: 1000 },
                  { key: 'Shopping', label: 'Shopping & Apparel', max: 50000, step: 1000 },
                  { key: 'Transport', label: 'Transit & Fuel', max: 30000, step: 500 },
                  { key: 'Entertainment', label: 'Entertainment & Leisure', max: 30000, step: 500 },
                  { key: 'Bills', label: 'Bills & Utilities', max: 40000, step: 500 },
                  { key: 'Investments', label: 'SIP & Investments', max: 100000, step: 1000 }
                ].map((cat) => {
                  const currentVal = spendingPreferences[cat.key as keyof typeof spendingPreferences];
                  return (
                    <div key={cat.key} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-bold text-slate-300">{cat.label}</span>
                        <span className="font-black text-secondary">₹{currentVal.toLocaleString('en-IN')}</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max={cat.max}
                        step={cat.step}
                        value={currentVal}
                        onChange={(e) => handleSliderChange(cat.key, Number(e.target.value))}
                        className="w-full accent-secondary h-1.5 bg-slate-900 rounded-lg cursor-pointer"
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* COLUMN 4: AI permissions & Save Controls */}
            <div className="glass-card p-6 border-white/5 flex flex-col justify-between h-full space-y-4">
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-white/5 pb-3">
                  <BrainCircuit className="w-4 h-4 text-secondary" />
                  <h3 className="text-sm font-bold text-white uppercase tracking-wider">AI Consents</h3>
                </div>

                <div className="grid grid-cols-1 gap-2.5">
                  {[
                    { key: 'analyzeBehavior', title: 'Analyze financial behavior', desc: 'Computes Wellness Index scores.' },
                    { key: 'generateInsights', title: 'Generate personalized insights', desc: 'Powers Gemini AI advisory chat.' },
                    { key: 'sendRecommendations', title: 'Send proactive recommendations', desc: 'Bespoke matching of SBI portfolios.' }
                  ].map((perm) => {
                    const val = aiPermissions[perm.key as keyof typeof aiPermissions];
                    return (
                      <div
                        key={perm.key}
                        onClick={() => setAiPermissions(prev => ({ ...prev, [perm.key]: !val }))}
                        className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          val 
                            ? 'bg-secondary/10 border-secondary/40 text-white' 
                            : 'bg-slate-900/60 border-white/10 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <div className="text-left leading-tight">
                          <span className="text-xs font-bold block">{perm.title}</span>
                          <span className="text-[10px] text-slate-400 block mt-0.5">{perm.desc}</span>
                        </div>
                        <div className={`w-9 h-5.5 rounded-full p-0.5 flex items-center transition-all ${val ? 'bg-secondary' : 'bg-slate-800'}`}>
                          <div className={`w-4 h-4 bg-white rounded-full transition-all ${val ? 'translate-x-3.5' : 'translate-x-0'}`} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Action and Seeding controls */}
              <div className="space-y-4 pt-4 border-t border-white/5">
                <div 
                  onClick={() => setReseedSandbox(!reseedSandbox)}
                  className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                    reseedSandbox 
                      ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' 
                      : 'bg-slate-900/60 border-white/10 text-slate-400 hover:border-white/20'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={reseedSandbox}
                    onChange={() => {}} // handled by click of container
                    className="mt-1 accent-amber-500 cursor-pointer"
                  />
                  <div className="text-left text-[11px] leading-normal">
                    <span className="font-bold text-white block">Re-generate Transaction Sandbox History</span>
                    Check this to clear your current database and seed 12 months of fresh credit/debits matching your new income and slider configurations.
                  </div>
                </div>

                <div className="flex gap-4">
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex-grow py-3 px-6 rounded-xl font-bold bg-gradient-to-r from-primary to-secondary hover:opacity-95 text-white flex items-center justify-center gap-2 hover:scale-[1.01] transition-all disabled:opacity-50 disabled:cursor-wait"
                  >
                    {isSaving ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" />
                        <span>{seedingStatus || 'Saving changes...'}</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-4.5 h-4.5" />
                        <span>Save Profile Changes</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

            </div>

          </div>
        </form>

      </main>
    </div>
  );
}
