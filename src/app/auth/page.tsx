'use client';

import React, { useState } from 'react';

import { 
  ArrowRight, 
  ShieldCheck, 
  Mail, 
  Lock, 
  User, 
  Eye, 
  EyeOff, 
  AlertCircle,
  CheckCircle2,
  Calendar,
  ChevronLeft,
  Briefcase,
  MapPin,
  Phone,
  Coins,
  GraduationCap,
  Home,
  Car,
  ShieldAlert,
  Compass,
  PlusCircle,
  Check
} from 'lucide-react';
import Link from 'next/link';
import { seedDemoTransactionsIfEmpty, createUserProfile, fetchUserProfile } from '@/services/dbService';
import { auth } from '@/lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';

type EmploymentTypeUnion = 'Student' | 'Salaried' | 'Self-employed' | 'Business Owner' | 'Retired';

export default function AuthPage() {
  
  // Auth mode toggle
  const [isRegister, setIsRegister] = useState(false);

  React.useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('mode') === 'register' || params.get('register') === 'true') {
        setIsRegister(true);
      }
    }
  }, []);
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  
  // UI Messages
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  
  // Sandbox state
  const [authType, setAuthType] = useState<'demo' | 'email' | null>(null);

  // Onboarding Wizard states
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);
  const [registeredUserId, setRegisteredUserId] = useState<string | null>(null);

  const [onboardingData, setOnboardingData] = useState({
    fullName: '',
    email: '',
    mobile: '',
    dob: '',
    occupation: '',
    city: '',
    monthlyIncome: 120000,
    monthlyFixedExpenses: 30000,
    monthlySavings: 20000,
    employmentType: 'Salaried' as EmploymentTypeUnion,
    goals: [] as string[],
    customGoal: '',
    existingProducts: [] as string[],
    spendingPreferences: {
      Food: 12000,
      Shopping: 15000,
      Transport: 5000,
      Entertainment: 6000,
      Bills: 5000,
      Investments: 15000
    },
    aiPermissions: {
      analyzeBehavior: true,
      generateInsights: true,
      sendRecommendations: true
    }
  });

  const handleGoogleAuth = async () => {
    setIsLoading(true);
    setAuthType('email');
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      if (!user) {
        throw new Error('Google Sign-in failed to return a user object.');
      }

      // Check if the user document already exists in Firestore
      let profile = await fetchUserProfile(user.uid);

      if (!profile) {
        profile = await createUserProfile(user.uid, user.email || '', user.displayName || 'Valued User', { isGoogleUser: true });
      }

      setSuccessMessage('Logged in with Google! Loading wealth cockpit...');
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1000);
    } catch (error: unknown) {
      console.error('Google Sign-in Error:', error);
      const errMsg = error instanceof Error ? error.message : 'An error occurred during Google Sign-in.';
      setErrorMessage(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setAuthType('email');
    setErrorMessage(null);
    setSuccessMessage(null);

    // Basic Validations
    if (!email || !password) {
      setErrorMessage('Please fill in all required fields.');
      setIsLoading(false);
      return;
    }

    if (isRegister && !fullName) {
      setErrorMessage('Please enter your full name for registration.');
      setIsLoading(false);
      return;
    }

    if (password.length < 6) {
      setErrorMessage('Password must be at least 6 characters long.');
      setIsLoading(false);
      return;
    }

    try {
      if (isRegister) {
        // --- REGISTRATION FLOW ---
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const authUser = userCredential.user;
        
        if (!authUser) {
          throw new Error('Registration succeeded, but user object was not returned.');
        }

        // Set user profile display name in Firebase Auth
        await updateProfile(authUser, { displayName: fullName });

        // 1. Create public profile in the public 'users' collection in Firestore
        await createUserProfile(authUser.uid, email, fullName);

        setRegisteredUserId(authUser.uid);
        setOnboardingData(prev => ({
          ...prev,
          fullName: fullName,
          email: email
        }));

        setSuccessMessage('Account created successfully! Preparing onboarding wizard...');
        setIsLoading(false);
        
        setTimeout(() => {
          setSuccessMessage(null);
          setShowOnboarding(true);
        }, 1200);

      } else {
        // --- LOGIN FLOW ---
        await signInWithEmailAndPassword(auth, email, password);

        setSuccessMessage('Authentication successful! Loading your wealth cockpit...');
        
        setTimeout(() => {
          window.location.href = '/dashboard';
        }, 1000);
      }
    } catch (error: unknown) {
      console.error('Email Auth Error:', error);
      const errMsg = error instanceof Error ? error.message : 'An error occurred during authentication.';
      setErrorMessage(errMsg);
      setIsLoading(false);
    }
  };

  // Onboarding logic helpers
  const handleNextStep = () => {
    if (onboardingStep === 1) {
      if (!onboardingData.fullName || !onboardingData.dob || !onboardingData.occupation || !onboardingData.city) {
        setErrorMessage('Please fill in all basic information fields to proceed.');
        return;
      }
    }
    setErrorMessage(null);
    setOnboardingStep(prev => prev + 1);
  };

  const handlePrevStep = () => {
    setErrorMessage(null);
    setOnboardingStep(prev => prev - 1);
  };

  const handleToggleGoal = (goal: string) => {
    setOnboardingData(prev => {
      if (prev.goals.includes(goal)) {
        return { ...prev, goals: prev.goals.filter(g => g !== goal) };
      } else {
        return { ...prev, goals: [...prev.goals, goal] };
      }
    });
  };

  const handleToggleProduct = (product: string) => {
    if (product === 'None') {
      setOnboardingData(prev => ({
        ...prev,
        existingProducts: ['None']
      }));
    } else {
      setOnboardingData(prev => {
        const filtered = prev.existingProducts.filter(p => p !== 'None');
        if (filtered.includes(product)) {
          return { ...prev, existingProducts: filtered.filter(p => p !== product) };
        } else {
          return { ...prev, existingProducts: [...filtered, product] };
        }
      });
    }
  };

  const handleCompleteOnboarding = async () => {
    if (!registeredUserId) {
      setErrorMessage('User context lost. Please refresh and log in.');
      return;
    }
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage('Constructing your personalized sandbox database...');
    
    try {
      // Seed dynamically scaled transactions, create custom goals and products
      await seedDemoTransactionsIfEmpty(registeredUserId, onboardingData);
      setSuccessMessage('Personalized Sandbox built! Directing to wealth command center...');
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 1500);
    } catch (err: unknown) {
      console.error('Error during onboarding compilation:', err);
      const errMsg = err instanceof Error ? err.message : 'Failed to complete sandbox setup. Please try again.';
      setErrorMessage(errMsg);
      setIsLoading(false);
    }
  };

  // Dynamic sliders for Spending Preferences
  const spendingCategories = [
    { key: 'Food', label: 'Food & Groceries', max: 50000, step: 1000 },
    { key: 'Shopping', label: 'Shopping & Apparel', max: 50000, step: 1000 },
    { key: 'Transport', label: 'Transit & Fuel', max: 30000, step: 500 },
    { key: 'Entertainment', label: 'Entertainment & Leisure', max: 30000, step: 500 },
    { key: 'Bills', label: 'Bills & Utilities', max: 40000, step: 500 },
    { key: 'Investments', label: 'SIP & Investments', max: 100000, step: 1000 }
  ];

  return (
    <div className="relative min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6">
      
      {/* Background Gradients */}
      <div className="absolute top-[20%] left-[20%] w-[500px] h-[500px] rounded-full bg-primary/10 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[20%] w-[500px] h-[500px] rounded-full bg-secondary/10 blur-[130px] pointer-events-none" />
      
      {/* Back Link */}
      <div className="absolute top-8 left-8 z-10">
        <Link href="/" className="text-sm font-semibold text-slate-400 hover:text-white transition-colors flex items-center gap-2">
          ← Back to Landing
        </Link>
      </div>

      <div className={`relative w-full z-10 my-8 transition-all duration-300 ${showOnboarding ? 'max-w-2xl' : 'max-w-md'}`}>
        
        {/* Brand Banner */}
        <div className="text-center mb-6">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-to-tr from-primary to-secondary items-center justify-center font-black text-white text-xl tracking-wider glow-cyan mb-3">
            SBI
          </div>
          <h2 className="text-2xl font-black text-white">Access LifePilot AI</h2>
          <p className="text-xs text-slate-400 mt-1">Empowering Your Financial Milestones Smartly</p>
        </div>

        {/* Form Messages */}
        {errorMessage && (
          <div className="mb-4 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-xs text-red-400 flex items-start gap-2.5 max-w-md mx-auto">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="mb-4 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-400 flex items-start gap-2.5 max-w-md mx-auto">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* Main Interface Content */}
        {!showOnboarding ? (
          /* STANDARD AUTH CARD */
          <div className="glass-card p-8 border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
            <h3 className="text-lg font-bold text-white mb-1">
              {isRegister ? 'Create Your Account' : 'Welcome Back'}
            </h3>
            <p className="text-xs text-slate-400 mb-6">
              {isRegister 
                ? 'Register to initialize your personalized financial sandbox.' 
                : 'Sign in to access your proactive wealth management dashboard.'}
            </p>

            <form onSubmit={handleEmailAuth} className="space-y-4">
              {/* Full Name (Only for registration) */}
              {isRegister && (
                <div className="space-y-1">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Full Name</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter full name"
                      disabled={isLoading}
                      className="w-full pl-10 pr-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                    />
                  </div>
                </div>
              )}

              {/* Email Address */}
              <div className="space-y-1">
                <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Email Address</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    disabled={isLoading}
                    className="w-full pl-10 pr-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1">
                <div className="flex justify-between items-center">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Password</label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500">
                    <Lock className="w-4 h-4" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={isLoading}
                    className="w-full pl-10 pr-10 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-white transition-colors"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className={`
                  w-full py-3.5 px-6 rounded-xl font-bold transition-all flex items-center justify-center gap-2 border bg-gradient-to-r from-primary to-secondary hover:opacity-95 text-white border-transparent shadow-[0_4px_15px_rgba(0,164,228,0.2)] hover:scale-[1.01]
                  ${isLoading && authType === 'email' ? 'opacity-70 cursor-wait' : ''}
                `}
              >
                <span>
                  {isLoading && authType === 'email'
                    ? (isRegister ? 'Creating Sandbox Profile...' : 'Checking Credentials...')
                    : (isRegister ? 'Register & Build Sandbox' : 'Sign In')}
                </span>
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            {/* Toggle register/login links */}
            <div className="mt-5 text-center text-xs">
              <span className="text-slate-400">
                {isRegister ? 'Already have an account?' : "Don't have an account?"}
              </span>{' '}
              <button
                onClick={() => {
                  setIsRegister(!isRegister);
                  setErrorMessage(null);
                  setSuccessMessage(null);
                }}
                disabled={isLoading}
                className="text-secondary font-bold hover:underline transition-all"
              >
                {isRegister ? 'Log In' : 'Register Now'}
              </button>
            </div>

            {/* Divider */}
            <div className="flex items-center my-5">
              <div className="flex-grow border-t border-white/5" />
              <span className="text-[9px] text-slate-500 px-3 uppercase tracking-widest font-semibold">Or fast access</span>
              <div className="flex-grow border-t border-white/5" />
            </div>

            {/* Google Login Button */}
            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isLoading}
              className="w-full py-3.5 px-6 rounded-xl font-semibold transition-all border border-white/10 bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center gap-3 hover:scale-[1.01] mb-3"
            >
              <svg className="w-4.5 h-4.5 shrink-0" viewBox="0 0 24 24">
                <path d="M21.35,11.1H12v2.7h5.38C17.15,14.88,15.73,16.5,13.88,16.74v2.7h3.76C19.78,17.47,21.35,14.54,21.35,11.1z" fill="#4285F4" />
                <path d="M12,21.35c2.53,0,4.65-0.84,6.2-2.28l-3.76-2.7c-1.04,0.7-2.38,1.11-4.44,1.11c-3.42,0-6.3-2.32-7.34-5.43H1.14v2.8C2.69,18.06,7.02,21.35,12,21.35z" fill="#34A853" />
                <path d="M4.66,12.08c-0.27-0.8-0.42-1.66-0.42-2.55s0.15-1.75,0.42-2.55V4.18H1.14C0.41,5.63,0,7.27,0,9.53s0.41,3.9,1.14,5.35L4.66,12.08z" fill="#FBBC05" />
                <path d="M12,4.28c1.38,0,2.62,0.47,3.59,1.4l2.69-2.69C16.65,1.52,14.53,0.65,12,0.65C7.02,0.65,2.69,3.94,1.14,6.98l3.52,2.8C5.7,6.67,8.58,4.28,12,4.28z" fill="#EA4335" />
              </svg>
              <span>Continue with Google</span>
            </button>


          </div>
        ) : (
          /* ONBOARDING WIZARD */
          <div className="glass-card p-8 border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
            
            {/* Step Indicators */}
            <div className="mb-8">
              <div className="flex justify-between items-center text-xs text-slate-400 mb-3">
                <span className="font-bold text-secondary uppercase tracking-widest">User Onboarding Wizard</span>
                <span className="font-semibold">Step {onboardingStep} of 6</span>
              </div>
              <div className="w-full h-1 bg-white/5 rounded-full overflow-hidden flex gap-1">
                {[1, 2, 3, 4, 5, 6].map((s) => (
                  <div 
                    key={s} 
                    className={`flex-grow h-full rounded-full transition-all duration-300 ${
                      s <= onboardingStep ? 'bg-gradient-to-r from-primary to-secondary' : 'bg-white/10'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* STEP 1: BASIC INFORMATION */}
            {onboardingStep === 1 && (
              <div className="space-y-4 animate-fadeIn">
                <div>
                  <h3 className="text-lg font-bold text-white">Step 1: Basic Information</h3>
                  <p className="text-xs text-slate-400">Let&apos;s finalize your personal profile details.</p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Full Name</label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                      <input 
                        type="text"
                        required
                        value={onboardingData.fullName}
                        onChange={(e) => setOnboardingData({...onboardingData, fullName: e.target.value})}
                        className="w-full pl-10 pr-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                        placeholder="Aditya Sharma"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Email Address</label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                      <input 
                        type="email"
                        disabled
                        value={onboardingData.email}
                        className="w-full pl-10 pr-4 py-3 bg-slate-900/30 border border-white/5 rounded-xl text-sm text-slate-500 cursor-not-allowed"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Mobile Number (Optional)</label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                      <input 
                        type="tel"
                        value={onboardingData.mobile}
                        onChange={(e) => setOnboardingData({...onboardingData, mobile: e.target.value})}
                        className="w-full pl-10 pr-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                        placeholder="+91 9876543210"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Date of Birth</label>
                    <div className="relative">
                      <Calendar className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                      <input 
                        type="date"
                        required
                        value={onboardingData.dob}
                        onChange={(e) => setOnboardingData({...onboardingData, dob: e.target.value})}
                        className="w-full pl-10 pr-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all text-left"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Occupation</label>
                    <div className="relative">
                      <Briefcase className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                      <input 
                        type="text"
                        required
                        value={onboardingData.occupation}
                        onChange={(e) => setOnboardingData({...onboardingData, occupation: e.target.value})}
                        className="w-full pl-10 pr-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                        placeholder="Software Engineer, Consultant, etc."
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">City</label>
                    <div className="relative">
                      <MapPin className="absolute left-3.5 top-3.5 w-4 h-4 text-slate-500" />
                      <input 
                        type="text"
                        required
                        value={onboardingData.city}
                        onChange={(e) => setOnboardingData({...onboardingData, city: e.target.value})}
                        className="w-full pl-10 pr-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary transition-all"
                        placeholder="Mumbai, Bangalore, etc."
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: FINANCIAL PROFILE */}
            {onboardingStep === 2 && (
              <div className="space-y-4 animate-fadeIn">
                <div>
                  <h3 className="text-lg font-bold text-white">Step 2: Financial Profile</h3>
                  <p className="text-xs text-slate-400">Establish your baseline income and employment type.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Monthly Income (₹)</label>
                    <input 
                      type="number"
                      required
                      value={onboardingData.monthlyIncome}
                      onChange={(e) => setOnboardingData({...onboardingData, monthlyIncome: Number(e.target.value)})}
                      className="w-full px-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary"
                      placeholder="120000"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Fixed Expenses (₹)</label>
                    <input 
                      type="number"
                      required
                      value={onboardingData.monthlyFixedExpenses}
                      onChange={(e) => setOnboardingData({...onboardingData, monthlyFixedExpenses: Number(e.target.value)})}
                      className="w-full px-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary"
                      placeholder="30000"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Monthly Savings (₹)</label>
                    <input 
                      type="number"
                      required
                      value={onboardingData.monthlySavings}
                      onChange={(e) => setOnboardingData({...onboardingData, monthlySavings: Number(e.target.value)})}
                      className="w-full px-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary"
                      placeholder="20000"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold block">Employment Type</label>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                    {['Student', 'Salaried', 'Self-employed', 'Business Owner', 'Retired'].map((type) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => setOnboardingData({...onboardingData, employmentType: type as EmploymentTypeUnion})}
                        className={`p-3 rounded-xl border text-xs font-semibold text-center transition-all ${
                          onboardingData.employmentType === type 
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
            )}

            {/* STEP 3: FINANCIAL GOALS */}
            {onboardingStep === 3 && (
              <div className="space-y-4 animate-fadeIn">
                <div>
                  <h3 className="text-lg font-bold text-white">Step 3: Financial Goals</h3>
                  <p className="text-xs text-slate-400">Select one or more goals to structure your wealth targets.</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Buy a House', icon: Home },
                    { label: 'Buy a Car/Bike', icon: Car },
                    { label: 'Emergency Fund', icon: ShieldAlert },
                    { label: 'Child Education', icon: GraduationCap },
                    { label: 'Retirement', icon: Coins },
                    { label: 'Vacation', icon: Compass },
                    { label: 'Higher Education', icon: GraduationCap },
                    { label: 'Other', icon: PlusCircle }
                  ].map((g) => {
                    const isSelected = onboardingData.goals.includes(g.label);
                    const IconComp = g.icon;
                    return (
                      <button
                        key={g.label}
                        type="button"
                        onClick={() => handleToggleGoal(g.label)}
                        className={`p-4 rounded-xl border text-left flex flex-col justify-between h-28 transition-all ${
                          isSelected 
                            ? 'bg-secondary/20 border-secondary text-white glow-cyan/10' 
                            : 'bg-slate-900/60 border-white/10 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <div className={`p-1.5 rounded-lg w-fit ${isSelected ? 'bg-secondary/20 text-white' : 'bg-white/5 text-slate-400'}`}>
                          <IconComp className="w-4 h-4" />
                        </div>
                        <span className="text-xs font-bold leading-tight">{g.label}</span>
                      </button>
                    );
                  })}
                </div>

                {onboardingData.goals.includes('Other') && (
                  <div className="space-y-1 mt-2 animate-fadeIn">
                    <label className="text-[10px] text-slate-400 uppercase tracking-widest font-bold">Custom Goal Description</label>
                    <input 
                      type="text"
                      required
                      value={onboardingData.customGoal}
                      onChange={(e) => setOnboardingData({...onboardingData, customGoal: e.target.value})}
                      className="w-full px-4 py-3 bg-slate-900/60 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-secondary"
                      placeholder="e.g., Start a business, Pay off debt"
                    />
                  </div>
                )}
              </div>
            )}

            {/* STEP 4: EXISTING FINANCIAL PRODUCTS */}
            {onboardingStep === 4 && (
              <div className="space-y-4 animate-fadeIn">
                <div>
                  <h3 className="text-lg font-bold text-white">Step 4: Existing Financial Products</h3>
                  <p className="text-xs text-slate-400">Select any products you currently hold.</p>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    'Savings Account',
                    'Credit Card',
                    'Personal Loan',
                    'Home Loan',
                    'Insurance',
                    'Mutual Funds',
                    'Fixed Deposit',
                    'None'
                  ].map((p) => {
                    const isSelected = onboardingData.existingProducts.includes(p);
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => handleToggleProduct(p)}
                        className={`p-3 rounded-xl border text-center font-bold text-xs flex items-center justify-between transition-all ${
                          isSelected 
                            ? 'bg-secondary/20 border-secondary text-white' 
                            : 'bg-slate-900/60 border-white/10 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <span>{p}</span>
                        {isSelected && <Check className="w-4 h-4 text-secondary shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 5: SPENDING PREFERENCES */}
            {onboardingStep === 5 && (
              <div className="space-y-4 animate-fadeIn">
                <div>
                  <h3 className="text-lg font-bold text-white">Step 5: Spending Preferences</h3>
                  <p className="text-xs text-slate-400">Approximate your monthly spends (using sliders for precise configuration).</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-4 bg-white/5 border border-white/5 p-5 rounded-2xl">
                  {spendingCategories.map((cat) => {
                    const currentVal = onboardingData.spendingPreferences[cat.key as keyof typeof onboardingData.spendingPreferences];
                    return (
                      <div key={cat.key} className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-xs font-bold text-slate-300">{cat.label}</span>
                          <span className="text-xs font-black text-secondary">₹{currentVal.toLocaleString('en-IN')}</span>
                        </div>
                        <input 
                          type="range"
                          min="0"
                          max={cat.max}
                          step={cat.step}
                          value={currentVal}
                          onChange={(e) => {
                            const val = Number(e.target.value);
                            setOnboardingData({
                              ...onboardingData,
                              spendingPreferences: {
                                ...onboardingData.spendingPreferences,
                                [cat.key]: val
                              }
                            });
                          }}
                          className="w-full accent-secondary h-1.5 bg-slate-900 rounded-lg cursor-pointer"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* STEP 6: AI PERMISSIONS */}
            {onboardingStep === 6 && (
              <div className="space-y-6 animate-fadeIn">
                <div>
                  <h3 className="text-lg font-bold text-white">Step 6: AI Permissions</h3>
                  <p className="text-xs text-slate-400">Give consent to unlock the full potential of LifePilot AI engine.</p>
                </div>

                <div className="space-y-3">
                  {[
                    { 
                      key: 'analyzeBehavior', 
                      title: 'Analyze financial behavior', 
                      desc: 'Scans cash flows MoM to flag spikes and predict anomalies.' 
                    },
                    { 
                      key: 'generateInsights', 
                      title: 'Generate personalized insights', 
                      desc: 'Compiles wellness reports and identifies saving leakages.' 
                    },
                    { 
                      key: 'sendRecommendations', 
                      title: 'Send proactive recommendations', 
                      desc: 'Suggests SBI investment products suited to your goals.' 
                    }
                  ].map((perm) => {
                    const val = onboardingData.aiPermissions[perm.key as keyof typeof onboardingData.aiPermissions];
                    return (
                      <div 
                        key={perm.key}
                        onClick={() => {
                          setOnboardingData({
                            ...onboardingData,
                            aiPermissions: {
                              ...onboardingData.aiPermissions,
                              [perm.key]: !val
                            }
                          });
                        }}
                        className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                          val 
                            ? 'bg-secondary/10 border-secondary/40 text-white' 
                            : 'bg-slate-900/60 border-white/10 text-slate-400 hover:border-white/20'
                        }`}
                      >
                        <div className="text-left space-y-1">
                          <span className="text-sm font-bold block">{perm.title}</span>
                          <span className="text-[11px] text-slate-400 leading-normal block">{perm.desc}</span>
                        </div>
                        <div className={`w-10 h-6 rounded-full p-1 flex items-center transition-all ${val ? 'bg-secondary' : 'bg-slate-800'}`}>
                          <div className={`w-4 h-4 bg-white rounded-full transition-all ${val ? 'translate-x-4' : 'translate-x-0'}`} />
                        </div>
                      </div>
                    );
                  })
                }
                </div>
              </div>
            )}

            {/* BUTTON NAVIGATION GROUP */}
            <div className="mt-8 flex justify-between gap-4">
              {onboardingStep > 1 ? (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  disabled={isLoading}
                  className="px-6 py-3 rounded-xl font-bold border border-white/10 bg-slate-900/60 hover:bg-slate-900 text-white flex items-center gap-2 hover:scale-[1.01] transition-all disabled:opacity-50"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
              ) : (
                <div />
              )}

              {onboardingStep < 6 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="px-6 py-3 rounded-xl font-bold bg-gradient-to-r from-primary to-secondary text-white flex items-center gap-2 hover:scale-[1.01] transition-all"
                >
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleCompleteOnboarding}
                  disabled={isLoading}
                  className="px-6 py-3 rounded-xl font-bold bg-gradient-to-r from-emerald-500 to-teal-500 text-white flex items-center gap-2 hover:scale-[1.01] transition-all disabled:opacity-50"
                >
                  <span>{isLoading ? 'Seeding Sandbox...' : 'Complete & Build Sandbox'}</span>
                  {!isLoading && <ArrowRight className="w-4 h-4" />}
                </button>
              )}
            </div>

            {/* Loader Details */}
            {isLoading && (
              <div className="mt-6 p-4 rounded-xl bg-white/5 border border-white/5 flex items-center gap-3">
                <div className="w-5 h-5 rounded-full border-2 border-secondary border-t-transparent animate-spin shrink-0" />
                <div className="text-left text-xs text-slate-400">
                  <span className="font-semibold text-white block">Building Sandbox Transactions</span>
                  Generating 12 months of custom credit/debit records and computing SBI investment indices...
                </div>
              </div>
            )}
          </div>
        )}

        {/* Security Footer Note */}
        <div className="text-center mt-6 text-[10px] text-slate-600 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5" />
          Secured by SBI Identity Services framework (Sandbox).
        </div>
      </div>

    </div>
  );
}
