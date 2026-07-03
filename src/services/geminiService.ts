import { GoogleGenerativeAI } from '@google/generative-ai';

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp?: string;
}

export interface FinancialContext {
  balance: number;
  income: number;
  expenses: number;
  savingsRate: number;
  wellnessScore: number;
  detectedEvents: string[];
  recommendations: string[];
}

const API_KEY = process.env.NEXT_PUBLIC_GEMINI_API_KEY || '';

export async function askFinancialCoach(
  message: string,
  history: ChatMessage[],
  context: FinancialContext
): Promise<string> {
  // If API key is available, use Gemini 2.5 Flash API
  if (API_KEY && API_KEY !== 'YOUR_GEMINI_API_KEY_HERE') {
    try {
      const genAI = new GoogleGenerativeAI(API_KEY);
      const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

      // Build context description
      const contextPrompt = `
You are "SBI LifePilot AI", an advanced, friendly, and professional agentic financial coach by State Bank of India.
You are chatting with a premium retail banking customer. Here is their current financial snapshot:
- Account Balance: ₹${context.balance.toLocaleString('en-IN')}
- Monthly Income: ₹${context.income.toLocaleString('en-IN')}
- Monthly Expenses: ₹${context.expenses.toLocaleString('en-IN')}
- Monthly Savings Rate: ${Math.round(context.savingsRate)}%
- Financial Wellness Score: ${context.wellnessScore}/100

Detected Life Events in the past 12 months:
${context.detectedEvents.map(e => `- ${e}`).join('\n') || '- None detected yet'}

Our AI Recommendations & Recommended SBI Products:
${context.recommendations.map(r => `- ${r}`).join('\n') || '- Standard high-interest savings plans'}

Guidelines:
1. Provide highly personalized, concrete financial insights. Use their exact numbers.
2. Maintain a professional, encouraging, and supportive banking tone.
3. Recommend relevant SBI products (e.g. SBI SIP, MaxGain Home Loans, SBI Card ELITE) naturally as solutions.
4. Keep answers concise, readable, and structured using markdown bullet points.

Chat History:
${history.map(h => `${h.role === 'user' ? 'User' : 'Coach'}: ${h.text}`).join('\n')}
User: ${message}
Coach:`;

      const result = await model.generateContent(contextPrompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      console.error("Gemini API Error, falling back to local simulation:", error);
      // Fall through to local simulation
    }
  }

  // Fallback Rule-Based Agent Simulator
  return generateSimulatedResponse(message, context);
}

function generateSimulatedResponse(message: string, context: FinancialContext): string {
  const query = message.toLowerCase();

  // Afford a car?
  if (query.includes('afford a car') || query.includes('buy a car') || query.includes('car loan')) {
    const monthlySurplus = context.income - context.expenses;
    const maxEmi = Math.round(monthlySurplus * 0.4); // 40% of surplus
    const loanAmount = Math.round(maxEmi * 50); // Rough estimate for a 5-year loan
    return `### Can You Afford a Car? 🚗

Based on your monthly surplus of **₹${monthlySurplus.toLocaleString('en-IN')}** (Income: ₹${context.income.toLocaleString('en-IN')} - Expenses: ₹${context.expenses.toLocaleString('en-IN')}):

1. **Comfortable Monthly EMI**: You can allocate up to **₹${maxEmi.toLocaleString('en-IN')}** (40% of your current monthly surplus) towards car loan payments without putting strain on your daily budget.
2. **Estimated Budget**: With a standard interest rate, this supports a car loan of approximately **₹${loanAmount.toLocaleString('en-IN')}** over 5 years.
3. **Down Payment**: Since you recently made a major real-estate down payment (Home Purchase detected), we advise keeping at least ₹3,00,000 in your savings buffer and not exhausting it for a car deposit.

**Recommended SBI Product:**
* **SBI Car Loan (SBI New Car Loan Scheme)**:
  * Attractive interest rates starting from **8.75% p.a.**
  * Longest repayment tenure of up to 7 years.
  * Financing up to 90% of the on-road price.
  
Would you like me to calculate EMIs for a specific car budget?`;
  }

  // How much should I save?
  if (query.includes('how much should i save') || query.includes('savings rate') || query.includes('save money')) {
    const idealSavings = Math.round(context.income * 0.2);
    const gap = idealSavings - (context.income - context.expenses);
    return `### Savings Strategy Guide 📈

You are currently saving **₹${(context.income - context.expenses).toLocaleString('en-IN')}** per month, representing a **${Math.round(context.savingsRate)}%** savings rate. 

Here is how you compare to ideal financial benchmarks:
1. **Rule of Thumb (50/30/20)**: It is recommended to save at least **20%** of your income. For you, that is **₹${idealSavings.toLocaleString('en-IN')}/month**.
2. **Your Performance**: ${context.savingsRate >= 20 ? '🌟 **Excellent!** You are beating the benchmark with a ' + Math.round(context.savingsRate) + '% rate.' : '⚠️ **Room to grow.** You are short of the 20% mark by about **₹' + gap.toLocaleString('en-IN') + '/month**.'}
3. **Action Plan**:
   * Review your **Food & Dining** outgoings. A small reduction of 15% in home deliveries would free up ₹3,500/month.
   * Lock in your recent **Salary Increase**. We suggest moving the extra ₹45,000 you receive directly into an automatic SIP on your payday.

**Recommended SBI Product:**
* **SBI Flexi Deposit Scheme**: Open a flexible recurring deposit where you can deposit varying amounts based on your month-end surplus.
* **SBI Mutual Fund SIP**: Start an automated monthly transfer to build wealth systematically.`;
  }

  // Why did my score decrease?
  if (query.includes('why did my score') || query.includes('score decrease') || query.includes('wellness score decrease') || query.includes('wellness score')) {
    return `### Financial Wellness Score Breakdown 🎯

Your current Wellness Score is **${context.wellnessScore}/100** (Grade: ${context.wellnessScore >= 80 ? 'Excellent' : 'Good'}). 

If you noticed a slight dip, here are the likely drivers detected by our analyzer:
1. **Major Capital Outlay (1 Month Ago)**: We detected a down payment transfer of **₹5,00,000** for a property. While this builds equity (asset), it temporarily reduced your liquid cash reserves, which slightly impacts the liquidity ratio.
2. **Lifestyle Spikes (3-4 Months Ago)**: Travel spending (₹68,500) and wedding purchases (₹2,70,000) increased your non-essential spending ratio, causing temporary dips in monthly budget discipline.
3. **Mitigating Actions**:
   * Your timely payment behavior remains perfect (20/20).
   * As your savings build up post-marriage and home purchase, your score will automatically rise back into the 90+ range.

Let me know if you would like tips on accelerating your recovery!`;
  }

  // How can I improve my finances?
  if (query.includes('improve my finances') || query.includes('improve finances') || query.includes('better credit') || query.includes('budget')) {
    return `### 3 Actionable Tips to Improve Your Finances 🚀

Based on your detected life events (Salary Increase, Marriage, Home Purchase) and transaction history:

1. **Leverage the Sweep Facility**: Since you have liquid savings and upcoming expenses, link your SBI savings account to an **SBI Multi Option Deposit (MODS)**. Any excess cash will automatically earn higher Fixed Deposit interest (up to 7% p.a.) but remain 100% liquid.
2. **Hedge Against Inflation**: Start an SBI Mutual Fund SIP. Your recent promotion gives you ₹45,000/month in extra income. Channeling just 50% of this increase into equity funds will build a cushion of ₹2.7 Lakhs in just one year.
3. **Track Your Goal Progress**: You have high monthly income. Ensure you create dedicated goals (e.g. Travel Fund, Child Fund) on our **Goals page** to track your savings systematically rather than letting cash sit in your primary account.

Would you like to explore how to set up an automated sweep account on YONO SBI?`;
  }

  // General fallback response
  return `### Hello! I am SBI LifePilot AI, your Financial Coach. 👋

I have analyzed your accounts and transaction history. Here are some key points about your finances:
- Your balance stands at **₹${context.balance.toLocaleString('en-IN')}**.
- Your monthly savings rate is **${Math.round(context.savingsRate)}%**.
- Recent detected milestones: **Salary Increase**, **Marriage**, **New Child**, and **Home Purchase down payment**.

You can ask me questions like:
* *"Can I afford a car with my current savings?"*
* *"How can I improve my financial wellness score?"*
* *"How much should I save monthly following my salary increase?"*
* *"What SBI investments fit my profile?"*

What financial goal or question can I help you with today?`;
}
