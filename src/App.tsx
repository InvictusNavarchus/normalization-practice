/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { UserStats, Achievement } from './types';
import PracticeWizard from './components/PracticeWizard';
import Sandbox from './components/Sandbox';
import Guide from './components/Guide';
import MyProgress from './components/MyProgress';
import { 
  Compass, 
  Layers, 
  BookOpen, 
  Award, 
  Database, 
  Lightbulb,
  Zap,
  GraduationCap
} from 'lucide-react';

const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: '1', title: "1NF Apprentice", description: "Successfully isolated multi-valued attribute columns inside unnormalized data rows.", unlocked: true, icon: '🔑' },
  { id: '2', title: "Composite Key Architect", description: "Unlocked at 50 XP! Successfully formulated dual composite primary keys.", unlocked: false, icon: '⚡' },
  { id: '3', title: "2NF Compliance Scholar", description: "Unlocked at 120 XP! Identified and mapped 2NF violating partial dependencies.", unlocked: false, icon: '🎓' },
  { id: '4', title: "3NF Normalization Grandmaster", description: "Unlocked at 220 XP! Extracted transitive chains to achieve fully normalized designs.", unlocked: false, icon: '🏆' }
];

const INITIAL_STATS: UserStats = {
  xp: 0,
  exercisesCompleted: 0,
  streak: 1,
  lastActive: new Date().toISOString(),
  achievements: INITIAL_ACHIEVEMENTS
};

export default function App() {
  const [activeTab, setActiveTab] = useState<'practice' | 'sandbox' | 'textbook' | 'progress'>('practice');
  const [stats, setStats] = useState<UserStats>(INITIAL_STATS);

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('db_normalizer_stats_v1');
    if (saved) {
      try {
        setStats(JSON.parse(saved));
      } catch (e) {
        console.error("Could not parse saved stats", e);
      }
    }
  }, []);

  // Save to localStorage when stats update
  const handleUpdateStats = (
    update: Partial<UserStats> | ((prev: UserStats) => UserStats)
  ) => {
    setStats(prev => {
      let next: UserStats;
      if (typeof update === 'function') {
        next = update(prev);
      } else {
        next = { ...prev, ...update };
      }

      // Automatically evaluate state achievements based on XP
      const updatedAchievements = next.achievements.map(ach => {
        let isUnlocked = ach.unlocked;
        if (ach.id === '2' && next.xp >= 50) isUnlocked = true;
        if (ach.id === '3' && next.xp >= 120) isUnlocked = true;
        if (ach.id === '4' && next.xp >= 220) isUnlocked = true;
        return {
          ...ach,
          unlocked: isUnlocked,
          unlockedAt: isUnlocked && !ach.unlocked ? new Date().toISOString() : ach.unlockedAt
        };
      });

      const finalState = { ...next, achievements: updatedAchievements };
      localStorage.setItem('db_normalizer_stats_v1', JSON.stringify(finalState));
      return finalState;
    });
  };

  const level = Math.floor(stats.xp / 100) + 1;

  return (
    <div className="dark min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col justify-between selection:bg-indigo-500/30 selection:text-indigo-100">
      
      {/* Top Professional Navigation Bar */}
      <header className="bg-[#0f172a]/95 backdrop-blur-md border-b border-slate-800 sticky top-0 z-40 shadow-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          
          {/* Logo / Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <GraduationCap className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-md font-black tracking-tight text-white flex items-center gap-2">
                Database Normalization Studio
                <span className="text-[10px] font-bold text-indigo-400 bg-indigo-950/40 border border-indigo-900/30 px-1.5 py-0.5 rounded-full font-mono uppercase">
                  Beta v1.0
                </span>
              </h1>
              <p className="text-[10px] text-slate-400">Master database design from 1NF to 3NF mathematically.</p>
            </div>
          </div>

          {/* User Status Badges */}
          <div className="flex gap-2 items-center">
            <div className="bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-2xl flex items-center gap-2 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block"></span>
              <span className="font-bold text-slate-300 font-mono">Scholastic Level {level}</span>
            </div>
            <div className="bg-indigo-950/40 border border-indigo-900/40 px-3 py-1.5 rounded-2xl flex items-center gap-1.5 text-xs">
              <Zap className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
              <span className="font-extrabold text-indigo-300 font-mono">{stats.xp} XP</span>
            </div>
          </div>

        </div>
      </header>

      {/* Main Educational Application Body Frame */}
      <main className="flex-grow max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* Tab Buttons selection row */}
        <div className="flex bg-[#0f172a] p-1.5 rounded-2xl border border-slate-800 w-full sm:w-fit gap-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab('practice')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 select-none ${
              activeTab === 'practice'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/10 border border-indigo-500/20'
                : 'text-slate-400 hover:bg-slate-850 hover:text-slate-200'
            }`}
          >
            <Compass className="w-4 h-4" />
            Normalizer Trainer
          </button>
          
          <button
            onClick={() => setActiveTab('sandbox')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 select-none ${
              activeTab === 'sandbox'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/10 border border-indigo-500/20'
                : 'text-slate-400 hover:bg-slate-850 hover:text-slate-200'
            }`}
          >
            <Layers className="w-4 h-4" />
            Decomposition Sandbox
          </button>

          <button
            onClick={() => setActiveTab('textbook')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 select-none ${
              activeTab === 'textbook'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/10 border border-indigo-500/20'
                : 'text-slate-400 hover:bg-slate-850 hover:text-slate-200'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            Interactive Textbook
          </button>

          <button
            onClick={() => setActiveTab('progress')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shrink-0 select-none ${
              activeTab === 'progress'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/10 border border-indigo-500/20'
                : 'text-slate-400 hover:bg-slate-850 hover:text-slate-200'
            }`}
          >
            <Award className="w-4 h-4" />
            My Progression
          </button>
        </div>

        {/* Tab body dispatcher */}
        <div className="min-h-[500px]">
          {activeTab === 'practice' && (
            <PracticeWizard userStats={stats} onUpdateStats={handleUpdateStats} />
          )}
          {activeTab === 'sandbox' && (
            <Sandbox />
          )}
          {activeTab === 'textbook' && (
            <Guide />
          )}
          {activeTab === 'progress' && (
            <MyProgress stats={stats} />
          )}
        </div>

      </main>

      {/* Humble Standard Visual Footer */}
      <footer className="bg-[#090d16] border-t border-slate-900 py-6 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          <span>&copy; 2026 Database Normalization Studio. All rights reserved.</span>
          <div className="flex items-center gap-4">
            <span className="hover:text-slate-400 transition cursor-pointer">Education Guidelines</span>
            <span className="hover:text-slate-400 transition cursor-pointer">Security Code</span>
            <span className="hover:text-slate-400 transition cursor-pointer">Contact Desk</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
