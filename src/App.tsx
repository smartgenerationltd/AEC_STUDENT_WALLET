/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { 
  Wallet, 
  Target, 
  MessageSquare, 
  Send, 
  History, 
  User as UserIcon, 
  Plus, 
  ArrowUpRight, 
  ArrowDownLeft,
  ChevronRight,
  Bell,
  Search,
  Globe,
  CreditCard,
  Smartphone
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { format } from 'date-fns';
import { GoogleGenAI } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { User, SavingsGoal, Transaction, ChatMessage, COUNTRIES } from './types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'savings' | 'chat' | 'history' | 'profile'>('dashboard');
  const [user, setUser] = useState<User | null>(null);
  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const userId = "user_123"; // Mock logged in user

  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    } else {
      setLoading(false);
    }
  }, [isAuthenticated]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [userRes, goalsRes, txRes] = await Promise.all([
        fetch(`/api/user/${userId}`),
        fetch(`/api/savings/${userId}`),
        fetch(`/api/transactions/${userId}`)
      ]);
      
      setUser(await userRes.json());
      setGoals(await goalsRes.json());
      setTransactions(await txRes.json());
    } catch (error) {
      console.error("Error fetching data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-16 h-16 bg-emerald-500 rounded-full mb-4 flex items-center justify-center">
            <Wallet className="text-white w-8 h-8" />
          </div>
          <p className="text-slate-500 font-medium">EAC Student Pay</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <SignIn onSignIn={() => {
      setIsAuthenticated(true);
      setLoading(true);
    }} />;
  }

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-slate-50">
        <div className="animate-pulse flex flex-col items-center">
          <div className="w-16 h-16 bg-emerald-500 rounded-full mb-4 flex items-center justify-center">
            <Wallet className="text-white w-8 h-8" />
          </div>
          <p className="text-slate-500 font-medium">Loading your wallet...</p>
        </div>
      </div>
    );
  }

  if (!user.country || !user.currency) {
    return <SetupWallet user={user} onComplete={fetchData} />;
  }

  return (
    <div className="mobile-container">
      {/* Header */}
      <header className="px-6 pt-8 pb-4 flex items-center justify-between bg-white sticky top-0 z-10">
        <div>
          <h1 className="text-xs font-bold text-emerald-600 uppercase tracking-widest">EAC Student Pay</h1>
          <p className="text-lg font-bold text-slate-900">Hello, {user?.name.split(' ')[0]}</p>
        </div>
        <div className="flex gap-3">
          <button className="p-2 rounded-full bg-slate-100 text-slate-600 relative">
            <Bell size={20} />
            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
          </button>
          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold border-2 border-emerald-200">
            {user?.name.charAt(0)}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-6 pb-24">
        <AnimatePresence mode="wait">
          {activeTab === 'dashboard' && <Dashboard user={user!} goals={goals} transactions={transactions} onTransfer={() => setShowTransferModal(true)} onDeposit={() => setShowPaymentModal(true)} />}
          {activeTab === 'savings' && <Savings goals={goals} onRefresh={fetchData} />}
          {activeTab === 'chat' && <AIChat userId={userId} />}
          {activeTab === 'history' && <HistoryTab transactions={transactions} />}
          {activeTab === 'profile' && <Profile user={user!} />}
        </AnimatePresence>
      </main>

      {/* Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 max-w-md mx-auto bg-white/90 backdrop-blur-lg border-t border-slate-100 px-6 py-3 flex justify-between items-center z-20">
        <NavButton icon={<Wallet size={24} />} label="Wallet" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
        <NavButton icon={<Target size={24} />} label="Goals" active={activeTab === 'savings'} onClick={() => setActiveTab('savings')} />
        <NavButton icon={<MessageSquare size={24} />} label="AI Coach" active={activeTab === 'chat'} onClick={() => setActiveTab('chat')} />
        <NavButton icon={<History size={24} />} label="Activity" active={activeTab === 'history'} onClick={() => setActiveTab('history')} />
        <NavButton icon={<UserIcon size={24} />} label="Me" active={activeTab === 'profile'} onClick={() => setActiveTab('profile')} />
      </nav>

      {/* Modals */}
      {showTransferModal && <TransferModal onClose={() => setShowTransferModal(false)} onComplete={fetchData} user={user!} />}
      {showPaymentModal && <PaymentModal onClose={() => setShowPaymentModal(false)} onComplete={fetchData} user={user!} />}
    </div>
  );
}

function SetupWallet({ user, onComplete }: { user: User, onComplete: () => void }) {
  const [selectedCountry, setSelectedCountry] = useState(COUNTRIES[0]);
  const [loading, setLoading] = useState(false);

  const handleSetup = async () => {
    setLoading(true);
    try {
      await fetch('/api/user/setup-wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          country: selectedCountry.name,
          currency: selectedCountry.currency
        })
      });
      onComplete();
    } catch (error) {
      console.error("Setup error:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mobile-container bg-slate-50 flex flex-col p-8">
      <div className="flex-1 flex flex-col justify-center">
        <motion.div 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="text-center mb-12"
        >
          <div className="w-20 h-20 bg-emerald-100 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <Globe className="text-emerald-600 w-10 h-10" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mb-2">Setup Your Wallet</h1>
          <p className="text-slate-500 text-sm">Choose your primary country to start saving and sending money across the EAC.</p>
        </motion.div>

        <div className="space-y-3">
          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest ml-1">Select Country</label>
          <div className="grid grid-cols-1 gap-3">
            {COUNTRIES.map(country => (
              <button
                key={country.code}
                onClick={() => setSelectedCountry(country)}
                className={cn(
                  "flex items-center justify-between p-4 rounded-2xl border-2 transition-all",
                  selectedCountry.code === country.code 
                    ? "border-emerald-500 bg-emerald-50 text-emerald-900" 
                    : "border-white bg-white text-slate-600"
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{country.flag}</span>
                  <div className="text-left">
                    <p className="font-bold text-sm">{country.name}</p>
                    <p className="text-[10px] opacity-60 uppercase font-bold">{country.currency}</p>
                  </div>
                </div>
                {selectedCountry.code === country.code && (
                  <div className="w-5 h-5 bg-emerald-500 rounded-full flex items-center justify-center">
                    <div className="w-2 h-2 bg-white rounded-full"></div>
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="pt-8">
        <button 
          onClick={handleSetup}
          disabled={loading}
          className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-emerald-100 disabled:opacity-50 active:scale-95 transition-all"
        >
          {loading ? 'Creating Wallet...' : 'Create Wallet'}
        </button>
        <p className="text-center text-[10px] text-slate-400 mt-4 font-medium italic">
          * You'll receive a 5,000 {selectedCountry.currency} welcome bonus!
        </p>
      </div>
    </div>
  );
}

function SignIn({ onSignIn }: { onSignIn: () => void }) {
  return (
    <div className="mobile-container bg-emerald-600 flex flex-col items-center justify-center p-8 text-white">
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="mb-12 text-center"
      >
        <div className="w-24 h-24 bg-white rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-2xl">
          <Wallet className="text-emerald-600 w-12 h-12" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">EAC Student Pay</h1>
        <p className="text-emerald-100 text-sm">Empowering students across East Africa</p>
      </motion.div>

      <div className="w-full space-y-4">
        <SignInButton 
          icon={<div className="w-5 h-5 bg-white rounded-full flex items-center justify-center text-[10px] text-slate-900 font-bold">G</div>} 
          label="Continue with Google" 
          onClick={onSignIn}
          primary
        />
        <div className="flex items-center gap-4 my-6">
          <div className="h-[1px] flex-1 bg-emerald-400/30"></div>
          <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-200">Or use other accounts</span>
          <div className="h-[1px] flex-1 bg-emerald-400/30"></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <SignInButton icon={<Globe size={18} />} label="Microsoft" onClick={onSignIn} />
          <SignInButton icon={<Globe size={18} />} label="Facebook" onClick={onSignIn} />
          <SignInButton icon={<Globe size={18} />} label="Instagram" onClick={onSignIn} />
          <SignInButton icon={<Globe size={18} />} label="X / Twitter" onClick={onSignIn} />
        </div>
      </div>

      <p className="mt-12 text-[10px] text-emerald-200 text-center leading-relaxed">
        By continuing, you agree to our <br />
        <span className="underline">Terms of Service</span> and <span className="underline">Privacy Policy</span>
      </p>
    </div>
  );
}

function SignInButton({ icon, label, onClick, primary = false }: { icon: React.ReactNode, label: string, onClick: () => void, primary?: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center justify-center gap-3 py-4 rounded-2xl font-bold text-sm transition-all active:scale-95",
        primary 
          ? "bg-white text-emerald-700 shadow-xl shadow-emerald-900/20" 
          : "bg-emerald-500/50 border border-emerald-400/30 text-white"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function NavButton({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all duration-300",
        active ? "text-emerald-600 scale-110" : "text-slate-400"
      )}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-tighter">{label}</span>
    </button>
  );
}

function Dashboard({ user, goals, transactions, onTransfer, onDeposit }: { user: User, goals: SavingsGoal[], transactions: Transaction[], onTransfer: () => void, onDeposit: () => void }) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="space-y-6"
    >
      {/* Balance Card */}
      <div className="bg-slate-900 rounded-3xl p-6 text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/20 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="relative z-10">
          <div className="flex justify-between items-start mb-4">
            <span className="text-slate-400 text-sm font-medium">Available Balance</span>
            <div className="flex items-center gap-1 bg-white/10 px-2 py-1 rounded-lg text-xs">
              <Globe size={12} />
              <span>{user.country}</span>
            </div>
          </div>
          <div className="flex items-baseline gap-2 mb-8">
            <span className="text-4xl font-bold tracking-tight">{user.currency}</span>
            <span className="text-5xl font-bold tracking-tight">{user.balance.toLocaleString()}</span>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <button 
              onClick={onDeposit}
              className="bg-emerald-500 hover:bg-emerald-600 text-white py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowDownLeft size={20} />
              Deposit
            </button>
            <button 
              onClick={onTransfer}
              className="bg-white/10 hover:bg-white/20 text-white py-3 rounded-2xl font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <ArrowUpRight size={20} />
              Transfer
            </button>
          </div>
        </div>
      </div>

      {/* Savings Progress */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-slate-900">Savings Goals</h2>
          <button className="text-emerald-600 text-sm font-bold flex items-center gap-1">
            View All <ChevronRight size={16} />
          </button>
        </div>
        <div className="space-y-4">
          {goals.map(goal => (
            <div key={goal.id} className="bg-white border border-slate-100 p-4 rounded-2xl shadow-sm">
              <div className="flex justify-between items-start mb-2">
                <div>
                  <h3 className="font-bold text-slate-800">{goal.title}</h3>
                  <p className="text-xs text-slate-500">Target: {user.currency} {goal.target_amount.toLocaleString()}</p>
                </div>
                <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">
                  {Math.round((goal.current_amount / goal.target_amount) * 100)}%
                </span>
              </div>
              <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(goal.current_amount / goal.target_amount) * 100}%` }}
                  className="h-full bg-emerald-500"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Recent Activity */}
      <section>
        <h2 className="text-lg font-bold text-slate-900 mb-4">Recent Activity</h2>
        <div className="space-y-3">
          {transactions.slice(0, 3).map(tx => (
            <div key={tx.id} className="flex items-center gap-4 p-3 hover:bg-slate-50 rounded-2xl transition-colors cursor-pointer">
              <div className={cn(
                "w-12 h-12 rounded-2xl flex items-center justify-center",
                tx.amount > 0 ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"
              )}>
                {tx.amount > 0 ? <ArrowDownLeft size={24} /> : <ArrowUpRight size={24} />}
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-slate-800 text-sm">{tx.description}</h4>
                <p className="text-xs text-slate-500">{format(new Date(tx.timestamp), 'MMM d, h:mm a')}</p>
              </div>
              <div className="text-right">
                <p className={cn(
                  "font-bold text-sm",
                  tx.amount > 0 ? "text-emerald-600" : "text-slate-900"
                )}>
                  {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString()}
                </p>
                <p className="text-[10px] font-bold text-slate-400 uppercase">{tx.status}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}

function Savings({ goals, onRefresh }: { goals: SavingsGoal[], onRefresh: () => void }) {
  const [showAddGoal, setShowAddGoal] = useState(false);

  return (
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="space-y-6"
    >
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-900">Savings</h2>
        <button 
          onClick={() => setShowAddGoal(true)}
          className="bg-emerald-500 text-white p-2 rounded-xl shadow-lg shadow-emerald-200"
        >
          <Plus size={24} />
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {goals.map(goal => (
          <div key={goal.id} className="bg-white border border-slate-100 p-6 rounded-3xl shadow-sm">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Target size={24} />
              </div>
              <div className="flex-1">
                <h3 className="font-bold text-slate-900">{goal.title}</h3>
                <p className="text-xs text-slate-500">{goal.category} • Due {format(new Date(goal.deadline), 'MMM yyyy')}</p>
              </div>
            </div>
            
            <div className="flex justify-between items-end mb-2">
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Saved</p>
                <p className="text-xl font-bold text-slate-900">KES {goal.current_amount.toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Target</p>
                <p className="text-sm font-bold text-slate-600">KES {goal.target_amount.toLocaleString()}</p>
              </div>
            </div>

            <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden mb-4">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${(goal.current_amount / goal.target_amount) * 100}%` }}
                className="h-full bg-emerald-500 rounded-full"
              />
            </div>

            <button 
              onClick={async () => {
                await fetch('/api/savings/add', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ goalId: goal.id, userId: goal.user_id, amount: 1000 })
                });
                onRefresh();
              }}
              className="w-full py-3 bg-slate-50 hover:bg-slate-100 text-slate-900 rounded-2xl font-bold text-sm transition-colors border border-slate-100"
            >
              Add KES 1,000
            </button>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function AIChat({ userId }: { userId: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const fetchHistory = async () => {
    const res = await fetch(`/api/chat/${userId}`);
    const data = await res.json();
    if (data.length === 0) {
      setMessages([{
        user_id: userId,
        role: 'model',
        content: "Hello! I'm your EAC Financial Coach. I can help you with savings tips, exam prep advice, or understanding cross-border payments. How can I help you today?"
      }]);
    } else {
      setMessages(data);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = { user_id: userId, role: 'user', content: input };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);

    try {
      await fetch('/api/chat/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userMsg)
      });

      const model = ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [...messages, userMsg].map(m => ({
          role: m.role,
          parts: [{ text: m.content }]
        })),
        config: {
          systemInstruction: "You are a helpful financial literacy and exam prep assistant for students in East Africa (Rwanda, Kenya, Uganda, Tanzania, Burundi, South Sudan). Provide practical advice on saving money, budgeting for school, and studying effectively. Keep responses concise and encouraging. Use local context like mobile money and regional currencies."
        }
      });

      const response = await model;
      const modelContent = response.text || "I'm sorry, I couldn't process that.";
      
      const modelMsg: ChatMessage = { user_id: userId, role: 'model', content: modelContent };
      setMessages(prev => [...prev, modelMsg]);
      
      await fetch('/api/chat/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(modelMsg)
      });
    } catch (error) {
      console.error("AI Error:", error);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col h-[calc(100vh-180px)]"
    >
      <div className="flex-1 overflow-y-auto space-y-4 pr-2">
        {messages.map((m, i) => (
          <div key={i} className={cn(
            "flex flex-col max-w-[85%]",
            m.role === 'user' ? "ml-auto items-end" : "mr-auto items-start"
          )}>
            <div className={cn(
              "p-4 rounded-3xl text-sm leading-relaxed",
              m.role === 'user' 
                ? "bg-emerald-600 text-white rounded-tr-none" 
                : "bg-slate-100 text-slate-800 rounded-tl-none"
            )}>
              <ReactMarkdown>{m.content}</ReactMarkdown>
            </div>
            <span className="text-[10px] text-slate-400 mt-1 font-bold uppercase">
              {m.role === 'user' ? 'You' : 'Coach'}
            </span>
          </div>
        ))}
        {isTyping && (
          <div className="flex gap-1 p-4 bg-slate-50 rounded-3xl w-16">
            <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce"></div>
            <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.2s]"></div>
            <div className="w-1.5 h-1.5 bg-slate-300 rounded-full animate-bounce [animation-delay:0.4s]"></div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <div className="mt-4 flex gap-2">
        <input 
          type="text" 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
          placeholder="Ask about savings or exams..."
          className="flex-1 bg-slate-100 border-none rounded-2xl px-4 py-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
        />
        <button 
          onClick={handleSend}
          disabled={!input.trim() || isTyping}
          className="bg-emerald-600 text-white p-3 rounded-2xl disabled:opacity-50 shadow-lg shadow-emerald-100"
        >
          <Send size={20} />
        </button>
      </div>
    </motion.div>
  );
}

function HistoryTab({ transactions }: { transactions: Transaction[] }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-6"
    >
      <h2 className="text-2xl font-bold text-slate-900">Activity</h2>
      <div className="space-y-4">
        {transactions.map(tx => (
          <div key={tx.id} className="bg-white border border-slate-100 p-4 rounded-2xl flex items-center gap-4">
            <div className={cn(
              "w-10 h-10 rounded-xl flex items-center justify-center",
              tx.amount > 0 ? "bg-emerald-50 text-emerald-600" : "bg-slate-50 text-slate-600"
            )}>
              {tx.type === 'transfer' ? <Globe size={20} /> : tx.type === 'savings' ? <Target size={20} /> : <Wallet size={20} />}
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-slate-800 text-sm">{tx.description}</h4>
              <p className="text-[10px] text-slate-400 font-bold uppercase">{format(new Date(tx.timestamp), 'MMM d, yyyy • h:mm a')}</p>
            </div>
            <div className="text-right">
              <p className={cn(
                "font-bold text-sm",
                tx.amount > 0 ? "text-emerald-600" : "text-slate-900"
              )}>
                {tx.amount > 0 ? '+' : ''}{tx.amount.toLocaleString()}
              </p>
              <p className="text-[10px] font-bold text-slate-400 uppercase">{tx.status}</p>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function Profile({ user }: { user: User }) {
  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="space-y-8 text-center pt-8"
    >
      <div className="relative inline-block">
        <div className="w-24 h-24 rounded-full bg-emerald-100 flex items-center justify-center text-3xl text-emerald-700 font-bold border-4 border-white shadow-xl mx-auto">
          {user.name.charAt(0)}
        </div>
        <div className="absolute bottom-0 right-0 bg-emerald-500 text-white p-1.5 rounded-full border-2 border-white">
          <Globe size={14} />
        </div>
      </div>
      
      <div>
        <h2 className="text-2xl font-bold text-slate-900">{user.name}</h2>
        <p className="text-slate-500">{user.phone}</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Country</p>
          <p className="font-bold text-slate-800">{user.country}</p>
        </div>
        <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-[10px] font-bold text-slate-400 uppercase mb-1">Currency</p>
          <p className="font-bold text-slate-800">{user.currency}</p>
        </div>
      </div>

      <div className="space-y-3">
        <ProfileLink icon={<CreditCard size={20} />} label="Linked Accounts" />
        <ProfileLink icon={<Globe size={20} />} label="Language: English" />
        <ProfileLink icon={<Smartphone size={20} />} label="Security & PIN" />
      </div>
    </motion.div>
  );
}

function ProfileLink({ icon, label }: { icon: React.ReactNode, label: string }) {
  return (
    <button className="w-full flex items-center justify-between p-4 bg-white border border-slate-100 rounded-2xl hover:bg-slate-50 transition-colors">
      <div className="flex items-center gap-3 text-slate-700">
        {icon}
        <span className="font-bold text-sm">{label}</span>
      </div>
      <ChevronRight size={18} className="text-slate-300" />
    </button>
  );
}

function TransferModal({ onClose, onComplete, user }: { onClose: () => void, onComplete: () => void, user: User }) {
  const [amount, setAmount] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState(COUNTRIES[0]);
  const [loading, setLoading] = useState(false);

  const handleTransfer = async () => {
    setLoading(true);
    try {
      await fetch('/api/transfer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, amount: Number(amount), recipientPhone: phone, recipientCountry: country.name })
      });
      onComplete();
      onClose();
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end justify-center">
      <motion.div 
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        className="bg-white w-full max-w-md rounded-t-[40px] p-8 space-y-6"
      >
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-900">Cross-Border Transfer</h2>
          <button onClick={onClose} className="text-slate-400 font-bold">Close</button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Recipient Country</label>
            <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {COUNTRIES.map(c => (
                <button 
                  key={c.code}
                  onClick={() => setCountry(c)}
                  className={cn(
                    "flex-shrink-0 px-4 py-2 rounded-xl border font-bold text-sm flex items-center gap-2 transition-all",
                    country.code === c.code ? "bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-100" : "bg-white border-slate-200 text-slate-600"
                  )}
                >
                  <span>{c.flag}</span>
                  <span>{c.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Recipient Phone (Mobile Money)</label>
            <input 
              type="tel" 
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+250..."
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-4 font-bold outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Amount ({user.currency})</label>
            <input 
              type="number" 
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-slate-50 border-none rounded-2xl px-4 py-4 text-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>
        </div>

        <button 
          onClick={handleTransfer}
          disabled={!amount || !phone || loading}
          className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-emerald-100 disabled:opacity-50"
        >
          {loading ? 'Processing...' : `Send to ${country.name}`}
        </button>
      </motion.div>
    </div>
  );
}

function PaymentModal({ onClose, onComplete, user }: { onClose: () => void, onComplete: () => void, user: User }) {
  const [method, setMethod] = useState<'momo' | 'card'>('momo');
  const [amount, setAmount] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDeposit = async () => {
    setLoading(true);
    // Mock deposit
    setTimeout(async () => {
      await fetch('/api/transfer', { // Using transfer endpoint for mock deposit too
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, amount: -Number(amount), recipientPhone: 'Self', recipientCountry: user.country })
      });
      onComplete();
      onClose();
      setLoading(false);
    }, 1500);
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-end justify-center">
      <motion.div 
        initial={{ y: "100%" }}
        animate={{ y: 0 }}
        exit={{ y: "100%" }}
        className="bg-white w-full max-w-md rounded-t-[40px] p-8 space-y-6"
      >
        <div className="flex justify-between items-center">
          <h2 className="text-xl font-bold text-slate-900">Add Funds</h2>
          <button onClick={onClose} className="text-slate-400 font-bold">Close</button>
        </div>

        <div className="flex gap-4">
          <button 
            onClick={() => setMethod('momo')}
            className={cn(
              "flex-1 p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all",
              method === 'momo' ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 text-slate-400"
            )}
          >
            <Smartphone size={24} />
            <span className="font-bold text-xs uppercase">Mobile Money</span>
          </button>
          <button 
            onClick={() => setMethod('card')}
            className={cn(
              "flex-1 p-4 rounded-2xl border-2 flex flex-col items-center gap-2 transition-all",
              method === 'card' ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 text-slate-400"
            )}
          >
            <CreditCard size={24} />
            <span className="font-bold text-xs uppercase">Card Payment</span>
          </button>
        </div>

        <div>
          <label className="text-[10px] font-bold text-slate-400 uppercase mb-2 block">Amount to Deposit ({user.currency})</label>
          <input 
            type="number" 
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0.00"
            className="w-full bg-slate-50 border-none rounded-2xl px-4 py-4 text-2xl font-bold outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <button 
          onClick={handleDeposit}
          disabled={!amount || loading}
          className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold text-lg shadow-xl shadow-emerald-100 disabled:opacity-50"
        >
          {loading ? 'Connecting to Gateway...' : `Deposit via ${method === 'momo' ? 'Mobile Money' : 'Card'}`}
        </button>
      </motion.div>
    </div>
  );
}
