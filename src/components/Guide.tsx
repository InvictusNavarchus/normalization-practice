/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { 
  BookOpen, 
  Layers, 
  Key, 
  HelpCircle, 
  Sliders, 
  ArrowRight,
  PlusCircle,
  FileSpreadsheet,
  AlertOctagon,
  CheckCircle2,
  Bookmark
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ConceptCard {
  id: string;
  title: string;
  summary: string;
  depth: string;
  example: string;
}

const CONCEPTS: ConceptCard[] = [
  {
    id: 'candidate_keys',
    title: 'Candidate Keys & Prime Attributes',
    summary: 'A candidate key is a minimal set of attributes that uniquely identifies each tuple in a relation.',
    depth: 'Finding candidate keys involves computing attribute closures. Any attribute that is part of some candidate key is considered a "prime attribute". All other attributes are "non-prime". Defining these sets is crucial since 2NF and 3NF behaviors depend directly on prime/non-prime distinctions.',
    example: 'In a Course enrollment table, candidate keys might be {StudentID, CourseID}. Here, StudentID and CourseID are prime attributes, whereas Grade is a non-prime attribute because it does not belong to any candidate key.'
  },
  {
    id: 'partial_dependency',
    title: 'Partial Dependencies (2NF Violation)',
    summary: 'A partial dependency occurs when a non-prime attribute depends on only a part of a composite candidate key.',
    depth: 'This only applies when the primary/candidate key is composite (consists of two or more attributes). If a non-key field A depends on subset S of composite key K, we have S → A. This is a partial dependency, violating 2NF.',
    example: 'Composite Key is {OrderID, ProductID}. If you have OrderDate depending solely on OrderID, this is a partial dependency since OrderDate doesn-t care about the ProductID.'
  },
  {
    id: 'transitive_dependency',
    title: 'Transitive Dependencies (3NF Violation)',
    summary: 'A transitive dependency occurs when a non-key attribute functionally determines another non-key attribute.',
    depth: 'Expressed as X → Y and Y → Z, where X is the primary key, and Y and Z are non-prime attributes. Because X determines Y, and Y determines Z, X transitively determines Z. This violates 3NF because Z depends on the key via Y, bloating our tables.',
    example: 'OrderID (Key) determines CustomerEmail (Non-key), which determines CustomerPhone (Non-key). Therefore, OrderID transitively determines CustomerPhone. To resolve this, separate CustomerEmail and CustomerPhone into a Customers table!'
  }
];

export default function Guide() {
  const [activeConceptId, setActiveConceptId] = useState('candidate_keys');
  const [anomalyTab, setAnomalyTab] = useState<'insert' | 'update' | 'delete'>('insert');
  const [selectedQuizAns, setSelectedQuizAns] = useState<{ [qId: string]: string }>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Quick concept quiz validation
  const quizQuestions = [
    {
      id: 'q1',
      question: "Which normal form requires all attributes to hold purely atomic, indivisible values?",
      options: ["1NF", "2NF", "3NF", "BCNF"],
      correct: "1NF",
      explanation: "First Normal Form (1NF) establishes that nested arrays, repeating groups, or multiple lists within individual cells are forbidden. Every attribute must contain only atomic values."
    },
    {
      id: 'q2',
      question: "If a database schema has a simple key (consisting of only a single attribute) and is in 1NF, is it automatically in 2NF?",
      options: ["Yes", "No"],
      correct: "Yes",
      explanation: "Yes! A partial dependency requires a proper subset of a candidate key. If the candidate key has only 1 attribute, it contains no proper non-empty subsets. Thus, partial dependencies are impossible, making it automatically in 2NF."
    }
  ];

  const handleSelectQuiz = (qId: string, opt: string) => {
    setSelectedQuizAns(prev => ({ ...prev, [qId]: opt }));
    setQuizSubmitted(false);
  };

  return (
    <div className="space-y-6">
      
      {/* Textbook Header */}
      <div className="bg-gradient-to-br from-indigo-900 to-slate-900 text-white rounded-3xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 pointer-events-none p-6">
          <BookOpen className="w-32 h-32 text-indigo-400" />
        </div>
        <div className="space-y-1.5 relative z-10">
          <span className="text-[10px] bg-indigo-500 text-white font-mono font-bold uppercase px-2 py-0.5 rounded-full w-fit block">
            Interactive Course Syllabus
          </span>
          <h2 className="text-xl md:text-2xl font-black tracking-tight flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            Normalization Interactive Playbook
          </h2>
          <p className="text-xs text-slate-300 max-w-2xl leading-normal">
            Master candidate key algorithms, functional dependency closures, and the mathematical formulas of 1NF, 2NF, and 3NF.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: THEORETICAL LESSONS MAP */}
        <div className="lg:col-span-4 bg-[#0f172a] border border-slate-800 rounded-3xl p-5 shadow-xl space-y-4">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 font-mono">Normalization Core Lessons</h3>
          
          <div className="space-y-2">
            {CONCEPTS.map(concept => {
              const isActive = activeConceptId === concept.id;
              return (
                <div
                  key={concept.id}
                  onClick={() => setActiveConceptId(concept.id)}
                  className={`p-3.5 rounded-2xl cursor-pointer border text-left transition-all ${
                    isActive
                      ? 'bg-indigo-950/40 border-indigo-500/50 text-white shadow-lg'
                      : 'bg-slate-950/40 border-transparent hover:border-slate-800 hover:bg-slate-900 text-slate-400'
                  }`}
                >
                  <h4 className={`text-xs font-extrabold flex items-center gap-1.5 ${isActive ? 'text-indigo-400' : 'text-slate-205'}`}>
                    <Bookmark className="w-3.5 h-3.5" />
                    {concept.title}
                  </h4>
                  <p className="text-[11px] leading-normal text-slate-450 mt-1">{concept.summary}</p>
                </div>
              );
            })}
          </div>

          <div className="bg-slate-950/40 rounded-2xl p-4 border border-slate-800/80 text-[11px] text-slate-400 leading-normal">
            <span className="font-bold text-slate-200 block mb-1">🏁 Normalization Goal:</span>
            To reduce redundancy and eliminate structural **dependencies anomalies**, which cause inconsistent database states when performing INSERT, UPDATE, or DELETE events.
          </div>
        </div>

        {/* RIGHT COLUMN: CORE DEPTHS VIEW & SLIDERS */}
        <div className="lg:col-span-8 space-y-6">
          
          {/* Active Lesson details */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            {(() => {
              const activeConcept = CONCEPTS.find(c => c.id === activeConceptId)!;
              return (
                <div className="space-y-4">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-800">
                    <h3 className="font-extrabold text-white text-lg flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-indigo-400" />
                      {activeConcept.title}
                    </h3>
                    <span className="text-[10px] bg-slate-900 border border-slate-800 px-2 py-0.5 rounded font-bold uppercase font-mono text-slate-400">
                      Lesson Detail
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {activeConcept.depth}
                  </p>

                  <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl space-y-2">
                    <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-widest block font-mono flex items-center gap-1">
                      <Key className="w-3.5 h-3.5" />
                      Clinical Real-world Case example:
                    </span>
                    <p className="text-xs font-mono text-slate-300 leading-normal">
                      {activeConcept.example}
                    </p>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Interactive Anomalies Slider comparing design */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div>
              <h3 className="font-black text-white text-lg flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-indigo-400" />
                The Anomalies Visualizer Slider
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-normal">
                Click on the tabs to compare an unnormalized schema vs. active normalized structures during standard data operations:
              </p>
            </div>

            {/* Slider Tabs */}
            <div className="flex gap-2 border-b border-slate-800 pb-2">
              <button
                onClick={() => setAnomalyTab('insert')}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                  anomalyTab === 'insert'
                    ? 'bg-rose-505/10 text-rose-400 border border-rose-500/30 bg-rose-950/20 shadow-sm'
                    : 'text-slate-400 hover:bg-slate-950/60 hover:text-slate-200'
                }`}
              >
                INSERTION Anomaly
              </button>
              <button
                onClick={() => setAnomalyTab('update')}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                  anomalyTab === 'update'
                    ? 'bg-amber-505/10 text-amber-400 border border-amber-500/30 bg-amber-950/20 shadow-sm'
                    : 'text-slate-400 hover:bg-slate-950/60 hover:text-slate-200'
                }`}
              >
                UPDATE Anomaly
              </button>
              <button
                onClick={() => setAnomalyTab('delete')}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
                  anomalyTab === 'delete'
                    ? 'bg-rose-505/10 text-rose-400 border border-rose-500/30 bg-rose-950/20 shadow-sm'
                    : 'text-slate-400 hover:bg-slate-950/60 hover:text-slate-200'
                }`}
              >
                DELETION Anomaly
              </button>
            </div>

            {/* Comparative View content */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              
              {/* Bad Table design */}
              <div className="p-4 border border-rose-900/30 bg-rose-950/20 rounded-2xl flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[10px] font-bold text-rose-400 uppercase tracking-widest block font-mono flex items-center gap-1">
                    <AlertOctagon className="w-3.5 h-3.5 text-rose-450" /> BAD REDUNDANT LAYOUT (UNF / 1NF)
                  </span>
                  <p className="text-xs mt-2 leading-relaxed text-slate-300">
                    {anomalyTab === 'insert' && "To register a new item in the catalog, you are forced to supply dummy value OrderID, as primary keys can-t be null!"}
                    {anomalyTab === 'update' && "To correct a product price, you must update every single row where the product was ordered. Miss one, and the catalog becomes out of sync!"}
                    {anomalyTab === 'delete' && "If a customer cancels their single order, deleting that order record completely erases the customer-s email and phone details from the system!"}
                  </p>
                </div>
                <div className="text-[11px] font-mono text-rose-400 font-semibold bg-rose-500/5 p-2 rounded-xl">
                  ⚠️ System Anomaly Blocked!
                </div>
              </div>

              {/* Good normalized layout */}
              <div className="p-4 border border-emerald-900/30 bg-emerald-950/15 rounded-2xl flex flex-col justify-between space-y-3">
                <div>
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest block font-mono flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> GOOD NORMALIZED LAYOUT (3NF)
                  </span>
                  <p className="text-xs mt-2 leading-relaxed text-slate-300">
                    {anomalyTab === 'insert' && "Products are stored in a separate PRODUCTS catalog table. You can add infinite new products freely without needing anyone to order them!"}
                    {anomalyTab === 'update' && "Prices reside in exactly ONE cell in the PRODUCTS table. Update it once, and all orders linking to it propagate the new price flawlessy."}
                    {anomalyTab === 'delete' && "Orders and Customer Profiles reside in distinct tables. You can cancel and delete an order and Alice-s customer file remains clean in the directories!"}
                  </p>
                </div>
                <div className="text-[11px] font-mono text-emerald-400 font-semibold bg-emerald-500/5 p-2 rounded-xl">
                  ✓ Operation executes cleanly.
                </div>
              </div>

            </div>
          </div>

          {/* Core Concept Mini Checklist Quiz */}
          <div className="bg-[#0f172a] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
            <div>
              <h3 className="font-extrabold text-white text-lg flex items-center gap-1.5">
                <HelpCircle className="w-4 h-4 text-indigo-400" />
                Quick Concept Checklist
              </h3>
              <p className="text-xs text-slate-400 mt-1 leading-normal">
                Test your database mapping skills before taking the Sandbox Trainer exams!
              </p>
            </div>

            <div className="space-y-4">
              {quizQuestions.map((q, qIdx) => {
                const selected = selectedQuizAns[q.id];
                return (
                  <div key={q.id} className="p-4 bg-slate-950/30 border border-slate-800 rounded-2xl space-y-2">
                    <span className="text-[11px] font-bold text-slate-500 font-mono block font-mono">Question {qIdx + 1}</span>
                    <h4 className="text-xs font-bold text-slate-200 leading-relaxed">{q.question}</h4>
                    
                    <div className="flex flex-wrap gap-2 pt-2">
                      {q.options.map(opt => {
                        const isChosen = selected === opt;
                        return (
                          <button
                            key={opt}
                            onClick={() => handleSelectQuiz(q.id, opt)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                              isChosen
                                ? 'bg-indigo-600 text-white border-indigo-500 font-extrabold shadow-sm shadow-indigo-500/10'
                                : 'bg-slate-900 border-slate-800 hover:border-slate-700 text-slate-300'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>

                    {selected && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="text-xs mt-3 p-3 bg-[#0f172a] border border-slate-800 rounded-xl leading-relaxed space-y-1"
                      >
                        {selected === q.correct ? (
                          <span className="text-emerald-450 font-extrabold block">✓ Correct!</span>
                        ) : (
                          <span className="text-rose-400 font-extrabold block">× Try again!</span>
                        )}
                        <p className="text-slate-400 text-[11px]">{q.explanation}</p>
                      </motion.div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
