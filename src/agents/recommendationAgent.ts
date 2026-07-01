import { db } from '../lib/firebase';
import { collection, query, where, getDocs, deleteDoc, doc, addDoc } from 'firebase/firestore';
import { DBLifeEvent, DBRecommendation } from '../lib/types';

export async function generateAgentRecommendations(
  userId: string,
  events: DBLifeEvent[]
): Promise<DBRecommendation[]> {
  const recommendations: Omit<DBRecommendation, 'id'>[] = [];

  // Clear previous recommendations for the user
  const recCol = collection(db, 'recommendations');
  const q = query(recCol, where('user_id', '==', userId));
  const snap = await getDocs(q);
  const deletePromises = snap.docs.map(docSnap => deleteDoc(doc(db, 'recommendations', docSnap.id)));
  await Promise.all(deletePromises);

  // 1. Process Salary Increase Event
  const salaryInc = events.find(e => e.name === 'Salary Increase');
  if (salaryInc) {
    recommendations.push({
      user_id: userId,
      title: 'Leverage Promotion Surplus',
      description: 'Invest ₹3,000 monthly into long-term wealth creation. Lock in your higher salary before discretionary spending expands.',
      type: 'investment',
      urgency: 'high',
      sbi_product: {
        id: 'prod-sip',
        name: 'SBI Bluechip Mutual Fund (SIP)',
        category: 'Investments',
        headline: 'Automated systematic investing',
        description: 'Set up an automated monthly SIP in our top-performing large-cap mutual fund to build wealth systematically.',
        benefits: [
          'Professional management by SBI Mutual Fund experts',
          'Automated recurring debits from your savings account',
          'Start with as little as ₹500/month'
        ],
        ctaText: 'Start SIP Now'
      }
    });
  }

  // 2. Process Expense Spike Event
  const expenseSpike = events.find(e => e.name === 'Expense Spike');
  if (expenseSpike) {
    // Parse percentage from description or use default
    const match = expenseSpike.description.match(/(\d+)%/);
    const pct = match ? match[1] : '20';
    recommendations.push({
      user_id: userId,
      title: 'Discretionary Budget Review',
      description: `Discretionary spending increased by ${pct}%. Consider setting a category budget to secure your monthly surplus.`,
      type: 'budget',
      urgency: 'medium',
      sbi_product: {
        id: 'prod-flexi-fd',
        name: 'SBI Flexi Deposit Scheme',
        category: 'Savings',
        headline: 'Flexible Recurring Deposits',
        description: 'A recurring deposit that lets you deposit variable amounts anytime to save your discretionary month-end surplus.',
        benefits: [
          'Minimum annual deposit of only ₹5,000',
          'Interest rates matching standard Term Deposits',
          'Zero penalty for varying monthly deposits'
        ],
        ctaText: 'Explore Flexi Deposit'
      }
    });
  }

  // 3. Process Travel Pattern Event
  const travelEvent = events.find(e => e.name === 'Travel Pattern');
  if (travelEvent) {
    recommendations.push({
      user_id: userId,
      title: 'Optimize Recurring Travel Spends',
      description: 'Frequent flight/cab bookings detected. Apply for a co-branded card to earn miles and save on outstation rentals.',
      type: 'product',
      urgency: 'medium',
      sbi_product: {
        id: 'prod-card-elite',
        name: 'SBI Card ELITE',
        category: 'Cards',
        headline: 'Luxury Travel Rewards & Access',
        description: 'A premium travel credit card offering complementary lounge visits and accelerated reward points on travel bookings.',
        benefits: [
          '6 Free international lounge visits per year',
          '5x Reward points on international and dining bookings',
          'Milestone gift vouchers worth up to ₹10,000 annually'
        ],
        ctaText: 'Apply Card Online'
      }
    });
  }

  // 4. Process Investment Growth Event
  const investmentEvent = events.find(e => e.name === 'Investment Growth');
  if (investmentEvent) {
    recommendations.push({
      user_id: userId,
      title: 'Activate Liquidity Auto-Sweep',
      description: 'Great job growing your investments. Maintain safety and liquidity for other cash reserves using an auto-sweep MODS deposit.',
      type: 'savings',
      urgency: 'low',
      sbi_product: {
        id: 'prod-mods',
        name: 'SBI Multi Option Deposit (MODS)',
        category: 'Savings',
        headline: 'High interest with 100% liquidity',
        description: 'Link your savings account to a fixed term deposit. Surplus cash sweeps out to earn higher interest but sweeps back instantly when needed.',
        benefits: [
          'Earn fixed deposit interest on idle savings',
          'Automatic sweep-in and sweep-out links',
          'No withdrawal penalty or breaking charges'
        ],
        ctaText: 'Link MODS Deposit',
        interestRate: '6.8% p.a.'
      }
    });
  }

  // 5. Process Goal Milestone Events
  const milestoneEvents = events.filter(e => e.name === 'Goal Milestone');
  milestoneEvents.forEach((evt) => {
    // Extract completion percentage from text (e.g. completed 50% of your...)
    const pctMatch = evt.description.match(/completed (\d+)%/);
    const pct = pctMatch ? pctMatch[1] : '50';
    
    recommendations.push({
      user_id: userId,
      title: `Goal Milestone Crossed! 🎉`,
      description: `Congratulations! You have reached ${pct}% of your goal target. Keep going to secure your future plans.`,
      type: 'savings',
      urgency: 'low'
    });
  });

  // Fallback default recommendation if no events found
  if (recommendations.length === 0) {
    recommendations.push({
      user_id: userId,
      title: 'Establish Your Wealth SIP',
      description: 'Start investing ₹3,000 monthly into long-term wealth creation with SBI Bluechip Mutual Fund.',
      type: 'investment',
      urgency: 'medium',
      sbi_product: {
        id: 'prod-sip',
        name: 'SBI Bluechip Mutual Fund (SIP)',
        category: 'Investments',
        headline: 'Automated systematic investing',
        description: 'Set up an automated monthly SIP in our top-performing large-cap mutual fund to build wealth systematically.',
        benefits: [
          'Professional management by SBI Mutual Fund experts',
          'Automated recurring debits from your savings account',
          'Start with as little as ₹500/month'
        ],
        ctaText: 'Start SIP Now'
      }
    });
  }

  // Save to DB
  const insertPromises = recommendations.map(async rec => {
    const docRef = await addDoc(collection(db, 'recommendations'), rec);
    return {
      id: docRef.id,
      ...rec
    } as DBRecommendation;
  });
  const savedRecs = await Promise.all(insertPromises);
  return savedRecs;
}
