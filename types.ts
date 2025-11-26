export enum Direction {
  NS = 'NS',
  EW = 'EW',
}

export enum LightState {
  RED = 'RED',
  GREEN = 'GREEN',
  YELLOW = 'YELLOW',
}

export interface Coordinates {
  x: number;
  y: number;
}

export interface Car {
  id: string;
  x: number;
  y: number;
  direction: Direction;
  speed: number;
  destination: Coordinates;
  isEmergency: boolean;
  waitingTime: number;
  roadId: string; // "from-to"
}

export interface Intersection {
  id: string;
  x: number;
  y: number;
  currentGreen: Direction;
  lightState: LightState; // State of the CURRENT GREEN direction
  timer: number;
  queueNS: number;
  queueEW: number;
  isManualOverride: boolean;
  name: string;
  aiSuggestion?: {
    nsDuration: number;
    ewDuration: number;
    reasoning?: string;
    lastUpdated: number;
  };
}

export interface SimulationStats {
  totalCarsProcessed: number;
  averageWaitTime: number;
  congestionLevel: number; // 0-100
  aiOptimizationCount: number;
  emergencyEvents: number;
  lastDeepAnalysis?: string;
}

export interface LogEntry {
  id: string;
  timestamp: string;
  message: string;
  type: 'info' | 'warning' | 'success' | 'ai' | 'thinking';
  link?: string; // Optional link for grounding data
}

export interface AIAnalysisResult {
  intersectionUpdates: {
    id: string;
    suggestedGreenDurationNS: number;
    suggestedGreenDurationEW: number;
    reasoning: string;
  }[];
  generalAdvice: string;
  suggestedSpawnRateModifier: number; // 0.1 to 2.0 multiplier for traffic generation
  groundingLinks?: { title: string; uri: string }[];
}

export interface CCTVAnalysisResult {
  riskLevel: 'LOW' | 'MODERATE' | 'CRITICAL';
  description: string;
  recommendation: string;
}

export interface DeepDiagnosticResult {
  strategicAnalysis: string;
  longTermRecommendation: string;
}

export interface AppConfig {
  trafficDensity: number; // 0.5 to 3.0
  simulationSpeed: number; // 0.5 to 2.0
  greenLightDuration: number; // 5 to 60 seconds
  showGrid: boolean;
  showDebugInfo: boolean;
  darkMode: boolean; // Placeholder for now, app is always dark
}