import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, Exercise, WorkoutPlan } from '../../types';
import { useFirebase } from '../../lib/FirebaseContext';
import { Dumbbell, Play, Timer, Sparkles, ChevronRight, Activity, Zap, Move, RefreshCw, Loader2, CheckCircle2, ChevronDown, ListChecks, Lightbulb } from 'lucide-react';
import { cn } from '../../lib/utils';
import { generateDailyWorkout } from '../../lib/ai';

interface WorkoutViewProps {
  profile: UserProfile;
}

export default function WorkoutView({ profile }: WorkoutViewProps) {
  const { saveWorkoutPlan } = useFirebase();
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sessionActive, setSessionActive] = useState(false);
  const [expandedEx, setExpandedEx] = useState<string | null>(null);

  const plan = profile.workoutPlan;
  const exercises = plan?.exercises || [];

  const handleGenerateWorkout = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    setExpandedEx(null);
    try {
      const result = await generateDailyWorkout(profile);
      if (result) {
        const newPlan: WorkoutPlan = {
          id: 'plan_' + Date.now(),
          exercises: result.exercises,
          createdAt: new Date().toISOString()
        };
        await saveWorkoutPlan(newPlan);
      } else {
        setErrorMsg("Failed to generate workout. AI returned empty data.");
      }
    } catch (error: any) {
      console.error("Workout generation failed:", error);
      setErrorMsg(error.message || "Unable to fetch AI data");
    } finally {
      setIsGenerating(false);
    }
  };

  const getExerciseIcon = (type: string) => {
    const t = type.toLowerCase();
    if (t.includes('run') || t.includes('sprint')) return <Move className="w-5 h-5" />;
    if (t.includes('strength') || t.includes('weight')) return <Dumbbell className="w-5 h-5" />;
    if (t.includes('stretch') || t.includes('flex')) return <Activity className="w-5 h-5" />;
    return <Zap className="w-5 h-5" />;
  };

  const getDifficultyColor = (diff: string) => {
    switch (diff) {
      case 'Advanced': return 'from-rose-500 to-orange-500';
      case 'Intermediate': return 'from-amber-500 to-yellow-500';
      default: return 'from-emerald-500 to-cyan-500';
    }
  };

  const getPlaceholderImage = (ex: Exercise) => {
    const keyword = ex.previewUrl || ex.name.toLowerCase().replace(/\s+/g, ',');
    return `https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&q=80&w=800&q=80&sig=${keyword}`;
  };

  return (
    <div className="p-6 pt-12 space-y-8 pb-32 no-scrollbar min-h-full bg-[#05050C]">
      <div className="flex justify-between items-end">
        <div className="space-y-1">
          <p className="text-[10px] text-slate-500 font-black uppercase tracking-[3px]">AI Personal Coach</p>
          <h2 className="text-3xl font-black italic tracking-tighter text-white">Workout Hub</h2>
        </div>
        <button 
          onClick={handleGenerateWorkout}
          disabled={isGenerating}
          className="p-3 rounded-2xl bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all active:scale-95 disabled:opacity-50"
        >
          {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <RefreshCw className="w-5 h-5" />}
        </button>
      </div>

      {errorMsg && (
        <motion.div 
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px] font-bold text-center"
        >
          {errorMsg}
        </motion.div>
      )}

      {exercises.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center space-y-8 py-20">
          <motion.div 
            animate={{ 
                scale: [1, 1.05, 1],
                rotate: [0, 5, -5, 0]
            }}
            transition={{ duration: 4, repeat: Infinity }}
            className="w-32 h-32 rounded-[3rem] bg-gradient-to-tr from-cyan-500/20 to-purple-600/20 border border-white/10 flex items-center justify-center relative"
          >
            <div className="absolute inset-0 blur-2xl bg-cyan-500/10 rounded-full" />
            <Dumbbell className="w-16 h-16 text-cyan-400 relative z-10" />
          </motion.div>
          
          <div className="space-y-3 text-center">
            <h3 className="text-2xl font-black italic tracking-tighter text-white">Ready to Smash?</h3>
            <p className="text-xs text-slate-500 font-bold uppercase tracking-widest max-w-[240px]">
              Tap below to generate your high-performance AI workout session.
            </p>
          </div>

          <button 
            onClick={handleGenerateWorkout}
            disabled={isGenerating}
            className="w-full max-w-[280px] p-6 rounded-[2.5rem] bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-black italic uppercase tracking-widest text-sm flex items-center justify-center gap-4 shadow-2xl shadow-cyan-500/20 active:scale-95 transition-all group overflow-hidden relative"
          >
            <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000" />
            {isGenerating ? (
                <><Loader2 className="w-6 h-6 animate-spin" /> Cooking Plan...</>
            ) : (
                <><Play className="w-6 h-6 fill-current" /> Start Now</>
            )}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Active Session Control */}
          <div className="glass-card rounded-[2.5rem] p-6 bg-gradient-to-r from-cyan-500/10 to-indigo-500/10 border border-white/5 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-6 flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[8px] font-black uppercase text-emerald-400 tracking-widest">Plan Active</span>
             </div>
             <div className="space-y-4 relative z-10">
                <div className="space-y-1">
                   <h3 className="text-xl font-black italic text-white italic">Daily Challenge</h3>
                   <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">
                     {exercises.length} Exercises • approx. 45 mins
                   </p>
                </div>
                <button 
                  onClick={() => setSessionActive(!sessionActive)}
                  className={cn(
                    "px-8 py-3 rounded-2xl font-black italic uppercase text-[10px] transition-all active:scale-95 flex items-center gap-2",
                    sessionActive ? "bg-emerald-500 text-white" : "bg-white text-[#0c0c1e]"
                  )}
                >
                   {sessionActive ? <><CheckCircle2 className="w-4 h-4" /> In Progress</> : <><Play className="w-4 h-4 fill-current" /> Finish Session</>}
                </button>
             </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[3px] ml-2">Training Circuit</h3>
            <div className="grid gap-4">
              <AnimatePresence mode="popLayout">
                {exercises.map((ex, idx) => (
                  <motion.div 
                    key={ex.id || idx}
                    layout
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: idx * 0.1 }}
                    className={cn(
                      "glass-card rounded-[2rem] border transition-all overflow-hidden cursor-pointer",
                      expandedEx === ex.id 
                        ? "bg-white/[0.08] border-cyan-500/30 ring-1 ring-cyan-500/20" 
                        : "bg-white/[0.03] border-white/5"
                    )}
                    onClick={() => setExpandedEx(expandedEx === ex.id ? null : ex.id)}
                  >
                    <div className="relative h-48 overflow-hidden group">
                      <img 
                        src={getPlaceholderImage(ex)} 
                        alt={ex.name} 
                        className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" 
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#05050C] via-transparent to-transparent opacity-90" />
                      
                      <div className="absolute top-4 left-4">
                        <div className="w-10 h-10 rounded-2xl bg-black/40 backdrop-blur-xl border border-white/10 flex items-center justify-center text-white font-black italic">
                          {idx + 1}
                        </div>
                      </div>

                      <div className="absolute top-4 right-4">
                        <div className={cn(
                          "px-3 py-1 rounded-full bg-gradient-to-r text-[8px] font-black uppercase tracking-widest text-white shadow-xl",
                          getDifficultyColor(ex.difficulty)
                        )}>
                          {ex.difficulty}
                        </div>
                      </div>

                      <div className="absolute bottom-4 left-4 right-4">
                        <h4 className="text-xl font-black italic text-white tracking-tighter drop-shadow-lg">{ex.name}</h4>
                      </div>
                    </div>

                    <div className="p-5 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="flex items-center gap-2">
                             <Timer className="w-3.5 h-3.5 text-cyan-400" />
                             <span className="text-[10px] font-black uppercase text-slate-400 tracking-tighter">{ex.durationReps}</span>
                          </div>
                          <div className="flex items-center gap-2">
                             <Activity className="w-3.5 h-3.5 text-purple-400" />
                             <span className="text-[10px] font-black uppercase text-slate-400 tracking-tighter">{ex.type}</span>
                          </div>
                        </div>
                        <motion.div
                          animate={{ rotate: expandedEx === ex.id ? 180 : 0 }}
                        >
                          <ChevronDown className="w-5 h-5 text-slate-600" />
                        </motion.div>
                      </div>

                      <AnimatePresence>
                        {expandedEx === ex.id && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="space-y-6 pt-2 pb-2"
                          >
                            <div className="space-y-3">
                              <div className="flex items-center gap-2 text-cyan-400">
                                <ListChecks className="w-4 h-4" />
                                <span className="text-[9px] font-black uppercase tracking-widest">How to perform</span>
                              </div>
                              <div className="space-y-2">
                                {(ex.instructions || []).map((step, sidx) => (
                                  <div key={sidx} className="flex gap-3 items-start group">
                                    <span className="w-5 h-5 rounded-lg bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0 text-[10px] font-black text-cyan-500 mt-0.5 group-hover:bg-cyan-500/10 group-hover:border-cyan-500/30 transition-all">
                                      {sidx + 1}
                                    </span>
                                    <p className="text-[11px] text-slate-300 font-medium leading-relaxed">{step}</p>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {ex.tips && (
                              <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex gap-3 items-start">
                                <Lightbulb className="w-4 h-4 text-amber-500 flex-shrink-0 mt-0.5" />
                                <div className="space-y-1">
                                  <span className="text-[8px] font-black uppercase text-amber-500 tracking-widest">Quick Tip</span>
                                  <p className="text-[10px] text-amber-200/70 font-medium leading-tight">{ex.tips}</p>
                                </div>
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </div>
          
          <button 
            onClick={handleGenerateWorkout}
            disabled={isGenerating}
            className="w-full p-5 rounded-[2rem] bg-white/5 border border-white/5 text-slate-500 font-black italic uppercase text-[10px] hover:text-white hover:bg-white/10 transition-all flex items-center justify-center gap-2"
          >
             <RefreshCw className={cn("w-4 h-4", isGenerating && "animate-spin")} /> Regenerate Daily Plan
          </button>
        </div>
      )}
    </div>
  );
}
