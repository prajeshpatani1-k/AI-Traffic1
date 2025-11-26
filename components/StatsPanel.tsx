import React from 'react';
import { SimulationStats } from '../types';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { Activity, Clock, Car, Zap } from 'lucide-react';

interface StatsPanelProps {
  stats: SimulationStats;
  history: { time: string; waitTime: number; congestion: number }[];
}

const StatCard = ({ icon: Icon, label, value, color, unit }: any) => (
  <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 hover:border-gray-600 transition-colors">
    <div className="flex justify-between items-start mb-2">
      <div className={`p-2 rounded-lg bg-gray-700/50 ${color}`}>
        <Icon size={20} />
      </div>
    </div>
    <div className="text-gray-400 text-xs uppercase tracking-wider font-semibold">{label}</div>
    <div className="text-2xl font-mono font-bold text-white mt-1">
      {value} <span className="text-sm text-gray-500 font-normal">{unit}</span>
    </div>
  </div>
);

const StatsPanel: React.FC<StatsPanelProps> = ({ stats, history }) => {
  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          icon={Car} 
          label="Processed" 
          value={stats.totalCarsProcessed} 
          unit="Vehicles"
          color="text-blue-400"
        />
        <StatCard 
          icon={Clock} 
          label="Avg Commute" 
          value={stats.averageWaitTime.toFixed(1)} 
          unit="sec"
          color="text-yellow-400"
        />
        <StatCard 
          icon={Activity} 
          label="Congestion" 
          value={stats.congestionLevel.toFixed(0)} 
          unit="%"
          color="text-red-400"
        />
        <StatCard 
          icon={Zap} 
          label="AI Opts" 
          value={stats.aiOptimizationCount} 
          unit="Actions"
          color="text-purple-400"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 h-64">
        <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex flex-col">
          <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
            <Clock size={14} /> Wait Time Trend
          </h3>
          <div className="flex-1 min-h-0">
             <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={history}>
                <defs>
                  <linearGradient id="colorWait" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#fbbf24" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#fbbf24" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="time" hide />
                <YAxis stroke="#6b7280" fontSize={10} tickFormatter={(val) => val.toFixed(0)} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                  itemStyle={{ color: '#fbbf24' }}
                />
                <Area type="monotone" dataKey="waitTime" stroke="#fbbf24" fillOpacity={1} fill="url(#colorWait)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-gray-800 p-4 rounded-xl border border-gray-700 flex flex-col">
          <h3 className="text-sm font-semibold text-gray-300 mb-4 flex items-center gap-2">
            <Activity size={14} /> Congestion Levels
          </h3>
          <div className="flex-1 min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={history}>
                <XAxis dataKey="time" hide />
                <YAxis stroke="#6b7280" fontSize={10} domain={[0, 100]} />
                <Tooltip 
                   contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#f3f4f6' }}
                   itemStyle={{ color: '#ef4444' }}
                />
                <Line type="monotone" dataKey="congestion" stroke="#ef4444" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatsPanel;
