import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: { value: number; isPositive: boolean };
  color: 'sky' | 'emerald' | 'amber' | 'red' | 'indigo';
}

export default function StatCard({ title, value, icon, trend, color }: StatCardProps) {
  const colors = {
    sky: {
      bg: 'bg-sky-50',
      icon: 'bg-gradient-to-br from-sky-400 to-blue-600',
      text: 'text-sky-600',
    },
    emerald: {
      bg: 'bg-emerald-50',
      icon: 'bg-gradient-to-br from-emerald-400 to-green-600',
      text: 'text-emerald-600',
    },
    amber: {
      bg: 'bg-amber-50',
      icon: 'bg-gradient-to-br from-amber-400 to-orange-600',
      text: 'text-amber-600',
    },
    red: {
      bg: 'bg-red-50',
      icon: 'bg-gradient-to-br from-red-400 to-rose-600',
      text: 'text-red-600',
    },
    indigo: {
      bg: 'bg-indigo-50',
      icon: 'bg-gradient-to-br from-indigo-400 to-violet-600',
      text: 'text-indigo-600',
    },
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-slate-100/50 p-6 card-hover animate-slide-up">
      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="text-3xl font-bold text-slate-800 count-up">{value.toLocaleString()}</p>
          {trend && (
            <div className={`flex items-center gap-1 text-sm ${trend.isPositive ? 'text-emerald-600' : 'text-red-600'}`}>
              {trend.isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{Math.abs(trend.value)}%</span>
              <span className="text-slate-400">vs last month</span>
            </div>
          )}
        </div>
        <div className={`w-14 h-14 rounded-2xl ${colors[color].icon} flex items-center justify-center shadow-lg pulse-glow`}>
          <div className="text-white">{icon}</div>
        </div>
      </div>
    </div>
  );
}
