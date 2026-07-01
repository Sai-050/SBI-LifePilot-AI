import { DBTransaction, UserOnboarding } from '../lib/types';

export function generate1000MockTransactions(userId: string, onboarding?: UserOnboarding): DBTransaction[] {
  const transactions: DBTransaction[] = [];
  const now = new Date();
  
  // Starting date is 365 days ago
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - 365);

  const categories = {
    Food: [
      { desc: 'Swiggy Online Food Delivery', min: 150, max: 800 },
      { desc: 'Zomato Dining Club', min: 400, max: 2500 },
      { desc: 'Reliance Smart Bazaar Groceries', min: 800, max: 3500 },
      { desc: 'Starbucks Coffee Break', min: 250, max: 600 },
      { desc: 'Local Vegetable Vendor', min: 100, max: 400 },
      { desc: 'Instamart Grocery Order', min: 300, max: 1200 }
    ],
    Shopping: [
      { desc: 'Amazon India Online Purchase', min: 500, max: 5000 },
      { desc: 'Flipkart Electronics Store', min: 1000, max: 12000 },
      { desc: 'Myntra Fashion App Shopping', min: 800, max: 4000 },
      { desc: 'Zara Clothing Store', min: 2000, max: 8000 }
    ],
    Travel: [
      { desc: 'Uber Ride Share Fare', min: 150, max: 900 },
      { desc: 'Ola Cabs Transit', min: 200, max: 700 },
      { desc: 'Auto Rickshaw Cash Fare', min: 50, max: 200 },
      { desc: 'Shell Petrol Station Fuel', min: 1000, max: 3000 }
    ],
    Utilities: [
      { desc: 'Airtel Broadband Wi-Fi', min: 999, max: 999 },
      { desc: 'Tata Play DTH Recharge', min: 450, max: 800 },
      { desc: 'Bescom Electricity Bill Payment', min: 1800, max: 3500 },
      { desc: 'Water Supply Board Bill', min: 400, max: 800 }
    ],
    Entertainment: [
      { desc: 'BookMyShow Movie Tickets', min: 500, max: 1200 },
      { desc: 'Netflix India Subscription', min: 649, max: 649 },
      { desc: 'Spotify Premium Family Plan', min: 179, max: 179 },
      { desc: 'Gaming Arcade Entry', min: 500, max: 1500 }
    ],
    Medical: [
      { desc: 'Apollo Pharmacy Medicines', min: 200, max: 2500 },
      { desc: 'General Physician Consultation', min: 500, max: 1000 },
      { desc: 'Dental Care Clinic', min: 800, max: 4000 }
    ]
  };

  // Helper to get random number
  const getRandom = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
  
  // Date looping helper
  const currentDate = new Date(startDate.getTime());
  let txIdCounter = 1;

  while (currentDate <= now) {
    const day = currentDate.getDate();
    const month = currentDate.getMonth(); // 0-11
    const year = currentDate.getFullYear();
    const dateStr = currentDate.toISOString().split('T')[0];
    
    // Relative months ago: 0 to 11
    const monthsAgo = (now.getFullYear() - year) * 12 + (now.getMonth() - month);

    // 1. MONTHLY INCOME (SALARY) - Day 1
    if (day === 1) {
      // Salary: ₹1,00,000 for months > 5 ago, ₹1,45,000 for latest 5 months (Salary Increase event)
      let salaryAmount = monthsAgo > 5 ? 100000 : 145000;
      let salaryDesc = monthsAgo > 5 ? "SBI Salary Credits - TechCorp Ltd" : "SBI Salary Credits (PROMOTED) - TechCorp Ltd";
      
      if (onboarding) {
        const baseSalary = onboarding.monthlyIncome;
        salaryAmount = monthsAgo > 5 ? Math.round(baseSalary * 0.7) : baseSalary;
        salaryDesc = monthsAgo > 5 ? "SBI Salary Credits - " + (onboarding.occupation || "TechCorp Ltd") : "SBI Salary Credits (PROMOTED) - " + (onboarding.occupation || "TechCorp Ltd");
      }

      transactions.push({
        id: `tx-sal-${txIdCounter++}`,
        user_id: userId,
        amount: salaryAmount,
        category: 'Salary',
        description: salaryDesc,
        type: 'credit',
        date: dateStr
      });
    }

    // 2. FIXED DEBITS - Day 3
    if (day === 3) {
      // Rent payment
      let rentAmount = 25000;
      if (onboarding) {
        rentAmount = Math.max(2000, onboarding.monthlyFixedExpenses);
      }
      transactions.push({
        id: `tx-rent-${txIdCounter++}`,
        user_id: userId,
        amount: rentAmount,
        category: 'Rent',
        description: "Rent Debit to landlord AC",
        type: 'debit',
        date: dateStr
      });
    }

    // 3. UTILITY DEBITS - Day 5
    if (day === 5) {
      // Utilities
      if (onboarding) {
        const billBudget = onboarding.spendingPreferences.Bills || 4000;
        const utils = [
          { desc: 'Airtel Broadband Wi-Fi', amount: Math.round(billBudget * 0.2) },
          { desc: 'Tata Play DTH Recharge', amount: Math.round(billBudget * 0.15) },
          { desc: 'Bescom Electricity Bill Payment', amount: Math.round(billBudget * 0.5) },
          { desc: 'Water Supply Board Bill', amount: Math.round(billBudget * 0.15) }
        ];
        utils.forEach((util, index) => {
          transactions.push({
            id: `tx-util-${txIdCounter++}-${index}`,
            user_id: userId,
            amount: Math.max(50, util.amount),
            category: 'Utilities',
            description: util.desc,
            type: 'debit',
            date: dateStr
          });
        });
      } else {
        categories.Utilities.forEach((util, index) => {
          transactions.push({
            id: `tx-util-${txIdCounter++}-${index}`,
            user_id: userId,
            amount: util.min,
            category: 'Utilities',
            description: util.desc,
            type: 'debit',
            date: dateStr
          });
        });
      }
    }

    // 4. REGULAR INVESTMENTS - Day 10
    if (day === 10) {
      // SIP investment: ₹15,000 earlier, ₹30,000 in last 5 months (Investment Growth event)
      let sipAmount = monthsAgo > 5 ? 15000 : 30000;
      if (onboarding) {
        const baseSIP = onboarding.spendingPreferences.Investments || onboarding.monthlySavings || 10000;
        sipAmount = monthsAgo > 5 ? Math.round(baseSIP * 0.5) : baseSIP;
      }
      transactions.push({
        id: `tx-sip-${txIdCounter++}`,
        user_id: userId,
        amount: Math.max(100, sipAmount),
        category: 'Investments',
        description: "SBI Bluechip SIP Mutual Fund Investment",
        type: 'debit',
        date: dateStr
      });
    }

    // 5. EVENT TRIGGERS - CUSTOM SPIKES
    
    // Event: Expense Spike (occurs in Month 7 ago, i.e., Jan 2026)
    // We add a few heavy debit transactions to create a spike in total expenses
    if (monthsAgo === 7 && day === 15) {
      transactions.push({
        id: `tx-spike-1-${txIdCounter++}`,
        user_id: userId,
        amount: 28000,
        category: 'Shopping',
        description: 'Apple Store Electronic Accessories purchase',
        type: 'debit',
        date: dateStr
      });
    }
    if (monthsAgo === 7 && day === 20) {
      transactions.push({
        id: `tx-spike-2-${txIdCounter++}`,
        user_id: userId,
        amount: 14000,
        category: 'Food',
        description: 'Fine Dining Event - Taj Golden Dragon',
        type: 'debit',
        date: dateStr
      });
    }

    // Event: Travel Pattern (occurs in Month 4 ago)
    if (monthsAgo === 4 && (day === 12 || day === 13 || day === 14 || day === 15)) {
      if (day === 12) {
        transactions.push({
          id: `tx-trv-spk-1-${txIdCounter++}`,
          user_id: userId,
          amount: 32000,
          category: 'Travel',
          description: 'Indigo Airlines Flight Booking Mumbai - New Delhi',
          type: 'debit',
          date: dateStr
        });
      } else if (day === 13) {
        transactions.push({
          id: `tx-trv-spk-2-${txIdCounter++}`,
          user_id: userId,
          amount: 18000,
          category: 'Travel',
          description: 'Taj Palace Luxury Suite Stay',
          type: 'debit',
          date: dateStr
        });
      } else if (day === 14) {
        transactions.push({
          id: `tx-trv-spk-3-${txIdCounter++}`,
          user_id: userId,
          amount: 6000,
          category: 'Travel',
          description: 'Uber Intercity Rental Outstation Cab',
          type: 'debit',
          date: dateStr
        });
      }
    }

    // Event: Marriage Spike (occurs in Month 3 ago)
    if (monthsAgo === 3 && day === 18) {
      transactions.push({
        id: `tx-marriage-spk-1-${txIdCounter++}`,
        user_id: userId,
        amount: 180000,
        category: 'Shopping',
        description: 'Tanishq Gold & Diamond Jewelry Purchase',
        type: 'debit',
        date: dateStr
      });
    }
    if (monthsAgo === 3 && day === 22) {
      transactions.push({
        id: `tx-marriage-spk-2-${txIdCounter++}`,
        user_id: userId,
        amount: 60000,
        category: 'Other',
        description: 'Wedding Venue Advance Payment',
        type: 'debit',
        date: dateStr
      });
    }

    // Event: New Child Spike (occurs in Month 2 ago)
    if (monthsAgo === 2 && day === 8) {
      transactions.push({
        id: `tx-child-spk-1-${txIdCounter++}`,
        user_id: userId,
        amount: 24000,
        category: 'Medical',
        description: 'Maternity Hospital Checkup and Medical Consultation',
        type: 'debit',
        date: dateStr
      });
      transactions.push({
        id: `tx-child-spk-2-${txIdCounter++}`,
        user_id: userId,
        amount: 12000,
        category: 'Shopping',
        description: 'FirstCry Nursery Crib and Stroller purchase',
        type: 'debit',
        date: dateStr
      });
    }

    // Event: Home Purchase Spike (occurs in Month 1 ago)
    if (monthsAgo === 1 && day === 15) {
      transactions.push({
        id: `tx-home-spk-1-${txIdCounter++}`,
        user_id: userId,
        amount: 450000,
        category: 'Investments',
        description: 'Real Estate Developer Down Payment (SBI ESCROW)',
        type: 'debit',
        date: dateStr
      });
    }

    // 6. DAILY ROTATING DISCRETIONARY DEBITS (Food, Shopping, Travel, Entertainment, Medical)
    // To generate 1000+ total transactions, we generate 2 to 4 transactions daily
    // Let's roll a count: 2, 3, or 4 transactions
    const dailyCount = getRandom(2, 3);
    for (let j = 0; j < dailyCount; j++) {
      // Pick a random category weighted towards Food, Shopping, and Travel
      const roll = Math.random();
      let category: keyof typeof categories = 'Food';
      if (roll < 0.45) category = 'Food';
      else if (roll < 0.70) category = 'Shopping';
      else if (roll < 0.85) category = 'Travel';
      else if (roll < 0.95) category = 'Entertainment';
      else category = 'Medical';

      const items = categories[category];
      const selectedItem = items[getRandom(0, items.length - 1)];
      let amount = getRandom(selectedItem.min, selectedItem.max);

      if (onboarding) {
        const foodTarget = onboarding.spendingPreferences.Food || 8000;
        const shoppingTarget = onboarding.spendingPreferences.Shopping || 10000;
        const travelTarget = onboarding.spendingPreferences.Transport || 4000;
        const entertainmentTarget = onboarding.spendingPreferences.Entertainment || 3000;
        
        if (category === 'Food') amount = amount * (foodTarget / 27000);
        else if (category === 'Shopping') amount = amount * (shoppingTarget / 56000);
        else if (category === 'Travel') amount = amount * (travelTarget / 7800);
        else if (category === 'Entertainment') amount = amount * (entertainmentTarget / 4800);
        else if (category === 'Medical') amount = amount * 0.6;
      }

      amount = Math.max(20, Math.round(amount));

      transactions.push({
        id: `tx-daily-${txIdCounter++}`,
        user_id: userId,
        amount,
        category,
        description: selectedItem.desc,
        type: 'debit',
        date: dateStr
      });
    }

    // Increment date
    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Ensure sorting chronologically by date
  transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  
  console.log(`Generated ${transactions.length} mock transactions for user ${userId}`);
  return transactions;
}
