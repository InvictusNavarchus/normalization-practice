/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FunctionalDependency } from '../types';
import { getAttributeClosure } from '../utils/normalizer';
import { Key, Compass, HelpCircle, Layers, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface FDGraphProps {
  attributes: string[];
  fds: FunctionalDependency[];
  candidateKeys: string[][];
  themeColor: string; // e.g. "indigo", "emerald", "rose"
}

export default function FDGraph({ attributes, fds, candidateKeys, themeColor }: FDGraphProps) {
  const [selectedClosureAttrs, setSelectedClosureAttrs] = useState<string[]>([]);
  const [hoveredFdId, setHoveredFdId] = useState<string | null>(null);
  const [showExplanation, setShowExplanation] = useState(true);

  // Colors mapping matching the scenario theme
  const borderCol = hoveredFdId ? 'border-primary' : 'border-slate-200 dark:border-slate-700';

  const toggleAttributeForClosure = (attr: string) => {
    setSelectedClosureAttrs(prev =>
      prev.includes(attr) ? prev.filter(a => a !== attr) : [...prev, attr]
    );
  };

  const computedClosure = getAttributeClosure(selectedClosureAttrs, fds);
  const isSuperkey = computedClosure.length === attributes.length && selectedClosureAttrs.length > 0;
  
  // Check if selected is a minimal candidate key
  const isCandidateKey = candidateKeys.some(ck => 
    ck.length === selectedClosureAttrs.length && ck.every(attr => selectedClosureAttrs.includes(attr))
  );

  // Get active hovered FD details
  const activeFd = fds.find(f => f.id === hoveredFdId);

  return (
    <div id="fd-graph-section" className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden">
      {/* Header */}
      <div className={`bg-gradient-to-r from-${themeColor}-500/10 to-transparent p-6 border-b border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4`}>
        <div>
          <h3 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <Compass className={`w-5 h-5 text-${themeColor}-600`} />
            Functional Dependency Inspector
          </h3>
          <p className="text-sm text-slate-500 mt-1">
            Analyze mathematical relationships and calculate closures ($X^+$) in real-time.
          </p>
        </div>
        <button
          onClick={() => setShowExplanation(!showExplanation)}
          className="text-xs font-semibold px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-500 dark:text-slate-400 flex items-center gap-1 transition-all"
        >
          <HelpCircle className="w-3.5 h-3.5" />
          {showExplanation ? 'Hide Guide' : 'Explain FDs'}
        </button>
      </div>

      {showExplanation && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-slate-50/50 dark:bg-slate-800/20 px-6 py-4 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">🔑 Functional Dependency (FD)</span>
              A relationship <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-rose-500">X → Y</code> means the value of attribute set <code className="text-slate-800 font-bold">X</code> uniquely determines the value of set <code className="text-slate-800 font-bold">Y</code>. If two rows agree on X, they must agree on Y.
            </div>
            <div>
              <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">🧪 Attribute Closure (X⁺)</span>
              The set of all attributes functionally determined by <code className="px-1 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-indigo-500">X</code> under the given FDs. If <code className="font-bold">X⁺</code> contains all schema attributes, then <code className="text-amber-500 font-semibold">X is a Superkey</code>!
            </div>
            <div>
              <span className="font-bold text-slate-700 dark:text-slate-300 block mb-1">🛡️ Candidate Key</span>
              A minimal superkey. No proper subset of a Candidate Key can determine all attributes. One of these is designated as the Primary Key.
            </div>
          </div>
        </motion.div>
      )}

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-0">
        
        {/* Left Side: Interactive FD Visual List & Cards */}
        <div className="lg:col-span-7 p-6 border-r border-slate-100 dark:border-slate-800">
          <div className="mb-4 flex items-center justify-between">
            <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400">Schema Attributes & Mappings</h4>
            <span className="text-xs text-slate-400 flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span> Determiner (LHS)
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 inline-block ml-2"></span> Determined (RHS)
            </span>
          </div>

          {/* Interactive Row-Grid of Attributes */}
          <div className="grid grid-cols-1 gap-2 mb-6">
            {attributes.map(attr => {
              // Determine status relative to hovered FD
              let bg = "bg-slate-50 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 border-slate-100 dark:border-slate-800";
              let badgeText = "";
              
              if (activeFd) {
                if (activeFd.lhs.includes(attr)) {
                  bg = "bg-emerald-50 dark:bg-emerald-900/30 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-300 scale-[1.02] shadow-md ring-1 ring-emerald-500/20";
                  badgeText = "LHS Determiner";
                } else if (activeFd.rhs.includes(attr)) {
                  bg = "bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-300 scale-[1.01] shadow-sm";
                  badgeText = "RHS Dependent";
                }
              }

              // Check if part of candidate keys
              const isCk = candidateKeys.some(key => key.includes(attr));

              return (
                <div 
                  key={attr} 
                  className={`px-4 py-3 border rounded-xl flex items-center justify-between transition-all duration-200 ${bg}`}
                >
                  <div className="flex items-center gap-2">
                    {isCk && <Key className="w-3.5 h-3.5 text-amber-500" title="Part of a candidate key" />}
                    <span className="font-mono text-sm font-semibold">{attr}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {badgeText && (
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 shadow-sm border border-slate-100 dark:border-slate-800">
                        {badgeText}
                      </span>
                    )}
                    {isCk && (
                      <span className="text-[9px] bg-amber-500/10 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/20 px-1.5 py-0.5 rounded uppercase font-bold tracking-tight">
                        Key Attr
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <h4 className="text-sm font-bold uppercase tracking-wider text-slate-400 mt-6 mb-3">Active Functional Dependencies</h4>
          <div className="space-y-2">
            {fds.map(fd => {
              const isHovered = hoveredFdId === fd.id;
              return (
                <div
                  key={fd.id}
                  onMouseEnter={() => setHoveredFdId(fd.id)}
                  onMouseLeave={() => setHoveredFdId(null)}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer ${
                    isHovered
                      ? `bg-${themeColor}-50/30 dark:bg-slate-800/80 border-${themeColor}-400 dark:border-${themeColor}-800 shadow-md translate-x-1`
                      : 'bg-slate-50/50 dark:bg-slate-800/30 border-slate-100 dark:border-slate-800 hover:bg-slate-50 hover:border-slate-200 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        {fd.lhs.map(l => (
                          <span key={l} className="font-mono text-xs font-semibold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 px-1.5 py-0.5 rounded border border-emerald-500/10">
                            {l}
                          </span>
                        ))}
                      </div>
                      
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                      
                      <div className="flex items-center gap-1">
                        {fd.rhs.map(r => (
                          <span key={r} className="font-mono text-xs font-semibold bg-blue-500/10 text-blue-700 dark:text-blue-400 px-1.5 py-0.5 rounded border border-blue-500/10">
                            {r}
                          </span>
                        ))}
                      </div>
                    </div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 hover:text-slate-500 transition-colors">
                      {isHovered ? 'Viewing connection' : 'Hover to view'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Closure Calculator Playground */}
        <div className="lg:col-span-5 p-6 bg-slate-50/50 dark:bg-slate-900/30 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <Layers className="w-4 h-4 text-slate-500" />
              <h4 className="text-sm font-bold uppercase tracking-wider text-slate-500">Closure Calculator Playground</h4>
            </div>
            <p className="text-xs text-slate-500 mb-4 leading-relaxed">
              Select attributes on the pads below to dynamically compute their closure set <code className="bg-slate-100 dark:bg-slate-800 px-1 py-0.5 rounded font-mono font-bold text-slate-700">X⁺</code>.
            </p>

            {/* Micro Pad Inputs */}
            <div className="flex flex-wrap gap-1.5 mb-6">
              {attributes.map(attr => {
                const isSelected = selectedClosureAttrs.includes(attr);
                return (
                  <button
                    key={`pad-${attr}`}
                    onClick={() => toggleAttributeForClosure(attr)}
                    className={`px-3 py-2 text-xs font-mono rounded-xl border font-semibold transition-all flex items-center gap-1 ${
                      isSelected
                        ? `bg-${themeColor}-600 border-${themeColor}-600 text-white shadow-md scale-105`
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-slate-300 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {isSelected ? '✓' : ''} {attr}
                  </button>
                );
              })}
            </div>

            {/* Results Screen */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-4 shadow-sm">
              <div className="flex justify-between items-center mb-3">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Result Closure X⁺</span>
                {selectedClosureAttrs.length > 0 ? (
                  <button
                    onClick={() => setSelectedClosureAttrs([])}
                    className="text-[10px] text-rose-500 hover:underline font-bold"
                  >
                    Clear All
                  </button>
                ) : null}
              </div>

              {selectedClosureAttrs.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs italic">
                  Tap elements above to start closure resolution...
                </div>
              ) : (
                <div className="space-y-4">
                  {/* The math set output */}
                  <div className="flex items-center flex-wrap gap-2 text-sm font-semibold">
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      &#123;{selectedClosureAttrs.join(', ')}&#125;⁺ =
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {computedClosure.map(attr => (
                        <span 
                          key={`closure-${attr}`} 
                          className="px-2 py-0.5 font-mono text-xs bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800 rounded-md font-bold"
                        >
                          {attr}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Badges details */}
                  <div className="flex gap-2">
                    {isSuperkey && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 dark:bg-emerald-900/30 text-emerald-800 dark:text-emerald-300 border border-emerald-200 uppercase tracking-tight">
                        ⚡ Superkey
                      </span>
                    )}
                    {isCandidateKey && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300 border border-amber-200 uppercase tracking-tight">
                        👑 Candidate Key
                      </span>
                    )}
                    {!isSuperkey && (
                      <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-500 border border-transparent">
                        ❌ Not a Superkey
                      </span>
                    )}
                  </div>

                  {/* Micro explanation steps */}
                  <div className="text-[11px] leading-relaxed text-slate-500 border-t border-slate-100 dark:border-slate-800 pt-3">
                    <span className="font-semibold text-slate-600 dark:text-slate-400 block mb-1">Deduction Steps:</span>
                    <ol className="list-decimal list-inside space-y-1 text-slate-500">
                      <li>Start with core seed set {"{"}{selectedClosureAttrs.join(', ')}{"}"}</li>
                      {fds.map(fd => {
                        const lhsIncluded = fd.lhs.every(attr => selectedClosureAttrs.includes(attr));
                        if (lhsIncluded) {
                          return (
                            <li key={`step-${fd.id}`} className="text-emerald-600 dark:text-emerald-400 font-medium">
                              Since {"{"}{fd.lhs.join(', ')}{"}"} ⊆ X⁺, we add {"{"}{fd.rhs.join(', ')}{"}"}.
                            </li>
                          );
                        }
                        return null;
                      })}
                      <li>Final solved closed set size: <span className="font-bold">{computedClosure.length} / {attributes.length}</span> variables</li>
                    </ol>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4 text-[11px] text-slate-400 leading-normal">
            <span className="font-bold text-slate-500 block mb-1">💡 Sandbox Pro-Tip:</span>
            To find all candidate keys manually, toggle combinations until they turn into a <span className="text-emerald-500 font-semibold">Superkey</span>. The smallest combinations of attributes that create a superkey are the exact Candidate Keys!
          </div>
        </div>

      </div>
    </div>
  );
}
