export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  created_at?: string;
  mobile?: string;
  dob?: string;
  occupation?: string;
  city?: string;
  monthlyIncome?: number;
  monthlyFixedExpenses?: number;
  monthlySavings?: number;
  employmentType?: 'Student' | 'Salaried' | 'Self-employed' | 'Business Owner' | 'Retired';
  existingProducts?: string[];
  spendingPreferences?: {
    Food: number;
    Shopping: number;
    Transport: number;
    Entertainment: number;
    Bills: number;
    Investments: number;
  };
  aiPermissions?: {
    analyzeBehavior: boolean;
    generateInsights: boolean;
    sendRecommendations: boolean;
  };
  onboarding?: UserOnboarding;
  onboarded?: boolean;
  isGoogleUser?: boolean;
}

export interface DBTransaction {
  id: string;
  user_id: string;
  amount: number;
  category: 'Salary' | 'Food' | 'Utilities' | 'Shopping' | 'Rent' | 'Travel' | 'Investments' | 'Medical' | 'Entertainment' | 'Other';
  description: string;
  type: 'credit' | 'debit';
  date: string;
}

export interface DBGoal {
  id: string;
  user_id: string;
  name: string;
  target_amount: number;
  current_amount: number;
  months: number;
  category: 'Home' | 'Wedding' | 'Emergency' | 'Education' | 'Vehicle' | 'Travel' | 'Other';
  created_at?: string;
}

export interface DBLifeEvent {
  id: string;
  user_id: string;
  name: 'Salary Increase' | 'Expense Spike' | 'Travel Pattern' | 'Investment Growth' | 'Goal Milestone';
  description: string;
  date: string;
  confidence: number;
  evidence: string[]; // JSON Array in Database, will type check appropriately
}

export interface DBRecommendation {
  id: string;
  user_id: string;
  title: string;
  description: string;
  type: 'savings' | 'investment' | 'budget' | 'product';
  urgency: 'high' | 'medium' | 'low';
  sbi_product?: {
    id?: string;
    name: string;
    category: string;
    headline: string;
    description?: string;
    benefits: string[];
    ctaText: string;
    interestRate?: string;
  };
}

export interface DBFinancialScore {
  id: string;
  user_id: string;
  score: number;
  savings_rate_score: number;
  investment_score: number;
  discipline_score: number;
  stability_score: number;
  created_at?: string;
}

export interface UserOnboarding {
  fullName: string;
  email: string;
  mobile?: string;
  dob?: string;
  occupation?: string;
  city?: string;
  
  monthlyIncome: number;
  monthlyFixedExpenses: number;
  monthlySavings: number;
  employmentType: 'Student' | 'Salaried' | 'Self-employed' | 'Business Owner' | 'Retired';
  
  goals: string[];
  customGoal?: string;
  
  existingProducts: string[];
  
  spendingPreferences: {
    Food: number;
    Shopping: number;
    Transport: number;
    Entertainment: number;
    Bills: number;
    Investments: number;
  };
  
  aiPermissions: {
    analyzeBehavior: boolean;
    generateInsights: boolean;
    sendRecommendations: boolean;
  };
}
