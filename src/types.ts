export type TraderType = "intraday" | "swing" | "fno" | "investor";

export type Emotion = 
  | "Calm" 
  | "Happy" 
  | "Confident" 
  | "Greedy" 
  | "Fearful" 
  | "Stressed" 
  | "Impulsive";

export interface Strategy {
  id: string;
  userId: string;
  name: string;
  description: string;
  createdAt: string;
}

export interface Trade {
  id: string;
  userId: string;
  symbol: string;
  type: "LONG" | "SHORT";
  entryPrice: number;
  exitPrice?: number;
  quantity: number;
  entryDate: string; // ISO string
  exitDate?: string; // ISO string
  status: "active" | "closed";
  emotion: Emotion;
  exitEmotion?: Emotion;
  strategyId: string; // references Strategy.id or "none"
  tags: string[];
  indicators: string[]; // e.g. ["RSI", "SMA-50"]
  notes?: string;
  capitalDeployed: number;
  pnl?: number; // calculated exitPrice - entryPrice * quantity (adjusted for type)
  roi?: number; // pnl / capitalDeployed * 100
  tradeType?: "intraday" | "swing" | "fno" | "investor";
  stopLoss?: number;
  target?: number;
  isMultipleTargets?: boolean;
  targets?: Array<{ price: number; quantity: number }>;
}

export interface UserPreferences {
  uid: string;
  email: string;
  displayName: string;
  traderType: TraderType;
  traderTypes?: TraderType[];
  capital: number;
  theme: "light" | "dark";
  createdAt: string;
}
