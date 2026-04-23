import React from 'react';
import { motion } from 'motion/react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { FoodEntry, WeightEntry, UserProfile } from '../../types';
import { format, subDays, startOfToday } from 'date-fns';

interface ProgressChartsProps {
  foodEntries: FoodEntry[];
  weightHistory: WeightEntry[];
  profile: UserProfile;
}

export default function ProgressCharts({ foodEntries, weightHistory, profile }: ProgressChartsProps) {
  const last7Days = Array.from({ length: 7 }).map((_, i) => {
    const date = subDays(new Date(), 6 - i);
    const dateStr = format(date, 'yyyy-MM-dd');
    const dayCalories = foodEntries
      .filter(e => {
        const ts = e.timestamp;
        const eDateStr = (ts && typeof ts === 'object' && 'toDate' in ts) 
          ? ts.toDate().toISOString().split('T')[0]
          : (typeof ts === 'string' ? ts.split('T')[0] : '');
        return eDateStr === dateStr;
      })
      .reduce((sum, e) => sum + e.calories, 0);
    
    return {
      name: format(date, 'EEE'),
      calories: dayCalories,
      goal: profile.dailyCalorieGoal
    };
  });

  return (
    <div className="p-6 pt-12 space-y-8 pb-32">
        <h2 className="text-3xl font-black">Your Progress</h2>

        <div className="glass-card rounded-[2.5rem] p-6 space-y-6">
            <div className="flex justify-between items-end">
                <div>
                     <h3 className="text-lg font-bold">Kcal History</h3>
                     <p className="text-xs text-slate-500 font-medium">Last 7 Days</p>
                </div>
                <div className="text-right">
                    <span className="text-2xl font-black text-cyan-400">1.8k</span>
                    <p className="text-[10px] text-slate-500 uppercase font-black">Avg Daily</p>
                </div>
            </div>

            <div className="h-48 w-full -ml-4">
                <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={last7Days}>
                        <defs>
                            <linearGradient id="colorCal" x1="0" y1="0" x2="0" y2="100%">
                                <stop offset="5%" stopColor="#22d3ee" stopOpacity={0.3}/>
                                <stop offset="95%" stopColor="#22d3ee" stopOpacity={0}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                        <XAxis 
                            dataKey="name" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: 'bold' }} 
                        />
                        <Tooltip 
                           contentStyle={{ backgroundColor: '#1e1b4b', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                           itemStyle={{ color: '#22d3ee' }}
                        />
                        <Area 
                            type="monotone" 
                            dataKey="calories" 
                            stroke="#22d3ee" 
                            strokeWidth={3} 
                            fillOpacity={1} 
                            fill="url(#colorCal)" 
                        />
                    </AreaChart>
                </ResponsiveContainer>
            </div>
        </div>

        <div className="glass-card rounded-[2.5rem] p-6 space-y-6">
            <h3 className="text-lg font-bold">Weight Tracker</h3>
            <div className="h-48 w-full -ml-4">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightHistory.length > 0 ? weightHistory : last7Days.map(d => ({ date: d.name, weight: profile.weight }))}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                        <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fill: 'rgba(255,255,255,0.4)', fontSize: 10, fontWeight: 'bold' }} 
                        />
                        <Tooltip 
                           contentStyle={{ backgroundColor: '#1e1b4b', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.1)', color: '#fff' }}
                           itemStyle={{ color: '#8b5cf6' }}
                        />
                        <Line 
                            type="monotone" 
                            dataKey="weight" 
                            stroke="#8b5cf6" 
                            strokeWidth={3} 
                            dot={{ fill: '#8b5cf6', strokeWidth: 2, r: 4 }}
                            activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                        />
                    </LineChart>
                </ResponsiveContainer>
            </div>
            <div className="flex justify-between items-center pt-2">
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-purple-500" />
                    <span className="text-xs text-slate-400 font-medium">Body Weight (kg)</span>
                </div>
                <button className="text-[10px] uppercase font-black tracking-widest text-purple-400">Update Scale</button>
            </div>
        </div>
    </div>
  );
}
