import { db } from '../lib/firebase';
import { collection, query, where, getDocs, deleteDoc, doc, addDoc } from 'firebase/firestore';
import { DBTransaction, DBLifeEvent, DBGoal } from '../lib/types';

export async function detectTransactionsLifeEvents(userId: string, transactions: DBTransaction[]): Promise<DBLifeEvent[]> {
  const detectedEvents: Omit<DBLifeEvent, 'id'>[] = [];
  
  if (transactions.length === 0) return [];

  // Group transactions by month
  const monthlyTotals: { [month: string]: { salary: number; expenses: number; travelCount: number; travelAmount: number; investments: number; salaryTx?: DBTransaction; travelTxs: DBTransaction[] } } = {};
  
  transactions.forEach(t => {
    const month = t.date.substring(0, 7); // YYYY-MM
    if (!monthlyTotals[month]) {
      monthlyTotals[month] = { salary: 0, expenses: 0, travelCount: 0, travelAmount: 0, investments: 0, travelTxs: [] };
    }

    if (t.type === 'credit') {
      if (t.category === 'Salary') {
        monthlyTotals[month].salary = Math.max(monthlyTotals[month].salary, t.amount);
        monthlyTotals[month].salaryTx = t;
      }
    } else {
      monthlyTotals[month].expenses += t.amount;
      
      if (t.category === 'Travel') {
        monthlyTotals[month].travelCount++;
        monthlyTotals[month].travelAmount += t.amount;
        monthlyTotals[month].travelTxs.push(t);
      }
      
      if (t.category === 'Investments') {
        monthlyTotals[month].investments += t.amount;
      }
    }
  });

  const sortedMonths = Object.keys(monthlyTotals).sort();

  // Scan month-over-month for triggers
  for (let i = 1; i < sortedMonths.length; i++) {
    const prevMonth = sortedMonths[i - 1];
    const currMonth = sortedMonths[i];
    const prevData = monthlyTotals[prevMonth];
    const currData = monthlyTotals[currMonth];

    // 1. Salary Increase: Current month salary > previous month salary
    if (currData.salary > prevData.salary && prevData.salary > 0) {
      detectedEvents.push({
        user_id: userId,
        name: 'Salary Increase',
        description: `Your monthly salary increased from ₹${prevData.salary.toLocaleString('en-IN')} to ₹${currData.salary.toLocaleString('en-IN')}.`,
        date: currData.salaryTx?.date || `${currMonth}-01`,
        confidence: 100,
        evidence: [
          `Previous Salary baseline: ₹${prevData.salary.toLocaleString('en-IN')} (${prevMonth})`,
          `New Salary baseline: ₹${currData.salary.toLocaleString('en-IN')} (${currMonth})`,
          `Salary transaction on ${currData.salaryTx?.date}: "${currData.salaryTx?.description}"`
        ]
      });
    }

    // 2. Expense Spike: Monthly expenses increase by more than 20%
    if (currData.expenses > prevData.expenses * 1.2 && prevData.expenses > 5000) {
      const percentage = Math.round(((currData.expenses - prevData.expenses) / prevData.expenses) * 100);
      detectedEvents.push({
        user_id: userId,
        name: 'Expense Spike',
        description: `Your monthly spending jumped by ${percentage}% in ${currMonth} compared to the previous month.`,
        date: `${currMonth}-28`,
        confidence: 95,
        evidence: [
          `Expenses in ${prevMonth}: ₹${prevData.expenses.toLocaleString('en-IN')}`,
          `Expenses in ${currMonth}: ₹${currData.expenses.toLocaleString('en-IN')}`,
          `Spike amount: +₹${(currData.expenses - prevData.expenses).toLocaleString('en-IN')} (+${percentage}%)`
        ]
      });
    }

    // 3. Travel Pattern: Repeated travel-related transactions (e.g. 3 or more travel txs OR > 30000)
    if (currData.travelCount >= 3 || currData.travelAmount > 30000) {
      detectedEvents.push({
        user_id: userId,
        name: 'Travel Pattern',
        description: `Repeated travel activity detected in ${currMonth} with ₹${currData.travelAmount.toLocaleString('en-IN')} spent across ${currData.travelCount} transactions.`,
        date: currData.travelTxs[0]?.date || `${currMonth}-15`,
        confidence: 90,
        evidence: currData.travelTxs.map(t => `${t.date}: ₹${t.amount.toLocaleString('en-IN')} - ${t.description}`)
      });
    }

    // 4. Investment Growth: Increase in monthly investment amount MoM
    if (currData.investments > prevData.investments * 1.1 && prevData.investments > 0) {
      const growth = currData.investments - prevData.investments;
      detectedEvents.push({
        user_id: userId,
        name: 'Investment Growth',
        description: `Your monthly investment portfolio additions grew by ₹${growth.toLocaleString('en-IN')} in ${currMonth}.`,
        date: `${currMonth}-10`, // Standard SIP day
        confidence: 95,
        evidence: [
          `Invested in ${prevMonth}: ₹${prevData.investments.toLocaleString('en-IN')}`,
          `Invested in ${currMonth}: ₹${currData.investments.toLocaleString('en-IN')} (+₹${growth.toLocaleString('en-IN')})`
        ]
      });
    }
  }

  // Clear previous events for user to avoid duplicate logs in the demo sandbox
  const leCol = collection(db, 'life_events');
  const q = query(leCol, where('user_id', '==', userId));
  const snap = await getDocs(q);
  const deletePromises = snap.docs
    .filter(docSnap => docSnap.data().name !== 'Goal Milestone')
    .map(docSnap => deleteDoc(doc(db, 'life_events', docSnap.id)));
  await Promise.all(deletePromises);

  // Save detected events to DB
  const insertPromises = detectedEvents.map(async event => {
    const docRef = await addDoc(collection(db, 'life_events'), event);
    return {
      id: docRef.id,
      ...event
    } as DBLifeEvent;
  });
  const savedEvents = await Promise.all(insertPromises);
  return savedEvents;
}

export async function detectGoalMilestone(
  userId: string,
  goal: DBGoal,
  oldProgress: number,
  newProgress: number
): Promise<DBLifeEvent | null> {
  // Check if we crossed 25%, 50%, 75%, or 100%
  const milestones = [25, 50, 75, 100];
  let crossedMilestone: number | null = null;

  for (const m of milestones) {
    if (oldProgress < m && newProgress >= m) {
      crossedMilestone = m;
    }
  }

  if (crossedMilestone !== null) {
    const eventData = {
      user_id: userId,
      name: 'Goal Milestone' as const,
      description: `Goal milestone reached: You have completed ${crossedMilestone}% of your "${goal.name}" savings target!`,
      date: new Date().toISOString().split('T')[0],
      confidence: 100,
      evidence: [
        `Goal Name: ${goal.name}`,
        `Target Amount: ₹${goal.target_amount.toLocaleString('en-IN')}`,
        `Current Savings: ₹${goal.current_amount.toLocaleString('en-IN')} / ₹${goal.target_amount.toLocaleString('en-IN')}`,
        `Milestone crossed: ${crossedMilestone}%`
      ]
    };

    // Insert to DB
    try {
      const docRef = await addDoc(collection(db, 'life_events'), eventData);
      return {
        id: docRef.id,
        ...eventData
      } as DBLifeEvent;
    } catch (err) {
      console.error('Error inserting goal milestone event:', err);
      return null;
    }
  }

  return null;
}
