/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { UserStats, Achievement } from '../types';
import { 
  Award, 
  Zap, 
  Activity, 
  Calendar, 
  Flame, 
  Trophy, 
  PlusCircle, 
  Bookmark, 
  CheckCircle2, 
  Heart,
  ChevronRight
} from 'lucide-react';
import { motion } from 'motion/react';

interface MyProgressProps {
  stats: UserStats;
}

export default function MyProgress({ stats }: MyProgressProps) {
  // Simple Level Formula: Level = Math.floor(XP / 100) + 1
  const level = Math.floor(stats.xp / 100) + 1;
  const xpInCurrentLevel = stats.xp % 100;
  const xpNeededForNextLevel = 100 - xpInCurrentLevel;

  return (
    <div className="space-y-6">
      
      {/* Level Banner Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl text-white relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="absolute right-0 bottom-0 opacity-10 bg-gradient-to-l from-amber-500/30 to-transparent w-1/3 h-full pointer-events-none" />
        
        <div className="flex items-center gap-4 relative z-10">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center font-black text-2xl flex-shrink-0 animate-pulse">
            {level}
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider font-mono">Academic Rank</span>
            <h2 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2">
              Normalization Level {level} Scholar
            </h2>
            <p className="text-xs text-slate-400">
              Increase your rank by running structural decompositions and identifying 1NF-3NF anomalies!
            </p>
          </div>
        </div>

        {/* Level Progress Indicator */}
        <div className="w-full md:w-1/3 space-y-1.5 relative z-10 bg-slate-950 p-4 border border-slate-800 rounded-2xl">
          <div className="flex justify-between items-center text-xs">
            <span className="font-bold text-slate-400 font-mono">XP PROGRESS</span>
            <span className="font-extrabold text-amber-400">{stats.xp} Total XP</span>
          </div>
          <div className="w-full bg-slate-850 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-amber-500 h-full rounded-full transition-all duration-300"
              style={{ width: `${xpInCurrentLevel}%` }}
            />
          </div>
          <div className="text-[10px] text-slate-500 text-right font-mono">
            {xpNeededForNextLevel} XP needed for Level {level + 1}
          </div>
        </div>
      </div>

      {/* Analytics stats metrics row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        
        <div className="p-5 border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl text-left shadow-sm flex flex-col justify-between h-28">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Total XP</span>
          <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 font-mono flex items-center gap-1.5">
            <Zap className="w-5 h-5 text-indigo-500 animate-pulse" />
            {stats.xp}
          </h3>
          <span className="text-[10px] text-slate-400">Decomposing schemas yields score</span>
        </div>

        <div className="p-5 border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl text-left shadow-sm flex flex-col justify-between h-28">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Exercises Done</span>
          <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 font-mono flex items-center gap-1.5">
            <Trophy className="w-5 h-5 text-amber-500" />
            {stats.exercisesCompleted}
          </h3>
          <span className="text-[10px] text-slate-400">Completed 3NF scenarios</span>
        </div>

        <div className="p-5 border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl text-left shadow-sm flex flex-col justify-between h-28">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Daily Streak</span>
          <h3 className="text-2xl font-black text-slate-800 dark:text-slate-100 font-mono flex items-center gap-1.5">
            <Flame className="w-5 h-5 text-rose-500" />
            {stats.streak} Days
          </h3>
          <span className="text-[10px] text-slate-400">Active normalization daily streaks</span>
        </div>

        <div className="p-5 border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-3xl text-left shadow-sm flex flex-col justify-between h-28">
          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Active Status</span>
          <h3 className="text-sm font-black text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full font-mono uppercase w-fit">
            Academic Scholar
          </h3>
          <span className="text-[10px] text-slate-400">Authenticated via LocalStorage</span>
        </div>

      </div>

      {/* Unlock achievements grid card catalog */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
        <div>
          <h3 className="font-black text-slate-800 dark:text-slate-100 text-lg flex items-center gap-1.5">
            <Award className="w-5 h-5 text-indigo-500" />
            Unlockable Scholastic Achievements
          </h3>
          <p className="text-xs text-slate-500">
            Unlocks automatically as you gather experience points and finalize normal form decompositions:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {stats.achievements.map(ach => {
            const isUnlocked = stats.xp >= getRequiredXpForAchievement(ach.id);
            return (
              <div 
                key={ach.id} 
                className={`p-4 border rounded-2xl flex items-center gap-4 transition-all ${
                  isUnlocked 
                    ? 'border-emerald-200 bg-emerald-500/5 dark:bg-emerald-900/10 text-slate-800 dark:text-slate-100'
                    : 'border-slate-100 dark:border-slate-800 bg-slate-50 opacity-55'
                }`}
              >
                <div className={`p-3 bg-white border rounded-xl flex items-center justify-center text-lg ${
                  isUnlocked ? 'border-emerald-350 text-emerald-600' : 'border-slate-200 text-slate-400'
                }`}>
                  {ach.icon === '🔑' ? '🔑' : ach.icon === '⚡' ? '⚡' : ach.icon === '🎓' ? '🎓' : '🏆'}
                </div>
                
                <div className="space-y-1">
                  <h4 className="text-xs font-black flex items-center gap-1.5">
                    {ach.title}
                    {isUnlocked && (
                      <span className="text-[9px] bg-emerald-500/15 text-emerald-600 font-bold uppercase py-0.5 px-1.5 rounded">
                        UNLOCKED
                      </span>
                    )}
                  </h4>
                  <p className="text-[11px] leading-normal text-slate-500">{ach.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

    </div>
  );
}

// Map achievement index to target XP amounts required
function getRequiredXpForAchievement(id: string): number {
  switch(id) {
    case '1': return 0;   // Apprentice: starts fully unlocked
    case '2': return 50;  // Composite Key constructor
    case '3': return 120; // 2NF compliance mapper
    case '4': return 220; // 3NF absolute normalization master
    default: return 0;
  }
}
