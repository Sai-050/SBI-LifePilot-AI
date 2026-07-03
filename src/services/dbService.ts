import { db } from '../lib/firebase';
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  limit,
  writeBatch
} from 'firebase/firestore';
import { UserProfile, DBTransaction, DBGoal, DBLifeEvent, DBRecommendation, DBFinancialScore, UserOnboarding } from '../lib/types';
import { generate1000MockTransactions } from './demoGenerator';
import { runFinancialHealthEngine } from '../agents/wellnessAgent';
import { detectTransactionsLifeEvents, detectGoalMilestone } from '../agents/lifeEventAgent';
import { generateAgentRecommendations } from '../agents/recommendationAgent';
import { ChatMessage } from './geminiService';


export const DEMO_USER_ID = 'd8b5b7e2-45a7-4b71-b295-69bc92e071dc';
export const DEMO_USER_EMAIL = 'aditya@demo.sbi.co.in';
export const DEMO_USER_NAME = 'Aditya Sharma';

export async function checkOrCreateDemoUser(): Promise<UserProfile> {
  const userRef = doc(db, 'users', DEMO_USER_ID);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return userSnap.data() as UserProfile;
  }

  // Create new demo user
  const newProfile = {
    id: DEMO_USER_ID,
    email: DEMO_USER_EMAIL,
    full_name: DEMO_USER_NAME
  };

  await setDoc(userRef, newProfile);
  return newProfile;
}

export async function createUserProfile(id: string, email: string, fullName: string, extra?: Partial<UserProfile>): Promise<UserProfile> {
  const newProfile = {
    id,
    email,
    full_name: fullName,
    ...extra
  };

  const userRef = doc(db, 'users', id);
  await setDoc(userRef, newProfile);
  return newProfile;
}

export async function fetchUserProfile(userId: string): Promise<UserProfile | null> {
  const userRef = doc(db, 'users', userId);
  const userSnap = await getDoc(userRef);

  if (userSnap.exists()) {
    return userSnap.data() as UserProfile;
  }
  return null;
}

const activeSeeds = new Set<string>();

export async function seedDemoTransactionsIfEmpty(userId: string, onboarding?: UserOnboarding): Promise<boolean> {
  if (activeSeeds.has(userId)) {
    console.log(`Seeding already in progress for user ${userId}. Skipping duplicate call.`);
    return false;
  }
  activeSeeds.add(userId);
  try {
    // Check if transactions exist
    const txsCol = collection(db, 'transactions');
    const q = query(txsCol, where('user_id', '==', userId), limit(1));
    const snap = await getDocs(q);

    if (!snap.empty) {
      console.log(`Database already seeded with transactions.`);
      activeSeeds.delete(userId);
      return false;
    }

  // 1. If onboarding configuration is provided, save it to the user document
  if (onboarding) {
    console.log(`Saving onboarding profile for user: ${userId}`);
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, {
      onboarding,
      full_name: onboarding.fullName,
      mobile: onboarding.mobile || '',
      dob: onboarding.dob || '',
      occupation: onboarding.occupation || '',
      city: onboarding.city || '',
      employmentType: onboarding.employmentType,
      monthlyIncome: onboarding.monthlyIncome,
      monthlyFixedExpenses: onboarding.monthlyFixedExpenses,
      monthlySavings: onboarding.monthlySavings,
      existingProducts: onboarding.existingProducts,
      spendingPreferences: onboarding.spendingPreferences,
      aiPermissions: onboarding.aiPermissions,
      onboarded: true
    }, { merge: true });
  }

  // 2. Pre-configure selected goals
  if (onboarding && onboarding.goals && onboarding.goals.length > 0) {
    console.log(`Seeding custom goals for user: ${userId}`);
    const goalsCol = collection(db, 'goals');
    const goalMapping: { [key: string]: Omit<DBGoal, 'id' | 'user_id'> } = {
      'Buy a House': { name: 'Dream Home Savings', target_amount: 5000000, current_amount: 500000, months: 60, category: 'Home' },
      'Buy a Car/Bike': { name: 'Vehicle Acquisition', target_amount: 1000000, current_amount: 150000, months: 36, category: 'Vehicle' },
      'Emergency Fund': { name: 'Emergency Safety Net', target_amount: 300000, current_amount: 120000, months: 12, category: 'Emergency' },
      'Child Education': { name: 'Higher Education Fund', target_amount: 2000000, current_amount: 200000, months: 120, category: 'Education' },
      'Retirement': { name: 'Retirement Nest Egg', target_amount: 10000000, current_amount: 500000, months: 240, category: 'Other' },
      'Vacation': { name: 'Global Travel Fund', target_amount: 200000, current_amount: 50000, months: 10, category: 'Travel' },
      'Higher Education': { name: 'Post-Graduation Fund', target_amount: 1500000, current_amount: 150000, months: 24, category: 'Education' }
    };

    for (const goalName of onboarding.goals) {
      if (goalName === 'Other' && onboarding.customGoal) {
        await addDoc(goalsCol, {
          user_id: userId,
          name: onboarding.customGoal,
          target_amount: 500000,
          current_amount: 50000,
          months: 36,
          category: 'Other',
          created_at: new Date().toISOString()
        });
      } else if (goalMapping[goalName]) {
        const gInfo = goalMapping[goalName];
        await addDoc(goalsCol, {
          user_id: userId,
          ...gInfo,
          created_at: new Date().toISOString()
        });
      }
    }
  }

  console.log('Seeding database with 1000+ mock transactions in chunked batches...');
  const txs = generate1000MockTransactions(userId, onboarding);
  
  const txsToInsert = txs.map(t => ({
    user_id: t.user_id,
    amount: t.amount,
    category: t.category,
    description: t.description,
    type: t.type,
    date: t.date
  }));

  // Safe chunk size
  const CHUNK_SIZE = 250;
  for (let i = 0; i < txsToInsert.length; i += CHUNK_SIZE) {
    const chunk = txsToInsert.slice(i, i + CHUNK_SIZE);
    const batch = writeBatch(db);
    
    chunk.forEach(tx => {
      const docRef = doc(collection(db, 'transactions'));
      batch.set(docRef, tx);
    });

    await batch.commit();
  }

  console.log('Seeding completed. Running intelligence engines...');
  
  // Fetch freshly inserted transactions from DB to pass to engines
  const allTxsQuery = query(collection(db, 'transactions'), where('user_id', '==', userId));
  const allTxsSnap = await getDocs(allTxsQuery);
  const dbTxs: DBTransaction[] = [];
  allTxsSnap.forEach(docSnap => {
    dbTxs.push({ id: docSnap.id, ...docSnap.data() } as DBTransaction);
  });

  // Execute Wellness, Life Events and Recommendations agents
  const score = await runFinancialHealthEngine(userId, dbTxs);
  const events = await detectTransactionsLifeEvents(userId, dbTxs);
  await generateAgentRecommendations(userId, events);

    console.log('Seeding and analysis engine executed successfully. Health Score:', score.score);
    return true;
  } finally {
    activeSeeds.delete(userId);
  }
}

export async function fetchTransactions(userId: string): Promise<DBTransaction[]> {
  const q = query(
    collection(db, 'transactions'),
    where('user_id', '==', userId)
  );
  
  try {
    const snap = await getDocs(q);
    const txs: DBTransaction[] = [];
    snap.forEach(docSnap => {
      txs.push({ id: docSnap.id, ...docSnap.data() } as DBTransaction);
    });
    txs.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return txs;
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return [];
  }
}

export async function fetchGoals(userId: string): Promise<DBGoal[]> {
  const q = query(
    collection(db, 'goals'),
    where('user_id', '==', userId)
  );
  
  try {
    const snap = await getDocs(q);
    const goals: DBGoal[] = [];
    snap.forEach(docSnap => {
      goals.push({ id: docSnap.id, ...docSnap.data() } as DBGoal);
    });
    goals.sort((a, b) => new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime());
    return goals;
  } catch (error) {
    console.error('Error fetching goals:', error);
    return [];
  }
}

export async function fetchLifeEvents(userId: string): Promise<DBLifeEvent[]> {
  const q = query(
    collection(db, 'life_events'),
    where('user_id', '==', userId)
  );
  
  try {
    const snap = await getDocs(q);
    const events: DBLifeEvent[] = [];
    snap.forEach(docSnap => {
      const data = docSnap.data();
      events.push({
        id: docSnap.id,
        user_id: data.user_id,
        name: data.name,
        description: data.description,
        date: data.date,
        confidence: data.confidence,
        evidence: Array.isArray(data.evidence) ? data.evidence : []
      } as DBLifeEvent);
    });
    events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return events;
  } catch (error) {
    console.error('Error fetching life events:', error);
    return [];
  }
}

export async function fetchRecommendations(userId: string): Promise<DBRecommendation[]> {
  const q = query(
    collection(db, 'recommendations'),
    where('user_id', '==', userId)
  );
  
  try {
    const snap = await getDocs(q);
    const recs: DBRecommendation[] = [];
    snap.forEach(docSnap => {
      recs.push({ id: docSnap.id, ...docSnap.data() } as DBRecommendation);
    });
    return recs;
  } catch (error) {
    console.error('Error fetching recommendations:', error);
    return [];
  }
}

export async function fetchFinancialScores(userId: string): Promise<DBFinancialScore | null> {
  const q = query(
    collection(db, 'financial_scores'),
    where('user_id', '==', userId)
  );
  
  try {
    const snap = await getDocs(q);
    if (!snap.empty) {
      const scores: DBFinancialScore[] = [];
      snap.forEach(docSnap => {
        scores.push({ id: docSnap.id, ...docSnap.data() } as DBFinancialScore);
      });
      scores.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      return scores[0];
    }
    return null;
  } catch (error) {
    console.error('Error fetching score:', error);
    return null;
  }
}

export async function createGoal(
  userId: string,
  goal: Omit<DBGoal, 'id' | 'user_id' | 'created_at'>
): Promise<DBGoal | null> {
  try {
    const goalData = {
      user_id: userId,
      name: goal.name,
      target_amount: goal.target_amount,
      current_amount: goal.current_amount,
      months: goal.months,
      category: goal.category,
      created_at: new Date().toISOString()
    };

    const docRef = await addDoc(collection(db, 'goals'), goalData);
    return {
      id: docRef.id,
      ...goalData
    } as DBGoal;
  } catch (error) {
    console.error('Error creating goal:', error);
    return null;
  }
}

export async function updateGoalProgress(
  userId: string,
  goalId: string,
  currentAmount: number
): Promise<DBGoal | null> {
  try {
    const goalRef = doc(db, 'goals', goalId);
    const goalSnap = await getDoc(goalRef);

    if (!goalSnap.exists()) {
      console.error('Goal does not exist to update');
      return null;
    }

    const goal = goalSnap.data() as DBGoal;
    const oldPct = Math.round((goal.current_amount / goal.target_amount) * 100);
    const newPct = Math.round((currentAmount / goal.target_amount) * 100);

    // Update in firestore
    await updateDoc(goalRef, { current_amount: currentAmount });

    const updatedGoal = {
      ...goal,
      id: goalId,
      current_amount: currentAmount
    };

    if (newPct > oldPct) {
      const milestoneEvent = await detectGoalMilestone(userId, updatedGoal, oldPct, newPct);
      if (milestoneEvent) {
        const events = await fetchLifeEvents(userId);
        await generateAgentRecommendations(userId, events);
      }
    }

    return updatedGoal;
  } catch (error) {
    console.error('Error updating goal progress:', error);
    return null;
  }
}

export async function deleteGoal(userId: string, goalId: string): Promise<boolean> {
  try {
    const goalRef = doc(db, 'goals', goalId);
    await deleteDoc(goalRef);
    return true;
  } catch (error) {
    console.error('Error deleting goal:', error);
    return false;
  }
}

export async function clearUserSandboxData(userId: string): Promise<void> {
  const collectionsToClear = ['transactions', 'life_events', 'recommendations', 'financial_scores', 'goals'];
  
  for (const colName of collectionsToClear) {
    const colRef = collection(db, colName);
    const q = query(colRef, where('user_id', '==', userId));
    const snap = await getDocs(q);
    
    if (!snap.empty) {
      const batch = writeBatch(db);
      snap.forEach(docSnap => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
    }
  }
}

export async function saveUserProfile(userId: string, profileData: Partial<UserProfile>): Promise<void> {
  const userRef = doc(db, 'users', userId);
  await setDoc(userRef, profileData, { merge: true });
}

export interface DBChatSession {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

export interface DBChatMessage extends ChatMessage {
  id?: string;
  user_id: string;
  session_id?: string;
}

export async function fetchChatSessions(userId: string): Promise<DBChatSession[]> {
  const q = query(
    collection(db, 'chat_sessions'),
    where('user_id', '==', userId)
  );
  try {
    const snap = await getDocs(q);
    const sessions: DBChatSession[] = [];
    snap.forEach(docSnap => {
      sessions.push({ id: docSnap.id, ...docSnap.data() } as DBChatSession);
    });
    // Sort descending by updated_at
    sessions.sort((a, b) => new Date(b.updated_at || b.created_at || 0).getTime() - new Date(a.updated_at || a.created_at || 0).getTime());
    return sessions;
  } catch (error) {
    console.error('Error fetching chat sessions from Firestore:', error);
    return [];
  }
}

export async function createChatSession(userId: string, title: string): Promise<DBChatSession | null> {
  try {
    const sessionData = {
      user_id: userId,
      title,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    const docRef = await addDoc(collection(db, 'chat_sessions'), sessionData);
    return {
      id: docRef.id,
      ...sessionData
    };
  } catch (error) {
    console.error('Error creating chat session in Firestore:', error);
    return null;
  }
}

export async function renameChatSession(sessionId: string, newTitle: string): Promise<boolean> {
  try {
    const sessionRef = doc(db, 'chat_sessions', sessionId);
    await updateDoc(sessionRef, {
      title: newTitle,
      updated_at: new Date().toISOString()
    });
    return true;
  } catch (error) {
    console.error('Error renaming chat session in Firestore:', error);
    return false;
  }
}

export async function deleteChatSession(sessionId: string): Promise<boolean> {
  try {
    const sessionRef = doc(db, 'chat_sessions', sessionId);
    await deleteDoc(sessionRef);

    const q = query(
      collection(db, 'chat_history'),
      where('session_id', '==', sessionId)
    );
    const snap = await getDocs(q);
    if (!snap.empty) {
      const batch = writeBatch(db);
      snap.forEach(docSnap => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
    }
    return true;
  } catch (error) {
    console.error('Error deleting chat session in Firestore:', error);
    return false;
  }
}

export async function saveChatMessage(
  userId: string,
  role: 'user' | 'model',
  text: string,
  sessionId?: string
): Promise<DBChatMessage | null> {
  try {
    const messageData: Omit<DBChatMessage, 'id'> = {
      user_id: userId,
      role,
      text,
      timestamp: new Date().toISOString(),
      ...(sessionId ? { session_id: sessionId } : {})
    };
    const docRef = await addDoc(collection(db, 'chat_history'), messageData);

    if (sessionId) {
      const sessionRef = doc(db, 'chat_sessions', sessionId);
      await updateDoc(sessionRef, {
        updated_at: new Date().toISOString()
      });
    }

    return {
      id: docRef.id,
      ...messageData
    };
  } catch (error) {
    console.error('Error saving chat message to Firestore:', error);
    return null;
  }
}

export async function fetchChatHistory(userId: string, sessionId?: string): Promise<DBChatMessage[]> {
  let q;
  if (sessionId) {
    q = query(
      collection(db, 'chat_history'),
      where('session_id', '==', sessionId)
    );
  } else {
    q = query(
      collection(db, 'chat_history'),
      where('user_id', '==', userId)
    );
  }

  try {
    const snap = await getDocs(q);
    const history: DBChatMessage[] = [];
    snap.forEach(docSnap => {
      const data = docSnap.data();
      // If we are fetching legacy history, skip the messages that have a session_id
      if (!sessionId && data.session_id) {
        return;
      }
      history.push({ id: docSnap.id, ...data } as DBChatMessage);
    });
    // Sort in ascending order of timestamp
    history.sort((a, b) => new Date(a.timestamp || 0).getTime() - new Date(b.timestamp || 0).getTime());
    return history;
  } catch (error) {
    console.error('Error fetching chat history from Firestore:', error);
    return [];
  }
}

export async function clearChatHistory(userId: string, sessionId?: string): Promise<void> {
  let q;
  if (sessionId) {
    q = query(
      collection(db, 'chat_history'),
      where('session_id', '==', sessionId)
    );
  } else {
    q = query(
      collection(db, 'chat_history'),
      where('user_id', '==', userId)
    );
  }

  try {
    const snap = await getDocs(q);
    if (!snap.empty) {
      const batch = writeBatch(db);
      snap.forEach(docSnap => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
    }
  } catch (error) {
    console.error('Error clearing chat history from Firestore:', error);
  }
}

export async function migrateLegacyMessagesToSession(
  userId: string,
  sessionId: string,
  legacyMessages: DBChatMessage[]
): Promise<void> {
  try {
    const batch = writeBatch(db);
    legacyMessages.forEach(msg => {
      if (msg.id) {
        const msgRef = doc(db, 'chat_history', msg.id);
        batch.update(msgRef, { session_id: sessionId });
      }
    });
    await batch.commit();
  } catch (error) {
    console.error('Error migrating legacy messages to session:', error);
  }
}

