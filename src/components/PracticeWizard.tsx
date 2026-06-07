/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { scenarios } from '../data/scenarios';
import { TableRow, FunctionalDependency, UserStats } from '../types';
import { 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Sparkles, 
  Award, 
  RefreshCw, 
  ArrowRight, 
  Zap, 
  Table as TableIcon, 
  Database,
  Grid,
  Info,
  Trash2,
  FolderPlus,
  Edit3
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import FDGraph from './FDGraph';

interface PracticeWizardProps {
  userStats: UserStats;
  onUpdateStats: (update: Partial<UserStats> | ((prev: UserStats) => UserStats)) => void;
}

type StepType = 'SETUP' | '1NF_ATOM' | '1NF_PK' | '1NF_FLATTEN' | '2NF_PARTIAL' | '3NF_TRANSITIVE' | 'CONGRATS';

export default function PracticeWizard({ userStats, onUpdateStats }: PracticeWizardProps) {
  // Setup state
  const [activeScenarioIdx, setActiveScenarioIdx] = useState(0);
  const [exerciseSeed, setExerciseSeed] = useState(1);
  const [currentStep, setCurrentStep] = useState<StepType>('SETUP');
  
  // Generated data reference
  const activeScenario = scenarios[activeScenarioIdx];
  const [generated, setGenerated] = useState<ReturnType<typeof activeScenario.generateData> | null>(null);

  // User Exercise Selections
  const [selectedAtomColumns, setSelectedAtomColumns] = useState<string[]>([]);
  const [selectedPkColumns, setSelectedPkColumns] = useState<string[]>([]);
  const [mappedPartialDeps, setMappedPartialDeps] = useState<{ [attribute: string]: string }>({});
  const [transitiveChain, setTransitiveChain] = useState<{ a: string; b: string; c: string }>({ a: '', b: '', c: '' });
  
  // Validation Feedbacks
  const [feedback, setFeedback] = useState<{ success: boolean; msg: string } | null>(null);
  const [showHelperModal, setShowHelperModal] = useState(false);
  const [showAnomalyLab, setShowAnomalyLab] = useState(false);
  const [anomalyLog, setAnomalyLog] = useState<string[]>([]);

  // Regenerate dataset on seed or scenario switch
  useEffect(() => {
    if (activeScenario) {
      setGenerated(activeScenario.generateData(exerciseSeed));
      // Reset selections
      setSelectedAtomColumns([]);
      setSelectedPkColumns([]);
      setMappedPartialDeps({});
      setTransitiveChain({ a: '', b: '', c: '' });
      setFeedback(null);
    }
  }, [activeScenarioIdx, exerciseSeed]);

  if (!generated) return null;

  const handleRandomizeSeed = () => {
    const nextSeed = Math.floor(Math.random() * 9999) + 1;
    setExerciseSeed(nextSeed);
  };

  const handleStartExercise = () => {
    setCurrentStep('1NF_ATOM');
    setFeedback(null);
  };

  // --- Step 1A: Validate Atom columns ---
  const toggleAtomColumn = (col: string) => {
    setFeedback(null);
    setSelectedAtomColumns(prev => 
      prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col]
    );
  };

  const getMultiValuedColsFromScenario = (): string[] => {
    if (activeScenario.id === 'online_store') {
      return ['ProductIDs', 'ProductNames', 'UnitPrices', 'Quantities'];
    } else if (activeScenario.id === 'uni_enrollment') {
      return ['CourseIDList', 'CourseTitles', 'GradeList', 'Instructors'];
    } else {
      return ['AdmissionDates', 'DiagnosisCodes', 'DiagnosisDescs', 'PhysicianIDs', 'Physicians', 'DepartmentHeads'];
    }
  };

  const checkAtomColumns = () => {
    const correctCols = getMultiValuedColsFromScenario();
    const isCorrect = 
      selectedAtomColumns.length === correctCols.length && 
      selectedAtomColumns.every(col => correctCols.includes(col));

    if (isCorrect) {
      setFeedback({
        success: true,
        msg: "Perfect! You correctly identified all columns holding composite, non-atomic comma-separated values. These violate the fundamental atomicity rule of 1NF."
      });
      onUpdateStats(prev => ({ ...prev, xp: prev.xp + 25 }));
    } else {
      setFeedback({
        success: false,
        msg: `Not quite. Double-check columns containing commas or lists of values. You selected: ${selectedAtomColumns.join(', ') || 'none'}.`
      });
    }
  };

  // --- Step 1B: Validate composite key ---
  const togglePkColumn = (col: string) => {
    setFeedback(null);
    setSelectedPkColumns(prev => 
      prev.includes(col) ? prev.filter(c => c !== col) : [...prev, col]
    );
  };

  const checkPkColumns = () => {
    const correctKeys = generated.candidateKeys[0];
    const isCorrect = 
      selectedPkColumns.length === correctKeys.length &&
      selectedPkColumns.every(col => correctKeys.includes(col));

    if (isCorrect) {
      setFeedback({
        success: true,
        msg: `Superb! Once we flatten the schema, the composite primary key must be {${correctKeys.join(', ')}} to uniquely identify each row.`
      });
      onUpdateStats(prev => ({ ...prev, xp: prev.xp + 30 }));
    } else {
      setFeedback({
        success: false,
        msg: "Review the attributes. Remember, a single key isn't enough because multiple items or records exist under the same main ID. What combined identifiers yield absolute uniqueness?"
      });
    }
  };

  // --- Step 2: Validate partial dependencies mappings ---
  const handleSelectPartialDep = (attr: string, selection: string) => {
    setFeedback(null);
    setMappedPartialDeps(prev => ({
      ...prev,
      [attr]: selection
    }));
  };

  const checkPartialDependencies = () => {
    // Determine expected dependencies
    let isAllCorrect = true;
    const errors: string[] = [];

    const keys = generated.candidateKeys[0]; // e.g., ["OrderID", "ProductID"]
    
    // Scan all non-prime attributes
    const nonPrimes = generated.attributes.filter(attr => !keys.includes(attr));

    nonPrimes.forEach(attr => {
      const selection = mappedPartialDeps[attr];
      if (!selection) {
        isAllCorrect = false;
        errors.push(`Please classify '${attr}'`);
        return;
      }

      // Check which FD determines 'attr'
      const activeFdForAttr = generated.fds.find(fd => fd.rhs.includes(attr));
      if (!activeFdForAttr) return;

      const fdLhs = activeFdForAttr.lhs;

      if (fdLhs.length === keys.length && fdLhs.every(k => keys.includes(k))) {
        // Full Dependency
        if (selection !== 'FULL_KEY') {
          isAllCorrect = false;
          errors.push(`'${attr}' depends on the full composite key, not just a part of it.`);
        }
      } else {
        // Partial Dependency
        const isPartOne = fdLhs.includes(keys[0]);
        const isPartTwo = fdLhs.length > 1 ? fdLhs.includes(keys[1]) : false;
        
        const expected = fdLhs.length === 1 && fdLhs[0] === keys[0] 
          ? 'PARTIAL_KEY_1' 
          : fdLhs[0] === keys[1] ? 'PARTIAL_KEY_2' : 'TRANSITIVE';

        if (expected === 'TRANSITIVE') {
          // It eventually depends transitively, but in terms of 1NF->2NF we look at the immediate prime determiners.
          // In online store, CustomerName is fd-determined by CustomerEmail which is fd-determined by OrderID.
          // So CustomerName depends transitively on OrderID.
          if (selection !== 'PARTIAL_KEY_1' && selection !== 'TRANSITIVE') {
            isAllCorrect = false;
            errors.push(`'${attr}' is transitively determined via key part {${keys[0]}}.`);
          }
        } else if (selection !== expected) {
          isAllCorrect = false;
          let keyText = expected === 'PARTIAL_KEY_1' ? keys[0] : keys[1];
          errors.push(`'${attr}' depends on partial key '${keyText}'.`);
        }
      }
    });

    if (isAllCorrect) {
      setFeedback({
        success: true,
        msg: "Outstanding! You mapped the dependencies perfectly. You isolated the fields that caused 2NF-violating partial dependencies."
      });
      onUpdateStats(prev => ({ ...prev, xp: prev.xp + 45 }));
    } else {
      setFeedback({
        success: false,
        msg: `Check your mappings: ${errors[0] || "Some non-key fields are incorrectly mapped."}`
      });
    }
  };

  // --- Step 3: Validate Transitive Chain ---
  const checkTransitiveChain = () => {
    // In Online Store: OrderID -> CustomerEmail -> CustomerName / CustomerPhone
    // In University: StudentID -> MajorCode -> MajorName OR CourseID -> InstructorName -> InstructorRoom
    // In Hospital: PhysicianID -> Specialty -> DepartmentHead
    const correctChain = getExpectedTransitiveChain();
    
    const { a, b, c } = transitiveChain;

    if (!a || !b || !c) {
      setFeedback({ success: false, msg: "Please fill in all slots of the dependency chain A → B → C." });
      return;
    }

    const matchesChain = correctChain.some(chain => 
      chain.a === a && chain.b === b && chain.c.includes(c)
    );

    if (matchesChain) {
      setFeedback({
        success: true,
        msg: `Sensational! You traced the transitive chain: {${a}} functionally determines {${b}}, which then functionally determines {${c}}. Extracting B and C into their own lookup table brings us into full 3NF!`
      });
      onUpdateStats(prev => ({ ...prev, xp: prev.xp + 50, exercisesCompleted: prev.exercisesCompleted + 1 }));
    } else {
      setFeedback({
        success: false,
        msg: "Invalid transitive chain. Check your schema functional dependencies. We are looking for Key (A) → Non-key attribute (B) → Another non-key (C)."
      });
    }
  };

  const getExpectedTransitiveChain = (): { a: string; b: string; c: string[] }[] => {
    if (activeScenario.id === 'online_store') {
      return [
        { a: 'OrderID', b: 'CustomerEmail', c: ['CustomerName', 'CustomerPhone'] }
      ];
    } else if (activeScenario.id === 'uni_enrollment') {
      return [
        { a: 'StudentID', b: 'MajorCode', c: ['MajorName'] },
        { a: 'CourseID', b: 'InstructorName', c: ['InstructorRoom'] }
      ];
    } else {
      return [
        { a: 'PhysicianID', b: 'Specialty', c: ['DepartmentHead'] }
      ];
    }
  };

  // --- Anomaly Lab Operations Simulator ---
  const runAnomalyTest = (type: 'insert' | 'update' | 'delete') => {
    let log: string[] = [];
    if (activeScenario.id === 'online_store') {
      if (type === 'insert') {
        log.push("📥 ATTEMPT: Add new product catalog row: Category: Electronics, Title: 'RGB Lamp', Price: $29.");
        log.push("❌ ERROR: Cannot insert! In a unified UNF/1NF table, we must also specify a valid 'OrderID'.");
        log.push("⚠️ SYSTEM BLOCK: Primary Key constraint violation! OrderID cannot be NULL. This is an INSERTION anomaly.");
      } else if (type === 'update') {
        log.push("🔄 ATTEMPT: Update price of Product 'Wireless Mouse' from $45 to $49.");
        log.push("🔍 ACTION: Scanning un-normalized table... Found 3 instances where 'Wireless Mouse' was ordered.");
        log.push("📝 DB ACTIONS: Updated 2 records, but missed 1 row due to an indexing gap!");
        log.push("🔴 RESULT: Data Inconsistency! Some rows report $45, others $49. This is an UPDATE anomaly.");
      } else {
        log.push("🗑️ ATTEMPT: Delete Order 'ORD-5000' (Customer: Alice, Product: Keyboard).");
        log.push("💣 CRITICAL IMPACT: Deleting this order record also wipes out the entire customer info of Alice!");
        log.push("📂 DATA LOSS: Since Alice's email, name, and phone were stored inside the order, we have completely forgotten the customer! This is a DELETION anomaly.");
      }
    } else if (activeScenario.id === 'uni_enrollment') {
      if (type === 'insert') {
        log.push("📥 ATTEMPT: Create a new Major: 'Environmental Science'.");
        log.push("❌ ERROR: Cannot insert! To add a major code to the student table, we must have an active StudentID enrolled in courses.");
        log.push("⚠️ SYSTEM BLOCK: Student ID cannot be NULL. This is an INSERTION anomaly.");
      } else if (type === 'update') {
        log.push("🔄 ATTEMPT: Rename 'Intro to Programming' Course title to 'Intro to Computer Science'.");
        log.push("📝 DB ACTIONS: Attempting to update title across all enrollment strings... Out of memory or sync!");
        log.push("🔴 RESULT: Interrupted! High risk of students showing diverging course titles for the same code. This is an UPDATE anomaly.");
      } else {
        log.push("🗑️ ATTEMPT: Delete enrollment for Student 'STU-9401' who dropped out.");
        log.push("💣 CRITICAL IMPACT: Dropping the enrollment wipped out the instructor record of who teaches Calculus!");
        log.push("📂 DATA LOSS: Instructor phone and specialty records completely erased from the system. This is a DELETION anomaly.");
      }
    } else {
      if (type === 'insert') {
        log.push("📥 ATTEMPT: Add a new clinical diagnosis code 'D99' for 'Food Allergy'.");
        log.push("❌ ERROR: Cannot insert! To register a code in this Patient table, we must assign a PatientID and AdmissionDate.");
        log.push("⚠️ SYSTEM BLOCK: PatientID cannot be NULL. This is an INSERTION anomaly.");
      } else if (type === 'update') {
        log.push("🔄 ATTEMPT: Change 'Dr. Elizabeth Blackwell' specialty ward name from Pediatrics to Pediatric Cardiology.");
        log.push("🔴 RESULT: Update incomplete. Wards updated in 1 row but skipped in past admission lines. Inconsistent clinician logs. This is an UPDATE anomaly.");
      } else {
        log.push("🗑️ ATTEMPT: Delete Patient admission row for PAT-101.");
        log.push("💣 CRITICAL IMPACT: Also completely deleted Dr. William Osler's specialty department registry details!");
        log.push("📂 DATA LOSS: Clinical staff directories accidentally wiped out due to bad table alignment. This is a DELETION anomaly.");
      }
    }
    setAnomalyLog(log);
  };

  // --- Rendering Helpers ---
  const currentProgressPercent = () => {
    switch(currentStep) {
      case 'SETUP': return 10;
      case '1NF_ATOM': return 25;
      case '1NF_PK': return 40;
      case '1NF_FLATTEN': return 55;
      case '2NF_PARTIAL': return 75;
      case '3NF_TRANSITIVE': return 90;
      case 'CONGRATS': return 100;
      default: return 0;
    }
  };

  return (
    <div className="space-y-6">
      {/* Exercise Progress / Seed Panel */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 relative overflow-hidden">
        <div className="absolute right-0 bottom-0 top-0 w-2/5 bg-gradient-to-l from-indigo-500/10 to-transparent pointer-events-none" />
        <div className="relative z-10 space-y-2">
          <div className="flex items-center gap-2">
            <span className={`px-2.5 py-1 text-[10px] font-bold text-white bg-${activeScenario.themeColor}-600 rounded-full uppercase tracking-wider shadow`}>
              Scenario: {activeScenario.name}
            </span>
            <div className="bg-slate-800 border border-slate-700 rounded-lg px-2 py-0.5 font-mono text-xs text-slate-400">
              Seed: #{exerciseSeed}
            </div>
          </div>
          <h2 className="text-xl md:text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Database className="w-5 h-5 text-indigo-400" />
            Normalization Sandbox Trainer
          </h2>
          <p className="text-xs text-slate-400 max-w-xl">
            This module generates thousands of unique educational templates, giving you randomized tuples, keys, and dependencies to master normal forms without repetitiveness.
          </p>
        </div>

        {/* Action button cluster */}
        <div className="relative z-10 flex flex-wrap gap-2 items-center">
          <button
            onClick={handleRandomizeSeed}
            disabled={currentStep !== 'SETUP' && currentStep !== 'CONGRATS'}
            className="px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl border border-slate-700/80 hover:border-slate-600 transition-all flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Randomize Exercise
          </button>
          {currentStep !== 'SETUP' && (
            <button
              onClick={() => {
                setCurrentStep('SETUP');
                setFeedback(null);
              }}
              className="px-4 py-2 text-xs font-bold text-rose-500 hover:bg-rose-500/10 border border-rose-500/20 rounded-xl transition-all"
            >
              Reset Session
            </button>
          )}
        </div>
      </div>

      {/* Main Process Wizard bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Normal Form Voyage</span>
          <span className="text-xs font-black text-rose-600 bg-rose-500/10 px-2 py-0.5 rounded-full font-mono uppercase">
            Progress: {currentProgressPercent()}%
          </span>
        </div>
        <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
          <motion.div 
            className={`h-full bg-gradient-to-r from-teal-400 to-${activeScenario.themeColor}-500`}
            initial={{ width: 0 }}
            animate={{ width: `${currentProgressPercent()}%` }}
            transition={{ duration: 0.4, ease: 'easeOut' }}
          />
        </div>

        {/* Wizard Step Labels */}
        <div className="grid grid-cols-4 md:grid-cols-6 text-[10px] md:text-xs font-bold text-slate-400 pt-3 text-center gap-1">
          <div className={currentStep === 'SETUP' ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : ''}>1. Choose</div>
          <div className={currentStep === '1NF_ATOM' ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : ''}>2. 1NF Atom</div>
          <div className={currentStep === '1NF_PK' ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : ''}>3. 1NF Keys</div>
          <div className={currentStep === '1NF_FLATTEN' ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : ''}>4. Flat Data</div>
          <div className={currentStep === '2NF_PARTIAL' ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : ''}>5. 2NF Maps</div>
          <div className={currentStep === '3NF_TRANSITIVE' ? 'text-indigo-600 dark:text-indigo-400 font-extrabold' : ''}>6. 3NF Chains</div>
        </div>
      </div>

      {/* STEP CONTENTS */}
      <AnimatePresence mode="wait">
        
        {/* SETUP SCREEN */}
        {currentStep === 'SETUP' && (
          <motion.div
            key="step-setup"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {scenarios.map((sc, scIdx) => (
              <div
                key={sc.id}
                onClick={() => setActiveScenarioIdx(scIdx)}
                className={`p-6 border rounded-3xl cursor-pointer transition-all flex flex-col justify-between h-72 ${
                  activeScenarioIdx === scIdx
                    ? `border-${sc.themeColor}-500 bg-${sc.themeColor}-50/10 dark:bg-${sc.themeColor}-900/10 shadow-lg ring-1 ring-${sc.themeColor}-500/20 translate-y-[-4px]`
                    : 'border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-200 dark:hover:border-slate-800 hover:translate-y-[-2px] hover:shadow-md'
                }`}
              >
                <div className="space-y-3">
                  <div className={`p-3 bg-${sc.themeColor}-500/10 rounded-2xl w-fit`}>
                    <Database className={`w-5 h-5 text-${sc.themeColor}-600`} />
                  </div>
                  <h3 className="text-lg font-black text-slate-800 dark:text-slate-100 leading-tight">
                    {sc.name}
                  </h3>
                  <p className="text-xs text-slate-500 leading-relaxed dark:text-slate-400">
                    {sc.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                    Seed: #{exerciseSeed}
                  </span>
                  <button
                    onClick={() => {
                      setActiveScenarioIdx(scIdx);
                      handleStartExercise();
                    }}
                    className={`px-3 py-1.5 text-xs font-bold text-white bg-${sc.themeColor}-600 rounded-xl hover:opacity-90 flex items-center gap-1 transition-all`}
                  >
                    Load & Train
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </motion.div>
        )}

        {/* STEP 1A: UNF ATOM SELECTION */}
        {currentStep === '1NF_ATOM' && (
          <motion.div
            key="step-1nf-atom"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Guide Card */}
            <div className={`bg-${activeScenario.themeColor}-50/20 border border-${activeScenario.themeColor}-100 dark:border-slate-800 rounded-3xl p-6 flex gap-4 items-start`}>
              <div className={`p-3 bg-${activeScenario.themeColor}-500/10 rounded-2xl hidden sm:block`}>
                <Grid className={`w-5 h-5 text-${activeScenario.themeColor}-600`} />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-extrabold text-slate-800 dark:text-slate-200 text-lg">
                  Phase 1: Accomplishing First Normal Form (1NF)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  First Normal Form dictates that **all database cells must contain strictly atomic (indivisible) values**. Currently, our database is in Unnormalized Form (UNF). 
                  <br />
                  <strong className="text-slate-700 dark:text-slate-300">Your Task:</strong> Review the sample generated database rows below, find those columns holding **lists of items (comma-separated variables)**, and click their name cards to mark them as atomicity violators.
                </p>
              </div>
            </div>

            {/* Unnormalized Data Table Panel */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-md overflow-hidden">
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-rose-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-bold text-rose-500 flex items-center gap-1 uppercase">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse inline-block"></span>
                  Active Unnormalized (UNF) Data Table
                </span>
                <span className="text-xs text-slate-400 font-mono">Procedural seed #{exerciseSeed}</span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100 dark:bg-slate-800/80 dark:border-slate-800">
                      {Object.keys(generated.unfRows[0] || {}).map(col => {
                        const isSelected = selectedAtomColumns.includes(col);
                        return (
                          <th 
                            key={col} 
                            onClick={() => toggleAtomColumn(col)}
                            className={`p-4 font-mono text-xs font-black cursor-pointer select-none transition-all ${
                              isSelected 
                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-b-2 border-rose-500' 
                                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            <div className="flex items-center gap-1.5 justify-between">
                              <span>{col}</span>
                              {isSelected ? (
                                <span className="text-[9px] uppercase font-bold text-rose-500 bg-rose-500/10 px-1 py-0.5 rounded">
                                  Violator
                                </span>
                              ) : (
                                <span className="text-[8px] uppercase text-slate-400 font-normal">Click to flag</span>
                              )}
                            </div>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {generated.unfRows.map((row, rIdx) => (
                      <tr 
                        key={rIdx} 
                        className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/55 dark:hover:bg-slate-800/30 font-mono text-xs text-slate-600 dark:text-slate-400"
                      >
                        {Object.entries(row).map(([key, val]) => {
                          const isSelected = selectedAtomColumns.includes(key);
                          return (
                            <td 
                              key={key} 
                              className={`p-4 ${isSelected ? 'bg-rose-500/5 dark:bg-rose-950/10 font-bold text-rose-600 dark:text-rose-300' : ''}`}
                            >
                              {val}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* FEEDBACK & FOOTER BAR */}
            {feedback && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-4 rounded-2xl flex items-start gap-3 border ${
                  feedback.success 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300' 
                    : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:border-rose-800 dark:text-rose-300'
                }`}
              >
                {feedback.success ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <XCircle className="w-5 h-5 flex-shrink-0" />}
                <p className="text-xs leading-relaxed font-semibold">{feedback.msg}</p>
              </motion.div>
            )}

            <div className="flex justify-end gap-3 pt-3">
              <button 
                onClick={checkAtomColumns}
                className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 font-semibold text-white text-xs rounded-xl shadow-lg transition-all"
              >
                Analyze Marked Columns
              </button>
              {feedback?.success && (
                <button 
                  onClick={() => {
                    setCurrentStep('1NF_PK');
                    setFeedback(null);
                  }}
                  className="px-6 py-2.5 bg-slate-900 font-semibold text-white text-xs rounded-xl shadow-lg transition-all flex items-center gap-1 cursor-pointer hover:bg-slate-800"
                >
                  Proceed to Key Setup
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}

        {/* STEP 1B: PRIMARY KEY SELECTOR */}
        {currentStep === '1NF_PK' && (
          <motion.div
            key="step-1nf-pk"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Guide Card */}
            <div className={`bg-${activeScenario.themeColor}-50/20 border border-${activeScenario.themeColor}-100 dark:border-slate-800 rounded-3xl p-6 flex gap-4 items-start`}>
              <div className={`p-3 bg-${activeScenario.themeColor}-500/10 rounded-2xl hidden sm:block`}>
                <Award className={`w-5 h-5 text-${activeScenario.themeColor}-600`} />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-extrabold text-slate-800 dark:text-slate-200 text-lg">
                  Phase 1B: Primary Key Selection
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  Now that we understand the non-atomic columns, we are ready to flatten the table into atomic 1NF rows.
                  In 1NF, because un-nested arrays will result in multiple records sharing the same initial ID, **a simple single-attribute key is no longer unique**.
                  <br />
                  <strong className="text-slate-700 dark:text-slate-300">Your Task:</strong> Select the minimum combination of attributes (columns) that together constitute the correct **Composite Primary Key** for the flattened 1NF table.
                </p>
              </div>
            </div>

            {/* Attribute checkboxes pads */}
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
              <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Select Attributes for composite Primary Key (PK)</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {generated.attributes.map(attr => {
                  const isChecked = selectedPkColumns.includes(attr);
                  return (
                    <button
                      key={`pk-${attr}`}
                      onClick={() => togglePkColumn(attr)}
                      className={`px-4 py-3.5 border font-mono text-xs font-semibold rounded-2xl flex items-center gap-3 transition-all ${
                        isChecked 
                          ? 'border-amber-500 bg-amber-500/5 text-amber-700 dark:text-amber-400 font-bold scale-[1.02] shadow-sm'
                          : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      <input 
                        type="checkbox" 
                        checked={isChecked}
                        readOnly
                        className="w-4 h-4 accent-amber-500 rounded cursor-pointer"
                      />
                      <span>{attr}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* FEEDBACK */}
            {feedback && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-4 rounded-2xl flex items-start gap-3 border ${
                  feedback.success 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300' 
                    : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:border-rose-800 dark:text-rose-300'
                }`}
              >
                {feedback.success ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <XCircle className="w-5 h-5 flex-shrink-0" />}
                <p className="text-xs leading-relaxed font-semibold">{feedback.msg}</p>
              </motion.div>
            )}

            <div className="flex justify-between items-center pt-3">
              <button 
                onClick={() => setCurrentStep('1NF_ATOM')}
                className="text-xs font-extrabold text-slate-500 hover:underline"
              >
                ← Back to Atomicity Check
              </button>

              <div className="flex gap-2">
                <button 
                  onClick={checkPkColumns}
                  className="px-6 py-2.5 bg-amber-500 hover:bg-amber-600 font-bold text-stone-900 text-xs rounded-xl shadow-lg transition-all"
                >
                  Verify Key Set
                </button>
                {feedback?.success && (
                  <button 
                    onClick={() => {
                      setCurrentStep('1NF_FLATTEN');
                      setFeedback(null);
                    }}
                    className="px-6 py-2.5 bg-slate-900 font-semibold text-white text-xs rounded-xl shadow-lg transition-all flex items-center gap-1 cursor-pointer hover:bg-slate-800"
                  >
                    Watch Table Flattening
                    <Sparkles className="w-4 h-4 text-amber-400" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 1C: VISUALLY FLATTENING TO 1NF */}
        {currentStep === '1NF_FLATTEN' && (
          <motion.div
            key="step-1nf-flatten"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Flattening Transition Card */}
            <div className="bg-slate-950 text-white rounded-3xl p-6 overflow-hidden relative border border-slate-800 shadow-xl space-y-4">
              <div className="absolute top-0 right-0 p-8 opacity-10">
                <Sparkles className="w-48 h-48 text-indigo-400" />
              </div>

              <div className="flex items-center gap-2">
                <div className="px-2.5 py-1 text-[9px] font-bold bg-indigo-600 rounded uppercase tracking-wider">
                  Transition Complete
                </div>
                <div className="text-xs text-slate-500 font-mono">Algebraic Decomposition</div>
              </div>

              <h2 className="text-xl md:text-2xl font-black tracking-tight leading-tight">
                Behold! The First Normal Form (1NF) Table
              </h2>
              <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
                {generated.oneNfDecomposition.explanation} Notice how duplicate comma lists are dismantled, and cells are perfectly unlinked into multiple records!
              </p>
            </div>

            {/* Result Table in 1NF */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-sm overflow-hidden">
              <div className="px-4 py-3 bg-indigo-500/10 border-b border-indigo-100 dark:border-slate-800 flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-700 dark:text-indigo-400 flex items-center gap-1 font-mono uppercase">
                  <Database className="w-3.5 h-3.5" />
                  Table: 1NF_Atomic_Output
                </span>
                <span className="text-[10px] font-bold text-amber-600 bg-amber-500/10 px-2 py-0.5 rounded flex items-center gap-1 font-mono uppercase">
                  🔑 Composite PK: &#123;{generated.candidateKeys[0].join(', ')}&#125;
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/80 border-b border-slate-100 dark:border-slate-800">
                      {generated.attributes.map(col => {
                        const isPkCol = generated.candidateKeys[0].includes(col);
                        return (
                          <th key={col} className="p-4 font-mono text-xs text-slate-700 dark:text-slate-200">
                            <span className={isPkCol ? 'text-amber-500 font-bold' : ''}>
                              {col} {isPkCol ? '🔑' : ''}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {generated.oneNfDecomposition.rows.map((row, rIdx) => (
                      <tr 
                        key={rIdx} 
                        className="border-b border-slate-100 dark:border-slate-800 hover:bg-slate-50/50 dark:hover:bg-slate-800/20 font-mono text-xs text-slate-600 dark:text-slate-400"
                      >
                        {generated.attributes.map(col => {
                          const isPkCol = generated.candidateKeys[0].includes(col);
                          return (
                            <td key={col} className={`p-4 ${isPkCol ? 'bg-amber-500/[0.02] dark:bg-amber-950/5 font-semibold' : ''}`}>
                              {row[col] !== undefined ? String(row[col]) : "N/A"}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* ANOMALIES HIGHLIGHT LAB */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4 mb-4">
                <div>
                  <h3 className="font-extrabold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-rose-500 animate-pulse" />
                    Interactive Violation/Anomaly Lab
                  </h3>
                  <p className="text-xs text-slate-500">
                    While 1NF is a great start, a single unified table suffers from devastating operational anomalies. Click below to run a test run!
                  </p>
                </div>
                <button
                  onClick={() => {
                    setShowAnomalyLab(!showAnomalyLab);
                    setAnomalyLog([]);
                  }}
                  className="px-4 py-1.5 text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-900/30 dark:text-indigo-400 rounded-xl hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition-all border border-indigo-200/45 dark:border-indigo-800"
                >
                  {showAnomalyLab ? "Close Anomaly Monitor" : "Launch Anomaly Lab"}
                </button>
              </div>

              {showAnomalyLab && (
                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 mt-4">
                  {/* Select Actions */}
                  <div className="md:col-span-4 space-y-2 flex flex-col justify-center">
                    <button
                      onClick={() => runAnomalyTest('insert')}
                      className="p-3 text-left border border-slate-200 dark:border-slate-800 hover:border-slate-300 rounded-2xl bg-slate-50/50 dark:bg-slate-900 hover:bg-slate-50 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all"
                    >
                      <FolderPlus className="w-4 h-4 text-emerald-500" />
                      Simulate INSERT anomaly
                    </button>
                    <button
                      onClick={() => runAnomalyTest('update')}
                      className="p-3 text-left border border-slate-200 dark:border-slate-800 hover:border-slate-300 rounded-2xl bg-slate-50/50 dark:bg-slate-900 hover:bg-slate-50 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all"
                    >
                      <Edit3 className="w-4 h-4 text-amber-500" />
                      Simulate UPDATE anomaly
                    </button>
                    <button
                      onClick={() => runAnomalyTest('delete')}
                      className="p-3 text-left border border-slate-200 dark:border-slate-800 hover:border-slate-300 rounded-2xl bg-slate-50/50 dark:bg-slate-900 hover:bg-slate-50 flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 transition-all"
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" />
                      Simulate DELETION anomaly
                    </button>
                  </div>

                  {/* Anomaly Console Logs */}
                  <div className="md:col-span-8 bg-black dark:bg-slate-950 rounded-2xl p-4 font-mono text-[10px] sm:text-xs text-sky-400 h-44 overflow-y-auto flex flex-col justify-between border border-slate-800 shadow">
                    <div>
                      <div className="text-slate-500 border-b border-slate-850 pb-2 mb-2 flex items-center justify-between">
                        <span>🛰️ ANOMALY_SIMULATOR_TERMINAL v2.1</span>
                        <span className="text-emerald-500 animate-pulse font-bold">● ONLINE</span>
                      </div>
                      {anomalyLog.length === 0 ? (
                        <div className="text-slate-400 italic text-center py-6">
                          Select an action from the left panel to execute an SQL command against the 1NF database configuration...
                        </div>
                      ) : (
                        <div className="space-y-1.5 text-[11px]">
                          {anomalyLog.map((line, idx) => (
                            <div key={idx} className={line.startsWith('❌') || line.startsWith('🔴') ? 'text-rose-400 font-bold' : line.startsWith('⚠️') ? 'text-amber-400' : 'text-slate-300'}>
                              {line}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <span className="text-slate-600 block text-right mt-2 text-[9px]">END_TUPLE_TEST</span>
                  </div>
                </div>
              )}
            </div>

            {/* NEXT LEVEL PANEL */}
            <div className="flex justify-end pt-3">
              <button 
                onClick={() => {
                  setCurrentStep('2NF_PARTIAL');
                  setFeedback(null);
                }}
                className={`px-6 py-2.5 bg-${activeScenario.themeColor}-600 font-semibold text-white text-xs rounded-xl shadow-lg hover:opacity-90 transition-all flex items-center gap-1.5`}
              >
                Let-is Fix It (Build 2NF Database)
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}

        {/* STEP 2: 1NF -> 2NF PARTIAL DEPENDENCY DRILL */}
        {currentStep === '2NF_PARTIAL' && (
          <motion.div
            key="step-2nf-partial"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* Guide Card */}
            <div className={`bg-${activeScenario.themeColor}-50/20 border border-${activeScenario.themeColor}-100 dark:border-slate-800 rounded-3xl p-6 flex gap-4 items-start`}>
              <div className={`p-3 bg-${activeScenario.themeColor}-500/10 rounded-2xl hidden sm:block`}>
                <Zap className={`w-5 h-5 text-${activeScenario.themeColor}-600`} />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-extrabold text-slate-800 dark:text-slate-200 text-lg">
                  Phase 2: Eliminate Partial Dependencies for Second Normal Form (2NF)
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  A table is in **Second Normal Form (2NF)** if it is already in 1NF, and **every non-prime (non-key) attribute is fully functionally dependent on the entire composite primary key**.
                  We currently have a composite primary key: <code className="bg-slate-100 dark:bg-slate-850 px-1.5 py-0.5 rounded font-mono font-bold text-amber-600">&#123;{generated.candidateKeys[0].join(', ')}&#125;</code>.
                  <br />
                  If an attribute depends on only *part* of this key, we have a **Partial Dependency** (a severe 2NF violation causing insertion/deletion anomalies!).
                  <br />
                  <strong className="text-slate-700 dark:text-slate-300">Your Task:</strong> For each non-key field listed below, classify which subset of our key determines its value.
                </p>
              </div>
            </div>

            {/* Mappings Pads Grid */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest border-b border-slate-50 dark:border-slate-850 pb-3">Map Dependencies for Each Non-Prime Attribute</h4>
              
              <div className="space-y-4">
                {generated.attributes
                  .filter(attr => !generated.candidateKeys[0].includes(attr))
                  .map(attr => {
                    const currentSelection = mappedPartialDeps[attr] || '';
                    return (
                      <div 
                        key={`map-${attr}`} 
                        className="py-4 border-b border-slate-50 dark:border-slate-850 flex flex-col md:flex-row md:items-center justify-between gap-4 last:border-b-0"
                      >
                        <div className="space-y-1">
                          <span className="font-mono text-sm font-extrabold text-slate-700 dark:text-slate-200">{attr}</span>
                          <span className="text-[10px] text-slate-400 block font-semibold uppercase font-mono">Non-Prime Field</span>
                        </div>

                        {/* Selector Segment Buttons */}
                        <div className="flex flex-wrap sm:flex-nowrap gap-1.5">
                          <button
                            onClick={() => handleSelectPartialDep(attr, 'PARTIAL_KEY_1')}
                            className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-all ${
                              currentSelection === 'PARTIAL_KEY_1'
                                ? 'bg-amber-500/10 border-amber-400 text-amber-700 dark:text-amber-300 font-bold'
                                : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-500'
                            }`}
                          >
                            Depends ONLY on {generated.candidateKeys[0][0]}
                          </button>
                          
                          {generated.candidateKeys[0].length > 1 && (
                            <button
                              onClick={() => handleSelectPartialDep(attr, 'PARTIAL_KEY_2')}
                              className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-all ${
                                currentSelection === 'PARTIAL_KEY_2'
                                  ? 'bg-amber-500/10 border-amber-400 text-amber-700 dark:text-amber-300 font-bold'
                                  : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-500'
                              }`}
                            >
                              Depends ONLY on {generated.candidateKeys[0][1]}
                            </button>
                          )}

                          <button
                            onClick={() => handleSelectPartialDep(attr, 'FULL_KEY')}
                            className={`px-3 py-2 text-xs font-semibold rounded-xl border transition-all ${
                              currentSelection === 'FULL_KEY'
                                ? 'bg-emerald-500/10 border-emerald-400 text-emerald-700 dark:text-emerald-300 font-bold'
                                : 'bg-slate-50 dark:bg-slate-850 border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-500'
                            }`}
                          >
                            Depends FULLY on {`{${generated.candidateKeys[0].join(', ')}}`}
                          </button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>

            {/* FD Graph Reference Card inside the step */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest pl-2">Need a hint? Research the Functional Dependencies Graph</h4>
              <FDGraph 
                attributes={generated.attributes} 
                fds={generated.fds} 
                candidateKeys={generated.candidateKeys} 
                themeColor={activeScenario.themeColor} 
              />
            </div>

            {/* FEEDBACK & ACTIONS */}
            {feedback && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-4 rounded-2xl flex items-start gap-3 border ${
                  feedback.success 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300' 
                    : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:border-rose-800 dark:text-rose-300'
                }`}
              >
                {feedback.success ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <XCircle className="w-5 h-5 flex-shrink-0" />}
                <p className="text-xs leading-relaxed font-semibold">{feedback.msg}</p>
              </motion.div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-800">
              <button 
                onClick={() => setCurrentStep('1NF_FLATTEN')}
                className="text-xs font-extrabold text-slate-500 hover:underline"
              >
                ← Back to 1NF Visualizer
              </button>

              <div className="flex gap-2">
                <button 
                  onClick={checkPartialDependencies}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 font-bold text-white text-xs rounded-xl shadow-lg transition-all"
                >
                  Confirm Classifications
                </button>
                {feedback?.success && (
                  <button 
                    onClick={() => {
                      setCurrentStep('3NF_TRANSITIVE');
                      setFeedback(null);
                    }}
                    className="px-6 py-2.5 bg-slate-900 font-semibold text-white text-xs rounded-xl shadow-lg transition-all flex items-center gap-1 cursor-pointer hover:bg-slate-800"
                  >
                    Proceed to 3NF Phase
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 3: 2NF -> 3NF TRANSITIVE CHAIN DRILL */}
        {currentStep === '3NF_TRANSITIVE' && (
          <motion.div
            key="step-3nf-transitive"
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            className="space-y-6"
          >
            {/* 2NF Decomposition Overview */}
            <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <span className="bg-indigo-500 text-white font-bold text-[9px] uppercase px-1.5 py-0.5 rounded">Decomposite Milestone</span>
                <span className="text-xs font-mono font-bold text-slate-400">Database Schema: 2NF Compliant</span>
              </div>
              <h3 className="text-lg font-black text-slate-800 dark:text-slate-100">Congratulations, we have achieved 2NF!</h3>
              <p className="text-xs text-slate-500 mt-2 max-w-3xl leading-relaxed">
                By splitting tables based on partial key dependencies, we generated new clean tables. Look at your active 2NF Tables below!
              </p>

              {/* Grid of 2NF tables */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                {generated.twoNfDecomposition.tables.map(table => (
                  <div key={table.id} className="p-4 bg-white dark:bg-slate-950 border border-slate-150 dark:border-slate-800/80 rounded-2xl shadow-sm">
                    <span className="font-mono text-xs font-extrabold text-indigo-600 block mb-1">
                      📁 Table: {table.name}
                    </span>
                    <span className="text-[10px] text-slate-400 block font-mono mb-2">
                       PK: &#123;{table.primaryKey.join(', ')}&#125;
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {table.attributes.map(attr => (
                        <span key={attr} className="text-[10px] font-mono px-1.5 py-0.5 bg-slate-50 dark:bg-slate-800 rounded text-slate-600 dark:text-slate-300">
                          {attr}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Guide Card */}
            <div className="bg-emerald-500/50 text-white rounded-3xl p-6 overflow-hidden relative border border-emerald-600">
              <div className="space-y-1.5">
                <h3 className="font-extrabold text-lg flex items-center gap-1.5 text-slate-900">
                  <Award className="w-5 h-5 text-indigo-900 animate-bounce" />
                  Phase 3: Untangling Transitive Dependencies for 3NF
                </h3>
                <p className="text-xs text-slate-900 leading-relaxed font-medium">
                  A database is in **Third Normal Form (3NF)** if it is already in 2NF, and **no non-prime attribute is transitively dependent on any Candidate Key**.
                  <br />
                  A transitive dependency occurs when a non-key determines another non-key, producing a chain $A \to B \to C$ where:
                  - $A$ is the Primary Key.
                  - $B$ is a non-prime attribute.
                  - $C$ is another non-prime attribute dependent on $B$.
                  <br />
                  <strong className="font-bold text-indigo-900">Your Task:</strong> Reconstruct the active transitive chain ($A \to B \to C$) found in our 2NF tables.
                </p>
              </div>
            </div>

            {/* Interactive Selector Board */}
            <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
              <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest border-b border-slate-50 dark:border-slate-850 pb-3">Reconstruct the active $A \to B \to C$ Dependency Chain</h4>

              <div className="flex flex-col md:flex-row items-center justify-around gap-6 py-4 bg-slate-50 dark:bg-slate-950 rounded-2xl px-6">
                
                {/* Node A */}
                <div className="space-y-2 text-center w-full md:w-1/4">
                  <span className="text-xs font-black text-rose-500 uppercase block font-mono">Slot A: Primary Key</span>
                  <select 
                    value={transitiveChain.a}
                    onChange={(e) => { setFeedback(null); setTransitiveChain(prev => ({ ...prev, a: e.target.value })); }}
                    className="w-full text-xs p-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-mono"
                  >
                    <option value="">-- Choose attribute --</option>
                    {generated.attributes.map(attr => (
                      <option key={`a-${attr}`} value={attr}>{attr}</option>
                    ))}
                  </select>
                </div>

                <div className="text-slate-400 text-xl font-bold font-mono">→</div>

                {/* Node B */}
                <div className="space-y-2 text-center w-full md:w-1/4">
                  <span className="text-xs font-black text-amber-500 uppercase block font-mono">Slot B: Middle Non-Key</span>
                  <select 
                    value={transitiveChain.b}
                    onChange={(e) => { setFeedback(null); setTransitiveChain(prev => ({ ...prev, b: e.target.value })); }}
                    className="w-full text-xs p-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-mono"
                  >
                    <option value="">-- Choose attribute --</option>
                    {generated.attributes.map(attr => (
                      <option key={`b-${attr}`} value={attr}>{attr}</option>
                    ))}
                  </select>
                </div>

                <div className="text-slate-400 text-xl font-bold font-mono">→</div>

                {/* Node C */}
                <div className="space-y-2 text-center w-full md:w-1/4">
                  <span className="text-xs font-black text-emerald-500 uppercase block font-mono">Slot C: Transitively Dependent</span>
                  <select 
                    value={transitiveChain.c}
                    onChange={(e) => { setFeedback(null); setTransitiveChain(prev => ({ ...prev, c: e.target.value })); }}
                    className="w-full text-xs p-3 border border-slate-200 dark:border-slate-800 rounded-xl bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 font-mono"
                  >
                    <option value="">-- Choose attribute --</option>
                    {generated.attributes.map(attr => (
                      <option key={`c-${attr}`} value={attr}>{attr}</option>
                    ))}
                  </select>
                </div>

              </div>
            </div>

            {/* FEEDBACK & FOOTER ACTIONS */}
            {feedback && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                className={`p-4 rounded-2xl flex items-start gap-3 border ${
                  feedback.success 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:border-emerald-800 dark:text-emerald-300' 
                    : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:border-rose-800 dark:text-rose-300'
                }`}
              >
                {feedback.success ? <CheckCircle2 className="w-5 h-5 flex-shrink-0" /> : <XCircle className="w-5 h-5 flex-shrink-0" />}
                <p className="text-xs leading-relaxed font-semibold">{feedback.msg}</p>
              </motion.div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-slate-100 dark:border-slate-800">
              <button 
                onClick={() => setCurrentStep('2NF_PARTIAL')}
                className="text-xs font-extrabold text-slate-500 hover:underline"
              >
                ← Back to 2NF Partial Maps
              </button>

              <div className="flex gap-2">
                <button 
                  onClick={checkTransitiveChain}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 font-bold text-white text-xs rounded-xl shadow-lg transition-all"
                >
                  Submit Transitive Chain
                </button>
                {feedback?.success && (
                  <button 
                    onClick={() => {
                      setCurrentStep('CONGRATS');
                      setFeedback(null);
                    }}
                    className="px-6 py-2.5 bg-slate-900 font-semibold text-white text-xs rounded-xl shadow-lg transition-all flex items-center gap-1 cursor-pointer hover:bg-slate-800 animate-pulse"
                  >
                    Complete Normalization Voyage
                    <Award className="w-4 h-4 text-yellow-400" />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* STEP 4: CONGRATULATIONS SCREEN WITH FINAL 3NF SCHEMAS */}
        {currentStep === 'CONGRATS' && (
          <motion.div
            key="step-congrats"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-6"
          >
            {/* Victory banner */}
            <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white rounded-3xl p-8 shadow-xl text-center relative overflow-hidden flex flex-col items-center justify-center space-y-4 border border-indigo-500/20">
              <div className="absolute right-0 top-0 opacity-10 blur-3xl pointer-events-none w-72 h-72 rounded-full bg-emerald-500" />
              <div className="absolute left-0 bottom-0 opacity-10 blur-3xl pointer-events-none w-72 h-72 rounded-full bg-indigo-500" />
              
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-full w-fit flex items-center justify-center animate-bounce">
                <Sparkles className="w-8 h-8 text-emerald-400" />
              </div>

              <h2 className="text-2xl md:text-4xl font-black tracking-tight leading-tight">
                Splendid! Normalization Complete!
              </h2>
              <p className="text-xs md:text-sm text-slate-300 max-w-2xl leading-relaxed">
                You have normalized the system successfully from Unnormalized Form (UNF) through to Third Normal Form (3NF). 
                The tables are now mathematically isolated against database anomalies. Beautifully executed!
              </p>

              <div className="flex gap-4 items-center justify-center pt-4 border-t border-slate-800 w-full max-w-md">
                <div className="text-center">
                  <span className="text-2xl font-black text-amber-400 block">+150 XP</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Acquired Score</span>
                </div>
                <div className="w-px bg-slate-800 h-8" />
                <div className="text-center">
                  <span className="text-2xl font-black text-emerald-400 block">3NF MASTER</span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Badge Awarded</span>
                </div>
              </div>
            </div>

            {/* Final tables presentation */}
            <h3 className="font-extrabold text-slate-800 dark:text-slate-100 text-lg">Your Final 3NF Normalized Schema:</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {generated.threeNfDecomposition.tables.map((table, idx) => (
                <div 
                  key={table.id} 
                  className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm flex flex-col justify-between"
                >
                  <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5 uppercase">
                      <TableIcon className="w-3.5 h-3.5 text-slate-500" />
                      Table {idx + 1}: {table.name}
                    </span>
                    <span className="text-[9px] bg-emerald-500/10 text-emerald-600 font-bold uppercase font-mono px-2 py-0.5 rounded">
                      PK: &#123;{table.primaryKey.join(', ')}&#125;
                    </span>
                  </div>

                  {/* Schema layout */}
                  <div className="p-4 space-y-3 flex-grow">
                    <div className="flex flex-wrap gap-2">
                      {table.attributes.map(col => {
                        const isPk = table.primaryKey.includes(col);
                        return (
                          <span 
                            key={col} 
                            className={`font-mono text-xs px-2.5 py-1.5 rounded-xl border flex items-center gap-1 ${
                              isPk 
                                ? 'bg-amber-500/10 border-amber-350 text-amber-700 dark:text-amber-400 font-bold'
                                : 'bg-slate-50 dark:bg-slate-850 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            {isPk ? '🔑' : ''} {col}
                          </span>
                        );
                      })}
                    </div>
                    <p className="text-[11px] leading-relaxed text-slate-500 mt-2">
                      <strong className="text-slate-600 dark:text-slate-400">Design Reason:</strong> {table.explanation}
                    </p>
                  </div>

                  {/* Micro view samples rows */}
                  <div className="border-t border-slate-50 dark:border-slate-850 overflow-x-auto bg-slate-50/30">
                    <table className="w-full text-left border-collapse text-[10px] font-mono">
                      <tbody>
                        {table.rows.slice(0, 2).map((row, rIdx) => (
                          <tr key={rIdx} className="border-b border-slate-50 dark:border-slate-850 last:border-b-0 hover:bg-slate-50">
                            {table.attributes.map(col => (
                              <td key={col} className="p-2 text-slate-500 whitespace-nowrap">
                                <span className="font-bold text-slate-400 mr-1">{col}:</span>
                                {row[col] !== undefined ? String(row[col]) : "N/A"}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>

            {/* Restart panel */}
            <div className="flex justify-center p-6 bg-slate-50 dark:bg-slate-900 rounded-3xl border border-slate-100 dark:border-slate-800">
              <button
                onClick={() => {
                  setCurrentStep('SETUP');
                  setFeedback(null);
                }}
                className="px-8 py-3 bg-indigo-600 hover:bg-indigo-700 font-black text-white text-xs rounded-xl shadow-lg hover:shadow-indigo-500/20 transition-all flex items-center gap-1.5 uppercase tracking-wider"
              >
                <RefreshCw className="w-4 h-4" />
                Train Another Scenario
              </button>
            </div>
          </motion.div>
        )}

      </AnimatePresence>
    </div>
  );
}
