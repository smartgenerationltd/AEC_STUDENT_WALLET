export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  country: string;
  currency: string;
  balance: number;
}

export interface SavingsGoal {
  id: string;
  user_id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  deadline: string;
  category: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  amount: number;
  currency: string;
  type: 'deposit' | 'withdrawal' | 'transfer' | 'savings';
  status: 'pending' | 'completed' | 'failed';
  description: string;
  timestamp: string;
}

export interface ChatMessage {
  id?: number;
  user_id: string;
  role: 'user' | 'model';
  content: string;
  timestamp?: string;
}

export type CountryCode = 'RW' | 'KE' | 'UG' | 'TZ' | 'BI' | 'SS';

export const COUNTRIES = [
  { name: 'Rwanda', code: 'RW', currency: 'RWF', flag: '🇷🇼' },
  { name: 'Kenya', code: 'KE', currency: 'KES', flag: '🇰🇪' },
  { name: 'Uganda', code: 'UG', currency: 'UGX', flag: '🇺🇬' },
  { name: 'Tanzania', code: 'TZ', currency: 'TZS', flag: '🇹🇿' },
  { name: 'Burundi', code: 'BI', currency: 'BIF', flag: '🇧🇮' },
  { name: 'South Sudan', code: 'SS', currency: 'SSP', flag: '🇸🇸' },
];
