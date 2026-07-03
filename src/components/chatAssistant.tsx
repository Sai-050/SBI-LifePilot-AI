'use client';

import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, 
  Bot, 
  User, 
  Loader2, 
  Trash2,
  HelpCircle,
  MessageSquare,
  History,
  Plus,
  Edit2,
  Check,
  X,
  Menu
} from 'lucide-react';
import { askFinancialCoach, ChatMessage, FinancialContext } from '@/services/geminiService';
import { DBLifeEvent, DBRecommendation, UserProfile } from '@/lib/types';
import { 
  saveChatMessage, 
  fetchChatHistory, 
  clearChatHistory,
  fetchChatSessions,
  createChatSession,
  renameChatSession,
  deleteChatSession,
  migrateLegacyMessagesToSession,
  DBChatSession
} from '@/services/dbService';

// ── Types ────────────────────────────────────────────────────────────────────

interface ChatAssistantProps {
  userProfile: UserProfile | null;
  balance: number;
  monthlyIncome: number;
  monthlyExpenses: number;
  savingsRate: number;
  healthScore: number;
  lifeEvents: DBLifeEvent[];
  recommendations: DBRecommendation[];
}

// ── Markdown Parser Helpers ──────────────────────────────────────────────────

function renderInlineMarkdown(text: string): React.ReactNode {
  // Split by bold (**text**) and code (`code`)
  const regex = /(\*\*.*?\*\*|`.*?`)/g;
  const parts = text.split(regex);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="font-extrabold text-white">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code key={index} className="bg-slate-950/80 border border-white/5 px-1 py-0.5 rounded text-[10px] text-cyan-400 font-mono">
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

function parseMarkdown(text: string): React.ReactNode[] {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    
    // Headers: ### Header
    if (trimmed.startsWith('### ')) {
      return (
        <h4 key={idx} className="text-xs font-black text-white mt-3 mb-1.5 first:mt-0 tracking-wide uppercase text-cyan-400">
          {trimmed.replace('### ', '')}
        </h4>
      );
    }
    // Headers: ## Header or # Header
    if (trimmed.startsWith('## ') || trimmed.startsWith('# ')) {
      const cleanHeader = trimmed.startsWith('## ') ? trimmed.replace('## ', '') : trimmed.replace('# ', '');
      return (
        <h4 key={idx} className="text-sm font-bold text-white mt-3 mb-1.5 first:mt-0 tracking-wide">
          {cleanHeader}
        </h4>
      );
    }
    
    // Bullets: * Bullet or - Bullet
    if (trimmed.startsWith('* ') || trimmed.startsWith('- ')) {
      const cleanLine = trimmed.replace(/^[\*\-]\s+/, '');
      return (
        <ul key={idx} className="list-disc pl-4 space-y-0.5 my-0.5">
          <li className="text-xs text-slate-300 leading-relaxed">
            {renderInlineMarkdown(cleanLine)}
          </li>
        </ul>
      );
    }
    
    // Numbers: 1. Number
    if (/^\d+\.\s+/.test(trimmed)) {
      const cleanLine = trimmed.replace(/^\d+\.\s+/, '');
      const match = trimmed.match(/^(\d+)\.\s+/);
      const num = match ? match[1] : '1';
      return (
        <ol key={idx} start={parseInt(num)} className="list-decimal pl-4 space-y-0.5 my-0.5">
          <li className="text-xs text-slate-300 leading-relaxed">
            {renderInlineMarkdown(cleanLine)}
          </li>
        </ol>
      );
    }
    
    // Normal paragraph or empty line
    if (trimmed === '') {
      return <div key={idx} className="h-2" />;
    }

    return (
      <p key={idx} className="text-xs text-slate-300 leading-relaxed my-0.5">
        {renderInlineMarkdown(line)}
      </p>
    );
  });
}

// ── Main Chat Component ─────────────────────────────────────────────────────

export default function ChatAssistant({
  userProfile,
  balance,
  monthlyIncome,
  monthlyExpenses,
  savingsRate,
  healthScore,
  lifeEvents,
  recommendations
}: ChatAssistantProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [sessions, setSessions] = useState<DBChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | undefined>(undefined);
  const [inputValue, setInputValue] = useState('');
  const [isPending, setIsPending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editTitleText, setEditTitleText] = useState('');
  
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const userId = userProfile?.id || 'd8b5b7e2-45a7-4b71-b295-69bc92e071dc';

  // Load chat sessions & handle legacy history migration on mount / user change
  useEffect(() => {
    async function loadSessionsAndHistory() {
      setLoadingHistory(true);
      try {
        const loadedSessions = await fetchChatSessions(userId);
        const legacyMsgs = await fetchChatHistory(userId);
        
        let finalSessions = [...loadedSessions];
        let currentSessionId: string | undefined = undefined;
        let activeMsgs: ChatMessage[] = [];

        if (legacyMsgs.length > 0) {
          // Find or create a "Legacy Conversation" session to group old sessionless messages
          let legacySession = loadedSessions.find(s => s.title === 'Legacy Conversation');
          if (!legacySession) {
            legacySession = (await createChatSession(userId, 'Legacy Conversation')) || undefined;
            if (legacySession) {
              await migrateLegacyMessagesToSession(userId, legacySession.id, legacyMsgs);
              finalSessions = [legacySession, ...loadedSessions];
            }
          }
          if (legacySession) {
            currentSessionId = legacySession.id;
            activeMsgs = legacyMsgs.map(m => ({
              role: m.role,
              text: m.text,
              timestamp: m.timestamp
            }));
          }
        } else if (loadedSessions.length > 0) {
          currentSessionId = loadedSessions[0].id;
          const sessionMsgs = await fetchChatHistory(userId, currentSessionId);
          activeMsgs = sessionMsgs.map(m => ({
            role: m.role,
            text: m.text,
            timestamp: m.timestamp
          }));
        } else {
          currentSessionId = undefined;
          activeMsgs = [];
        }

        setSessions(finalSessions);
        setActiveSessionId(currentSessionId);
        setMessages(activeMsgs);
      } catch (err) {
        console.error('Failed to load chat history:', err);
      } finally {
        setLoadingHistory(false);
      }
    }
    loadSessionsAndHistory();
  }, [userId, userProfile]);

  // Load messages whenever activeSessionId changes
  useEffect(() => {
    if (activeSessionId === undefined) {
      setMessages([]);
      return;
    }

    async function loadActiveSessionMessages() {
      setLoadingHistory(true);
      try {
        const sessionMsgs = await fetchChatHistory(userId, activeSessionId);
        setMessages(sessionMsgs.map(m => ({
          role: m.role,
          text: m.text,
          timestamp: m.timestamp
        })));
      } catch (err) {
        console.error('Failed to load active session messages:', err);
      } finally {
        setLoadingHistory(false);
      }
    }

    loadActiveSessionMessages();
  }, [activeSessionId, userId]);

  // Scroll to bottom whenever messages list updates
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isPending]);

  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isPending) return;

    let currentSessionId = activeSessionId;
    const userMsgTimestamp = new Date().toISOString();
    const userMsg: ChatMessage = { 
      role: 'user', 
      text: textToSend,
      timestamp: userMsgTimestamp
    };
    
    // Add user message to UI immediately
    setMessages(prev => [...prev, userMsg]);
    setInputValue('');
    setIsPending(true);

    try {
      // If we are starting a brand new conversation
      if (!currentSessionId) {
        const rawTitle = textToSend.replace(/[#*`\n]/g, '').trim();
        const title = rawTitle.length > 25 ? rawTitle.substring(0, 25) + '...' : rawTitle;
        const newSession = await createChatSession(userId, title || 'New Conversation');
        if (newSession) {
          currentSessionId = newSession.id;
          setActiveSessionId(currentSessionId);
          setSessions(prev => [newSession, ...prev]);
        } else {
          throw new Error('Failed to create session');
        }
      }

      // Save user message to Firestore
      await saveChatMessage(userId, 'user', textToSend, currentSessionId);

      const context: FinancialContext = {
        balance,
        income: monthlyIncome,
        expenses: monthlyExpenses,
        savingsRate,
        wellnessScore: healthScore,
        detectedEvents: lifeEvents.map(e => `${e.name}: ${e.description}`),
        recommendations: recommendations.map(r => `${r.title}: ${r.description}`)
      };

      // Call Gemini/simulated backend API
      const reply = await askFinancialCoach(textToSend, messages, context);
      
      const botMsgTimestamp = new Date().toISOString();
      const botMsg: ChatMessage = { 
        role: 'model', 
        text: reply,
        timestamp: botMsgTimestamp
      };

      // Save bot reply to Firestore
      await saveChatMessage(userId, 'model', reply, currentSessionId);

      setMessages(prev => [...prev, botMsg]);

      // Update sessions array in-place to update timestamp & bubble it to the top
      setSessions(prev => {
        const updated = prev.map(s => 
          s.id === currentSessionId 
            ? { ...s, updated_at: new Date().toISOString() } 
            : s
        );
        return updated.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
      });

    } catch (err) {
      console.error('Error fetching chat response:', err);
      const errMsg = '⚠️ *Sorry, I encountered an error while processing your request. Please try again.*';
      
      if (currentSessionId) {
        await saveChatMessage(userId, 'model', errMsg, currentSessionId);
      }

      const errLocal: ChatMessage = {
        role: 'model',
        text: errMsg,
        timestamp: new Date().toISOString()
      };
      setMessages(prev => [...prev, errLocal]);
    } finally {
      setIsPending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(inputValue);
    }
  };

  const startNewChat = () => {
    setActiveSessionId(undefined);
    setMessages([]);
    setIsHistoryOpen(false);
  };

  const handleRenameSession = async (sessionId: string) => {
    if (!editTitleText.trim()) return;
    try {
      const success = await renameChatSession(sessionId, editTitleText.trim());
      if (success) {
        setSessions(prev => prev.map(s => s.id === sessionId ? { ...s, title: editTitleText.trim() } : s));
      }
    } catch (err) {
      console.error('Error renaming session:', err);
    } finally {
      setEditingSessionId(null);
      setEditTitleText('');
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    if (confirm('Are you sure you want to delete this conversation?')) {
      try {
        const success = await deleteChatSession(sessionId);
        if (success) {
          setSessions(prev => prev.filter(s => s.id !== sessionId));
          if (activeSessionId === sessionId) {
            setActiveSessionId(undefined);
            setMessages([]);
          }
        }
      } catch (err) {
        console.error('Error deleting session:', err);
      }
    }
  };

  const handleClearAllHistory = async () => {
    if (confirm('Are you sure you want to delete ALL your chat history and sessions?')) {
      setLoadingHistory(true);
      try {
        for (const session of sessions) {
          await deleteChatSession(session.id);
        }
        await clearChatHistory(userId);
        setSessions([]);
        setActiveSessionId(undefined);
        setMessages([]);
      } catch (err) {
        console.error('Error clearing all history:', err);
      } finally {
        setLoadingHistory(false);
      }
    }
  };

  const groupSessions = (sessionsList: DBChatSession[]) => {
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
    const sevenDaysAgoStart = todayStart - 7 * 24 * 60 * 60 * 1000;

    const groups: { [key: string]: DBChatSession[] } = {
      'Today': [],
      'Yesterday': [],
      'Previous 7 Days': [],
      'Older': []
    };

    sessionsList.forEach(session => {
      const time = new Date(session.updated_at || session.created_at).getTime();
      if (time >= todayStart) {
        groups['Today'].push(session);
      } else if (time >= yesterdayStart) {
        groups['Yesterday'].push(session);
      } else if (time >= sevenDaysAgoStart) {
        groups['Previous 7 Days'].push(session);
      } else {
        groups['Older'].push(session);
      }
    });

    return groups;
  };

  const suggestionChips = [
    { label: 'Can I afford a car?', text: 'Can I afford a car with my current savings and income?' },
    { label: 'Improve my score', text: 'How can I improve my financial wellness score?' },
    { label: 'How much should I save?', text: 'How much should I save monthly following my salary increase?' }
  ];

  const firstName = userProfile?.full_name?.split(' ')[0] || 'Customer';
  const welcomeGreetingText = `### Welcome, ${firstName}! 👋\n\nI am your **SBI LifePilot AI Financial Coach**. I have analyzed your transactions and wealth indicators.\n\nHere is what I've identified:\n* Your current **Wellness Score is ${healthScore}/100**.\n* A monthly savings rate of **${Math.round(savingsRate)}%**.\n* Live recommended actions and matches, including ${recommendations.length > 0 ? `**${recommendations[0].title}**` : 'our core high-yield programs'}.\n\nAsk me anything! Tap a quick suggestion below or write a custom message.`;

  const displayMessages = messages.length > 0 
    ? messages 
    : [{ role: 'model' as const, text: welcomeGreetingText }];

  return (
    <div className="glass-card flex flex-col h-[580px] border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.4)] overflow-hidden relative">
      
      {/* Drawer Backdrop Overlay */}
      {isHistoryOpen && (
        <div 
          onClick={() => setIsHistoryOpen(false)}
          className="absolute inset-0 bg-black/60 backdrop-blur-[2px] z-20 transition-opacity duration-200"
        />
      )}

      {/* Sliding Drawer Panel */}
      <div className={`
        absolute inset-y-0 left-0 w-[260px] bg-slate-950/95 backdrop-blur-md border-r border-white/10 z-30 flex flex-col p-4 shadow-2xl transition-transform duration-300 ease-in-out transform
        ${isHistoryOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-4 shrink-0">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-secondary" />
            <span className="text-xs font-black text-white uppercase tracking-wider">Chat History</span>
          </div>
          <button 
            onClick={() => setIsHistoryOpen(false)}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-white/5 transition-all cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* New Chat Button */}
        <button
          onClick={startNewChat}
          className="w-full mb-4 py-2 px-3 rounded-xl border border-white/10 hover:border-secondary/30 bg-white/5 hover:bg-secondary/15 text-xs font-black text-white flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer shadow-lg shadow-black/20 hover:scale-[1.01] active:scale-[0.99]"
        >
          <Plus className="w-3.5 h-3.5 text-secondary" />
          New Chat
        </button>

        {/* Chat Sessions list */}
        <div className="flex-grow overflow-y-auto space-y-4 no-scrollbar pr-1">
          {sessions.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-[11px] font-medium">
              No past conversations.
            </div>
          ) : (
            Object.entries(groupSessions(sessions)).map(([groupName, groupList]) => {
              if (groupList.length === 0) return null;
              return (
                <div key={groupName} className="space-y-1">
                  <h5 className="text-[9px] uppercase font-black tracking-wider text-slate-500 px-2 mb-1.5">{groupName}</h5>
                  <div className="space-y-0.5">
                    {groupList.map(session => {
                      const isActive = activeSessionId === session.id;
                      const isEditing = editingSessionId === session.id;

                      return (
                        <div
                          key={session.id}
                          className={`
                            group relative flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all duration-200
                            ${isActive 
                              ? 'bg-gradient-to-r from-primary/30 to-secondary/15 text-white border-l-2 border-secondary font-bold' 
                              : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
                            }
                          `}
                        >
                          <div 
                            onClick={() => {
                              if (!isEditing) {
                                setActiveSessionId(session.id);
                                setIsHistoryOpen(false);
                              }
                            }}
                            className="flex items-center gap-2 flex-grow min-w-0 cursor-pointer text-left"
                          >
                            <MessageSquare className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-secondary' : 'text-slate-500'}`} />
                            {isEditing ? (
                              <input
                                type="text"
                                value={editTitleText}
                                onChange={(e) => setEditTitleText(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleRenameSession(session.id);
                                  if (e.key === 'Escape') setEditingSessionId(null);
                                }}
                                autoFocus
                                onClick={(e) => e.stopPropagation()}
                                className="bg-slate-900 border border-white/20 rounded px-1.5 py-0.5 text-xs text-white w-[130px] focus:outline-none focus:border-secondary"
                              />
                            ) : (
                              <span className="truncate text-xs text-slate-300 w-[140px]">{session.title}</span>
                            )}
                          </div>

                          {/* Action buttons */}
                          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity ml-1.5 shrink-0">
                            {isEditing ? (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleRenameSession(session.id);
                                  }}
                                  className="p-0.5 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded transition-colors cursor-pointer"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingSessionId(null);
                                  }}
                                  className="p-0.5 text-slate-400 hover:text-slate-300 hover:bg-slate-500/10 rounded transition-colors cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setEditingSessionId(session.id);
                                    setEditTitleText(session.title);
                                  }}
                                  className="p-0.5 text-slate-400 hover:text-white hover:bg-white/5 rounded transition-colors cursor-pointer"
                                  title="Rename"
                                >
                                  <Edit2 className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteSession(session.id);
                                  }}
                                  className="p-0.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors cursor-pointer"
                                  title="Delete"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Drawer Footer */}
        {sessions.length > 0 && (
          <div className="border-t border-white/5 pt-3 mt-3 shrink-0">
            <button
              onClick={handleClearAllHistory}
              className="w-full py-2 px-3 rounded-lg hover:bg-red-500/10 text-[10px] font-bold text-slate-400 hover:text-red-400 border border-transparent hover:border-red-500/20 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              Clear All Conversations
            </button>
          </div>
        )}
      </div>

      {/* Chat Header */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/5 bg-gradient-to-r from-primary/10 to-secondary/10 shrink-0 z-10 relative">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setIsHistoryOpen(!isHistoryOpen)}
            title="Open Chat History"
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <Menu className="w-4.5 h-4.5" />
          </button>
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white glow-cyan/15">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-black text-white tracking-wide">AI Financial Coach</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>
            <span className="text-[10px] text-slate-400 block font-medium leading-none mt-0.5">Powered by Gemini AI</span>
          </div>
        </div>
        <button
          onClick={startNewChat}
          title="New Conversation"
          className="p-1.5 rounded-lg text-slate-400 hover:text-secondary hover:bg-secondary/10 transition-colors cursor-pointer"
        >
          <Plus className="w-4.5 h-4.5" />
        </button>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-grow overflow-y-auto p-4 space-y-4 bg-slate-950/20">
        {loadingHistory ? (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-secondary" />
            <span className="text-[11px] text-slate-400 font-medium">Loading conversation...</span>
          </div>
        ) : (
          <>
            {displayMessages.map((msg, index) => {
              const isBot = msg.role === 'model';
              return (
                <div
                  key={index}
                  className={`flex items-start gap-2.5 max-w-[85%] animate-fadeIn ${
                    isBot ? 'self-start' : 'self-end flex-row-reverse ml-auto'
                  }`}
                >
                  {/* Message Icon */}
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-white ${
                      isBot 
                        ? 'bg-slate-900 border border-white/5' 
                        : 'bg-secondary glow-cyan/10'
                    }`}
                  >
                    {isBot ? <Bot className="w-3.5 h-3.5 text-secondary" /> : <User className="w-3.5 h-3.5" />}
                  </div>

                  {/* Message Bubble */}
                  <div
                    className={`p-3 rounded-2xl text-xs ${
                      isBot
                        ? 'bg-slate-900/80 border border-white/5 text-slate-300 rounded-tl-none'
                        : 'bg-gradient-to-r from-primary to-secondary text-white rounded-tr-none shadow-md shadow-secondary/5'
                    }`}
                  >
                    {isBot ? (
                      <div className="space-y-1">{parseMarkdown(msg.text)}</div>
                    ) : (
                      <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                    )}
                  </div>
                </div>
              );
            })}

            {/* Loading / Generating State */}
            {isPending && (
              <div className="flex items-start gap-2.5 max-w-[85%] animate-pulse">
                <div className="w-7 h-7 rounded-lg bg-slate-900 border border-white/5 flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5 text-secondary" />
                </div>
                <div className="p-3 bg-slate-900/60 border border-white/5 rounded-2xl rounded-tl-none text-slate-400 flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-secondary" />
                  <span className="text-[11px] font-medium tracking-wide">Coach is thinking...</span>
                </div>
              </div>
            )}
          </>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggestion Chips & Message Input */}
      <div className="p-3 border-t border-white/5 bg-slate-950/40 space-y-2.5 shrink-0 z-10 relative">
        
        {/* Suggestion Chips */}
        {!isPending && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {suggestionChips.map((chip, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(chip.text)}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full border border-white/5 bg-white/5 hover:bg-secondary/15 hover:border-secondary/20 hover:text-white text-[10px] font-semibold text-slate-400 transition-all shrink-0 cursor-pointer"
              >
                <HelpCircle className="w-3.5 h-3.5 text-secondary" />
                {chip.label}
              </button>
            ))}
          </div>
        )}

        {/* Input Bar */}
        <div className="relative flex items-end gap-2">
          <textarea
            rows={1}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a financial question..."
            disabled={isPending || loadingHistory}
            className="flex-grow max-h-24 resize-none pl-3.5 pr-10 py-2.5 bg-slate-900/90 border border-white/10 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-secondary focus:ring-1 focus:ring-secondary transition-all"
          />
          <button
            onClick={() => handleSendMessage(inputValue)}
            disabled={!inputValue.trim() || isPending || loadingHistory}
            className="absolute right-1.5 bottom-1.5 p-2 rounded-lg bg-gradient-to-r from-primary to-secondary text-white hover:opacity-95 disabled:opacity-40 disabled:cursor-not-allowed hover:scale-[1.03] active:scale-[0.97] transition-all cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      
    </div>
  );
}
