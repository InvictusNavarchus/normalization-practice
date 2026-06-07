/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { FunctionalDependency } from '../types';
import { 
  getAttributeClosure, 
  getCandidateKeys, 
  analyzeNormalForm, 
  autoDecompose 
} from '../utils/normalizer';
import { 
  Plus, 
  Trash2, 
  Key, 
  ShieldCheck, 
  ShieldAlert, 
  Activity, 
  Table as TableIcon,
  HelpCircle,
  PlayCircle,
  Lightbulb,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

export default function Sandbox() {
  // User schema
  const [attributes, setAttributes] = useState<string[]>(['OrderID', 'ProductID', 'Quantity', 'CustomerName', 'ProductName', 'UnitPrice']);
  const [fds, setFds] = useState<FunctionalDependency[]>([
    { id: 'fd-s1', lhs: ['OrderID', 'ProductID'], rhs: ['Quantity'] },
    { id: 'fd-s2', lhs: ['OrderID'], rhs: ['CustomerName'] },
    { id: 'fd-s3', lhs: ['ProductID'], rhs: ['ProductName', 'UnitPrice'] }
  ]);

  // UI Local Inputs State
  const [newAttr, setNewAttr] = useState('');
  const [fdLhsSelected, setFdLhsSelected] = useState<string[]>([]);
  const [fdRhsSelected, setFdRhsSelected] = useState<string[]>([]);
  const [showSandboxExamples, setShowSandboxExamples] = useState(true);

  // Math Evaluations
  const candidateKeys = getCandidateKeys(attributes, fds);
  const selectedPrimaryKey = candidateKeys.length > 0 ? candidateKeys[0] : [];
  const normalizationDetails = analyzeNormalForm(attributes, fds, false, selectedPrimaryKey);
  const decomposition = autoDecompose(attributes, fds);

  // Handlers
  const addAttribute = () => {
    const trimmed = newAttr.trim();
    if (!trimmed) return;
    if (attributes.includes(trimmed)) {
      alert("Attribute already exists!");
      return;
    }
    setAttributes(prev => [...prev, trimmed]);
    setNewAttr('');
  };

  const removeAttribute = (attr: string) => {
    setAttributes(prev => prev.filter(a => a !== attr));
    // Remove from FDs
    setFds(prev => prev.map(fd => ({
      ...fd,
      lhs: fd.lhs.filter(l => l !== attr),
      rhs: fd.rhs.filter(r => r !== attr)
    })).filter(fd => fd.lhs.length > 0 && fd.rhs.length > 0));
    setFdLhsSelected(prev => prev.filter(p => p !== attr));
    setFdRhsSelected(prev => prev.filter(p => p !== attr));
  };

  const addFd = () => {
    if (fdLhsSelected.length === 0 || fdRhsSelected.length === 0) {
      alert("Ensure LHS and RHS are both non-empty!");
      return;
    }
    const newFd: FunctionalDependency = {
      id: `fd-user-${Date.now()}`,
      lhs: [...fdLhsSelected],
      rhs: [...fdRhsSelected]
    };
    setFds(prev => [...prev, newFd]);
    // reset selection
    setFdLhsSelected([]);
    setFdRhsSelected([]);
  };

  const removeFd = (id: string) => {
    setFds(prev => prev.filter(fd => fd.id !== id));
  };

  const loadPresettedSchema = (type: 'orders' | 'courses' | 'deliveries') => {
    if (type === 'orders') {
      setAttributes(['OrderID', 'CustomerID', 'CustomerName', 'ProductID', 'Quantity']);
      setFds([
        { id: 'fdo1', lhs: ['OrderID', 'ProductID'], rhs: ['Quantity'] },
        { id: 'fdo2', lhs: ['OrderID'], rhs: ['CustomerID'] },
        { id: 'fdo3', lhs: ['CustomerID'], rhs: ['CustomerName'] }
      ]);
    } else if (type === 'courses') {
      setAttributes(['StudentID', 'CourseID', 'MajorCode', 'MajorTitle', 'Grade']);
      setFds([
        { id: 'fdc1', lhs: ['StudentID', 'CourseID'], rhs: ['Grade'] },
        { id: 'fdc2', lhs: ['StudentID'], rhs: ['MajorCode'] },
        { id: 'fdc3', lhs: ['MajorCode'], rhs: ['MajorTitle'] }
      ]);
    } else {
      setAttributes(['ShipmentID', 'CarrierID', 'CarrierPhone', 'DestinationCity', 'ShipmentCost']);
      setFds([
        { id: 'fds1', lhs: ['ShipmentID'], rhs: ['CarrierID', 'DestinationCity', 'ShipmentCost'] },
        { id: 'fds2', lhs: ['CarrierID'], rhs: ['CarrierPhone'] }
      ]);
    }
  };

  // Check highest current normal form level name
  const getNormalFormLabel = () => {
    if (normalizationDetails.is3NF) return { text: "3NF Compliant (Fully Normalized)", color: "text-emerald-600 bg-emerald-500/10 border-emerald-500/20" };
    if (normalizationDetails.is2NF) return { text: "2NF Compliant (Violates 3NF)", color: "text-amber-600 bg-amber-500/10 border-amber-500/20" };
    if (normalizationDetails.is1NF) return { text: "1NF Compliant (Violates 2NF)", color: "text-rose-500 bg-rose-500/10 border-rose-500/20" };
    return { text: "UNF Level (Violates 1NF / Unnormalized)", color: "text-red-500 bg-red-500/10 border-red-500/20" };
  };

  return (
    <div className="space-y-6">
      
      {/* Sandbox Header Explanation */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
            <Activity className="w-5 h-5 text-indigo-500" />
            Normalization Sandbox Laboratory
          </h2>
          <p className="text-xs text-slate-500 leading-normal max-w-2xl">
            Analyze arbitrary schemas! Input any list of attributes and functional dependencies, and watch the system determine normal forms, identify partial and transitive dependencies, and compute candidate keys dynamically.
          </p>
        </div>

        {/* Presets dropdowns */}
        <div className="flex items-center gap-2">
          <span className="text-[10px] uppercase font-bold text-slate-400">Presets:</span>
          <button 
            onClick={() => loadPresettedSchema('orders')}
            className="px-2.5 py-1 text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl hover:bg-slate-50 transition-all font-mono text-slate-600 dark:text-slate-200"
          >
            Orders Case
          </button>
          <button 
            onClick={() => loadPresettedSchema('courses')}
            className="px-2.5 py-1 text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl hover:bg-slate-50 transition-all font-mono text-slate-600 dark:text-slate-200"
          >
            Uni Case
          </button>
          <button 
            onClick={() => loadPresettedSchema('deliveries')}
            className="px-2.5 py-1 text-[11px] font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 rounded-xl hover:bg-slate-50 transition-all font-mono text-slate-600 dark:text-slate-200"
          >
            Logistics
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: ATTRS & FDS EDITOR */}
        <div className="lg:col-span-4 space-y-6">
          
          {/* Attributes setup card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">1. Attributes Catalog</h4>
            
            {/* Input list */}
            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="Attribute name (e.g. EmployeeID)"
                value={newAttr}
                onChange={(e) => setNewAttr(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                onKeyDown={(e) => e.key === 'Enter' && addAttribute()}
                className="flex-grow p-2.5 px-3 border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50/50 dark:bg-slate-950 text-xs font-mono text-slate-800 dark:text-slate-200 outline-none focus:border-indigo-500 transition-all"
              />
              <button
                onClick={addAttribute}
                className="p-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition"
                title="Add attribute"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Badges collections */}
            <div className="flex flex-wrap gap-1.5 pt-2">
              {attributes.map(attr => (
                <span 
                  key={attr} 
                  className="px-2.5 py-1 text-xs font-mono bg-indigo-500/5 text-slate-700 dark:text-slate-200 border border-slate-150 dark:border-slate-800 rounded-xl flex items-center gap-1 hover:border-rose-450 group transition duration-150"
                >
                  <span>{attr}</span>
                  <button 
                    onClick={() => removeAttribute(attr)}
                    className="text-slate-300 hover:text-rose-500 ml-1 opacity-60 hover:opacity-100 transition-all"
                    title="Remove"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          </div>

          {/* Functional Dependencies Setup card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">2. Mappings Editor (FDs)</h4>
            
            {/* Composer grids */}
            <div className="space-y-4 border border-slate-50 dark:border-slate-850 p-4 rounded-2xl bg-slate-50/20">
              <div className="grid grid-cols-2 gap-4">
                {/* LHS Selector Checklist */}
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block mb-1.5 uppercase font-mono">determiners (LHS)</span>
                  <div className="space-y-1 h-28 overflow-y-auto border border-slate-150 dark:border-slate-850 bg-white dark:bg-slate-900 rounded-xl p-2">
                    {attributes.map(attr => {
                      const isChecked = fdLhsSelected.includes(attr);
                      return (
                        <label key={`lhs-${attr}`} className="flex items-center gap-1.5 text-[11px] font-mono cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={isChecked}
                            onChange={() => {
                              setFdLhsSelected(prev => 
                                isChecked ? prev.filter(p => p !== attr) : [...prev, attr]
                              );
                            }}
                            className="w-3.5 h-3.5 accent-indigo-600 rounded"
                          />
                          <span className={isChecked ? 'font-bold text-indigo-600' : 'text-slate-600'}>{attr}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* RHS Selector Checklist */}
                <div>
                  <span className="text-[10px] font-bold text-slate-400 block mb-1.5 uppercase font-mono">determines (RHS)</span>
                  <div className="space-y-1 h-28 overflow-y-auto border border-slate-150 dark:border-slate-850 bg-white dark:bg-slate-900 rounded-xl p-2">
                    {attributes.map(attr => {
                      const isChecked = fdRhsSelected.includes(attr);
                      return (
                        <label key={`rhs-${attr}`} className="flex items-center gap-1.5 text-[11px] font-mono cursor-pointer select-none">
                          <input 
                            type="checkbox" 
                            checked={isChecked}
                            onChange={() => {
                              setFdRhsSelected(prev => 
                                isChecked ? prev.filter(p => p !== attr) : [...prev, attr]
                              );
                            }}
                            className="w-3.5 h-3.5 accent-indigo-600 rounded"
                          />
                          <span className={isChecked ? 'font-bold text-indigo-600' : 'text-slate-600'}>{attr}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <button
                onClick={addFd}
                className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Functional Dependency
              </button>
            </div>

            {/* List of active FDs */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold text-slate-450 block uppercase font-mono">Active Mapped Dependencies list ({fds.length})</span>
              {fds.length === 0 ? (
                <div className="py-4 text-center text-slate-400 text-xs italic">
                  No dependencies specified yet.
                </div>
              ) : (
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {fds.map(fd => (
                    <div 
                      key={fd.id} 
                      className="p-2 border border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-950 flex items-center justify-between text-[11px] font-mono"
                    >
                      <div className="flex items-center gap-1 flex-wrap">
                        <span className="font-bold text-slate-755">&#123;{fd.lhs.join(', ')}&#125;</span>
                        <span className="text-slate-400">→</span>
                        <span className="text-indigo-600 font-bold">&#123;{fd.rhs.join(', ')}&#125;</span>
                      </div>
                      <button 
                        onClick={() => removeFd(fd.id)}
                        className="text-slate-400 hover:text-rose-500 p-1 rounded-md"
                        title="Delete Dependency"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>

        </div>

        {/* RIGHT COLUMN: ANALYTICS & CODE BREAKDOWNS */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Math Evaluations Dashboard cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Normal form status dial */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between h-48">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Evaluation Result</span>
                <h3 className="font-extrabold text-slate-800 dark:text-slate-200 mt-1">Highest Normal Form</h3>
              </div>
              
              <div className={`p-4 rounded-2xl border ${getNormalFormLabel().color} font-mono text-center font-black text-sm`}>
                {getNormalFormLabel().text}
              </div>

              <div className="text-[10px] text-slate-400 leading-normal flex items-center gap-1">
                <Info className="w-3 h-3 flex-shrink-0 text-slate-400" />
                Assumes atomic cells (1NF base) inside sandbox.
              </div>
            </div>

            {/* Candidate keys detector */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm flex flex-col justify-between h-48">
              <div>
                <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Candidate Keys Resolver</span>
                <h3 className="font-extrabold text-slate-800 dark:text-slate-200 mt-1">Computed Candidate Keys</h3>
              </div>

              {candidateKeys.length === 0 ? (
                <div className="py-2 italic text-slate-400 text-xs text-center border border-dashed rounded-xl border-slate-200">
                  Calculating Candidate Keys... (Requires valid FDs)
                </div>
              ) : (
                <div className="flex flex-wrap gap-2 py-2">
                  {candidateKeys.map((key, kIdx) => (
                    <span 
                      key={kIdx} 
                      className="px-3 py-1 bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-350 dark:border-amber-800 rounded-xl text-xs font-mono font-bold flex items-center gap-1 shadow-sm"
                    >
                      <Key className="w-3.5 h-3.5" />
                      &#123;{key.join(', ')}&#125;
                    </span>
                  ))}
                </div>
              )}

              <p className="text-[10px] text-slate-400 leading-normal leading-normal">
                Minimal attributes whose closure captures all other variables.
              </p>
            </div>

          </div>

          {/* Sandbox Violations panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
            <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">Normal Form Violations Audit</h4>
            
            <div className="space-y-2">
              {/* 2NF */}
              {!normalizationDetails.is2NF ? (
                <div className="p-4 border border-rose-100 dark:border-slate-800 bg-rose-50/30 dark:bg-slate-900 rounded-2xl flex gap-3">
                  <ShieldAlert className="w-5 h-5 text-rose-500 flex-shrink-0" />
                  <div className="space-y-1 text-xs">
                    <span className="font-extrabold text-rose-700 dark:text-rose-455 block">Partial Dependencies Violating 2NF ({normalizationDetails.violations2NF.length})</span>
                    <ul className="list-disc list-inside space-y-1 text-slate-500 py-1 font-mono text-[11px]">
                      {normalizationDetails.explanation2NF.map((exp, idx) => (
                        <li key={idx} className="leading-normal">{exp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="p-4 border border-emerald-100 dark:border-slate-800 bg-emerald-50/10 rounded-2xl flex gap-3 text-xs items-center text-emerald-800 dark:text-emerald-400 font-semibold">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  No 2NF Partial Dependencies detected. Excellent!
                </div>
              )}

              {/* 3NF */}
              {normalizationDetails.is2NF && !normalizationDetails.is3NF ? (
                <div className="p-4 border border-rose-100 dark:border-slate-800 bg-rose-50/30 dark:bg-slate-900 rounded-2xl flex gap-3">
                  <ShieldAlert className="w-5 h-5 text-rose-500 flex-shrink-0" />
                  <div className="space-y-1 text-xs">
                    <span className="font-extrabold text-rose-700 dark:text-rose-455 block">Transitive Dependencies Violating 3NF ({normalizationDetails.violations3NF.length})</span>
                    <ul className="list-disc list-inside space-y-1 text-slate-500 py-1 font-mono text-[11px]">
                      {normalizationDetails.explanation3NF.map((exp, idx) => (
                        <li key={idx} className="leading-normal">{exp}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : normalizationDetails.is2NF ? (
                <div className="p-4 border border-emerald-100 dark:border-slate-800 bg-emerald-50/10 rounded-2xl flex gap-3 text-xs items-center text-emerald-800 dark:text-emerald-400 font-semibold">
                  <ShieldCheck className="w-5 h-5 text-emerald-500" />
                  No 3NF Transitive Dependencies detected. Full 3NF compliance!
                </div>
              ) : null}
            </div>
          </div>

          {/* Sandbox Decomposition layout */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-black uppercase tracking-widest text-indigo-400 font-mono">Algorithmic Solver</h4>
                <h3 className="text-lg font-extrabold text-white">Suggested 3NF Schema Decomposition</h3>
              </div>
              <span className="text-[12px] uppercase text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full font-bold">
                Auto-Calculated
              </span>
            </div>
            
            <p className="text-xs text-slate-400 leading-normal max-w-2xl leading-normal">
              Based on your custom dependencies, the database normalizer decomposes your columns into perfectly aligned, independent relation schemes:
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {decomposition.threeNF.map((table, idx) => (
                <div 
                  key={table.id} 
                  className="bg-slate-950 border border-slate-800 rounded-2xl p-4 flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-1">
                    <span className="font-mono text-xs font-semibold text-indigo-400 block uppercase">
                      📁 Table {idx + 1}: {table.name}
                    </span>
                    <span className="text-[10px] font-bold text-amber-500 block font-mono">
                      PK: &#123;{table.primaryKey.join(', ')}&#125;
                    </span>
                  </div>

                  {/* Attr badges */}
                  <div className="flex flex-wrap gap-1">
                    {table.attributes.map(col => {
                      const isPkCol = table.primaryKey.includes(col);
                      return (
                        <span 
                          key={col} 
                          className={`px-2 py-1 text-[11px] font-mono rounded-lg border ${
                            isPkCol 
                              ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 font-bold'
                              : 'bg-slate-900 border-slate-800 text-slate-350'
                          }`}
                        >
                          {col}
                        </span>
                      );
                    })}
                  </div>

                  <div className="text-[10px] text-slate-500 leading-normal leading-normal border-t border-slate-900 pt-2 flex gap-1 items-start">
                    <Lightbulb className="w-3.5 h-3.5 flex-shrink-0 text-amber-500" />
                    <span>{table.reason}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
