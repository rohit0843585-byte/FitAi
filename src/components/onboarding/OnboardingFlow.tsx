import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, Gender, ActivityLevel, Goal, SupplementSelection } from '../../types';
import { ChevronRight, ChevronLeft, Check, Sparkles, Loader2, Pill, Zap, X, Armchair, Footprints, Dumbbell, Activity, User, Ruler, Weight, Calendar } from 'lucide-react';
import { cn } from '../../lib/utils';
import { calculateNutritionTargets } from '../../lib/ai';

interface OnboardingFlowProps {
  onComplete: (profile: UserProfile) => void;
}

export default function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState(1);
  const [isCalculating, setIsCalculating] = useState(false);
  const [formData, setFormData] = useState<Partial<UserProfile>>({
    name: '',
    age: 25,
    gender: 'male',
    height: 170,
    weight: 70,
    activityLevel: 'moderately_active',
    goals: ['maintain'],
    supplements: '',
    detectedSupplements: [],
    supplementSelection: 'none',
    waterCupSize: 250,
  });

  const nextStep = () => setStep(s => Math.min(s + 1, 7));
  const prevStep = () => setStep(s => Math.max(s - 1, 1));

  const handleFinish = async () => {
    setIsCalculating(true);
    try {
      // Map selection to detectedSupplements for compatibility with current AI logic
      const selected = formData.supplementSelection || 'none';
      let detected: string[] = [];
      let suppText = '';
      if (selected === 'creatine') {
        detected = ['creatine'];
        suppText = 'Creatine 5g daily';
      } else if (selected === 'protein') {
        detected = ['protein'];
        suppText = 'Whey Protein 25g daily';
      } else if (selected === 'both') {
        detected = ['creatine', 'protein'];
        suppText = 'Creatine and Whey Protein daily';
      }

      const completeFormData = {
        ...formData,
        detectedSupplements: detected,
        supplements: suppText
      };

      const targets = await calculateNutritionTargets(completeFormData);
      
      const finalProfile: UserProfile = {
        ...completeFormData as UserProfile,
        dailyCalorieGoal: targets?.calories || 2000,
        proteinTarget: targets?.protein || 100,
        carbsTarget: targets?.carbs || 250,
        fatTarget: targets?.fat || 65,
        waterTarget: targets?.water || 3.5,
        vitaminDTarget: targets?.vitaminD || 0.015,
        calciumTarget: targets?.calcium || 1000,
        zincTarget: targets?.zinc || 11,
        detectedSupplements: detected, // Ensure our fixed selection overrides AI detection for UI consistency
        onboarded: true,
        streak: 1,
        lastActive: new Date().toISOString(),
      };
      onComplete(finalProfile);
    } catch (error) {
      console.error("AI Target Calculation failed:", error);
      // Fallback
      onComplete({
        ...formData as UserProfile,
        dailyCalorieGoal: 2000,
        proteinTarget: 120,
        carbsTarget: 200,
        fatTarget: 60,
        waterTarget: 2.5,
        vitaminDTarget: 0.015,
        calciumTarget: 1000,
        zincTarget: 11,
        detectedSupplements: [],
        onboarded: true,
      });
    } finally {
      setIsCalculating(false);
    }
  };

  const updateData = (field: keyof UserProfile, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const toggleGoal = (goal: Goal) => {
    setFormData(prev => {
      const currentGoals = prev.goals || [];
      if (currentGoals.includes(goal)) {
        if (currentGoals.length === 1) return prev; // Keep at least one
        return { ...prev, goals: currentGoals.filter(g => g !== goal) };
      }
      return { ...prev, goals: [...currentGoals, goal] };
    });
  };

  const steps = [
    {
      title: "What's your name?",
      description: "Let's personalize your experience. What should we call you?",
      component: (
        <div className="space-y-4">
          <div className="flex items-center gap-3 bg-white/5 border border-white/10 rounded-2xl px-6 py-4 focus-within:border-cyan-500/50 transition-all">
            <User className="w-6 h-6 text-slate-500" />
            <input
              type="text"
              placeholder="Enter your name"
              className="flex-1 bg-transparent text-xl outline-none text-white placeholder:text-slate-600 font-bold"
              value={formData.name}
              onChange={(e) => updateData('name', e.target.value)}
            />
          </div>
        </div>
      )
    },
    {
      title: "How old are you?",
      description: "Your age helps us calculate your metabolism and safe exercise intensity.",
      component: (
        <div className="space-y-8 text-center bg-white/5 p-8 rounded-[2rem] border border-white/10">
            <div className="flex justify-center mb-4">
                <Calendar className="w-12 h-12 text-purple-400" />
            </div>
            <div className="text-7xl font-bold bg-gradient-to-tr from-cyan-400 to-purple-500 bg-clip-text text-transparent italic">
                {formData.age}
            </div>
            <input
                type="range"
                min="13"
                max="100"
                className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-cyan-400"
                value={formData.age}
                onChange={(e) => updateData('age', parseInt(e.target.value))}
            />
        </div>
      )
    },
    {
        title: "Select Gender",
        description: "This helps us get your nutrition targets exactly right.",
        component: (
            <div className="grid grid-cols-2 gap-4">
                {(['male', 'female'] as Gender[]).map(g => (
                    <button
                        key={g}
                        onClick={() => updateData('gender', g)}
                        className={cn(
                            "py-10 rounded-[2.5rem] border-2 transition-all flex flex-col items-center gap-4 group",
                            formData.gender === g 
                                ? "bg-white border-transparent shadow-xl shadow-cyan-500/10 text-slate-900" 
                                : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                        )}
                    >
                        <div className={cn(
                            "w-16 h-16 rounded-3xl flex items-center justify-center transition-all",
                            formData.gender === g ? "bg-slate-100" : "bg-white/5"
                        )}>
                            <User className={cn("w-8 h-8", formData.gender === g ? "text-cyan-500" : "text-slate-600")} />
                        </div>
                        <span className="text-lg font-black uppercase italic tracking-tighter">{g}</span>
                    </button>
                ))}
            </div>
        )
    },
    {
        title: "Your Body Details",
        description: "Your height and weight help us calculate exactly what your body needs to thrive.",
        component: (
            <div className="space-y-6">
                <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10 space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Ruler className="w-5 h-5 text-cyan-400" />
                            <label className="text-[10px] uppercase tracking-wider text-slate-500 font-black">My Height</label>
                        </div>
                        <span className="text-2xl font-black italic">{formData.height} cm</span>
                    </div>
                    <input
                        type="range"
                        min="100"
                        max="250"
                        className="w-full h-1.5 accent-cyan-400"
                        value={formData.height}
                        onChange={(e) => updateData('height', parseInt(e.target.value))}
                    />
                </div>
                <div className="p-6 bg-white/5 rounded-[2rem] border border-white/10 space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Weight className="w-5 h-5 text-purple-400" />
                            <label className="text-[10px] uppercase tracking-wider text-slate-500 font-black">My Weight</label>
                        </div>
                        <span className="text-2xl font-black italic">{formData.weight} kg</span>
                    </div>
                    <input
                        type="range"
                        min="30"
                        max="200"
                        className="w-full h-1.5 accent-purple-400"
                        value={formData.weight}
                        onChange={(e) => updateData('weight', parseInt(e.target.value))}
                    />
                </div>
            </div>
        )
    },
    {
        title: "Daily Movement",
        description: "Select the option that best describes your typical day.",
        component: (
            <div className="grid gap-3">
                {[
                  { 
                    id: 'sedentary', 
                    label: "Mostly Sitting", 
                    desc: "Student, desk job, or gaming. Not much exercise.",
                    icon: <Armchair className="w-6 h-6" />
                  },
                  { 
                    id: 'lightly_active', 
                    label: "Light Activity", 
                    desc: "Regular walks, housework, or being on your feet.",
                    icon: <Footprints className="w-6 h-6" />
                  },
                  { 
                    id: 'moderately_active', 
                    label: "Regular Exercise", 
                    desc: "Gym, sports, or workouts 3–5 days every week.",
                    icon: <Dumbbell className="w-6 h-6" />
                  },
                  { 
                    id: 'very_active', 
                    label: "Very Active", 
                    desc: "Heavy training, daily sports, or physical labor.",
                    icon: <Activity className="w-6 h-6" />
                  }
                ].map(opt => (
                    <button
                        key={opt.id}
                        onClick={() => updateData('activityLevel', opt.id as ActivityLevel)}
                        className={cn(
                            "w-full p-5 rounded-[2rem] border-2 text-left transition-all flex items-center gap-4 relative overflow-hidden group",
                            formData.activityLevel === opt.id
                                ? "bg-white border-transparent text-slate-900 shadow-xl shadow-cyan-500/10"
                                : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                        )}
                    >
                        <div className={cn(
                            "w-14 h-14 rounded-2xl flex items-center justify-center transition-all",
                            formData.activityLevel === opt.id ? "bg-slate-100 text-cyan-500" : "bg-white/5 text-slate-600"
                        )}>
                            {opt.icon}
                        </div>
                        <div className="flex-1">
                            <span className="text-lg font-black italic tracking-tighter block leading-none">
                                {opt.label}
                            </span>
                            <span className={cn(
                                "text-[10px] font-bold mt-1 block leading-tight",
                                formData.activityLevel === opt.id ? "text-slate-500" : "text-slate-600"
                            )}>
                                {opt.desc}
                            </span>
                        </div>
                        {formData.activityLevel === opt.id && (
                          <div className="w-6 h-6 rounded-full bg-cyan-500 flex items-center justify-center text-white shadow-lg">
                            <Check className="w-3.5 h-3.5" />
                          </div>
                        )}
                    </button>
                ))}
            </div>
        )
    },
    {
        title: "Your Fitness Goal",
        description: "Choose where you want to go. We'll build the path for you.",
        component: (
            <div className="grid grid-cols-1 gap-3">
                {[
                    { id: 'lose', label: 'Lose Weight', desc: 'Focus on fat loss and toning' },
                    { id: 'gain', label: 'Build Muscle', desc: 'High protein and strength focus' },
                    { id: 'maintain', label: 'Stay Healthy', desc: 'Maintain current shape and energy' },
                    { id: 'stamina', label: 'Stamina Boost', desc: 'Run faster and play longer' },
                    { id: 'height', label: 'Posture & Height', desc: 'Vertical focus and bone health' }
                ].map(g => (
                    <button
                        key={g.id}
                        onClick={() => toggleGoal(g.id as Goal)}
                        className={cn(
                            "w-full p-6 rounded-[2rem] border-2 text-left transition-all relative overflow-hidden",
                            formData.goals?.includes(g.id as Goal)
                                ? "bg-indigo-600 border-transparent text-white shadow-xl shadow-indigo-500/20"
                                : "bg-white/5 border-white/10 text-slate-400"
                        )}
                    >
                        <div className="flex items-center justify-between">
                            <div>
                                <span className="text-lg font-black italic tracking-tight block leading-none">
                                    {g.label}
                                </span>
                                <span className={cn(
                                    "text-[10px] font-bold mt-1 block opacity-60",
                                    formData.goals?.includes(g.id as Goal) ? "text-white" : "text-slate-500"
                                )}>
                                    {g.desc}
                                </span>
                            </div>
                            {formData.goals?.includes(g.id as Goal) && <Check className="w-5 h-5" />}
                        </div>
                    </button>
                ))}
            </div>
        )
    },
    {
        title: "Supplement Plan",
        description: "Optional boost for your performance. Only relevant cards will show on your dash.",
        component: (
            <div className="grid grid-cols-1 gap-3">
                {[
                    { id: 'creatine', label: 'Creatine', desc: 'For strength and explosive power', icon: <Pill className="w-5 h-5 text-cyan-400" /> },
                    { id: 'protein', label: 'Whey Protein', desc: 'For muscle repair and recovery', icon: <Zap className="w-5 h-5 text-purple-400" /> },
                    { id: 'both', label: 'Creatine & Protein', desc: 'Complete daily performance stack', icon: <Sparkles className="w-5 h-5 text-amber-400" /> },
                    { id: 'none', label: 'None', desc: 'Keep it natural with whole food', icon: <X className="w-5 h-5 text-slate-500" /> }
                ].map(opt => (
                    <button
                        key={opt.id}
                        onClick={() => updateData('supplementSelection', opt.id as SupplementSelection)}
                        className={cn(
                            "w-full p-5 rounded-[2rem] border-2 text-left transition-all relative overflow-hidden group",
                            formData.supplementSelection === opt.id
                                ? "bg-white border-transparent text-slate-900 shadow-xl shadow-cyan-500/10"
                                : "bg-white/5 border-white/10 text-slate-400 hover:bg-white/10"
                        )}
                    >
                        <div className="flex items-center gap-4 relative z-10">
                            <div className={cn(
                                "w-12 h-12 rounded-2xl flex items-center justify-center transition-all",
                                formData.supplementSelection === opt.id ? "bg-slate-100" : "bg-white/5 border border-white/10"
                            )}>
                                {opt.icon}
                            </div>
                            <div className="flex-1">
                                <span className="text-lg font-black italic tracking-tight block leading-none">
                                    {opt.label}
                                </span>
                                <span className={cn(
                                    "text-[10px] font-bold mt-1 block leading-tight",
                                    formData.supplementSelection === opt.id ? "text-slate-500" : "text-slate-600"
                                )}>
                                    {opt.desc}
                                </span>
                            </div>
                            {formData.supplementSelection === opt.id && (
                                <div className="w-6 h-6 rounded-full bg-cyan-500 flex items-center justify-center text-white shadow-lg">
                                    <Check className="w-3.5 h-3.5" />
                                </div>
                            )}
                        </div>
                    </button>
                ))}
            </div>
        )
    }
  ];

  return (
    <div className="fixed inset-0 bg-[#05050C] text-white flex flex-col p-6 overflow-hidden font-sans">
        {/* Background blobs */}
        <div className="absolute top-[-5%] left-[-5%] w-[40%] h-[40%] bg-cyan-600/10 blur-[100px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-600/10 blur-[120px] pointer-events-none" />

        <div className="flex-1 flex flex-col max-w-md mx-auto w-full relative z-10 overflow-y-auto no-scrollbar pb-32 pt-12">
            <div className="mb-10">
                <div className="flex items-center gap-2 mb-4">
                    {Array.from({ length: 7 }).map((_, i) => (
                        <div 
                            key={i} 
                            className={cn(
                                "flex-1 h-1 rounded-full transition-all duration-500",
                                i + 1 <= step ? "bg-gradient-to-r from-cyan-400 to-purple-500" : "bg-white/10"
                            )} 
                        />
                    ))}
                </div>
                <span className="text-[10px] uppercase tracking-[0.3em] font-black text-slate-600">
                    Step {step} of 7
                </span>
                <AnimatePresence mode="wait">
                    <motion.h1
                        key={step}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="text-4xl font-black mt-2 leading-tight italic tracking-tighter"
                    >
                        {steps[step - 1].title}
                    </motion.h1>
                </AnimatePresence>
            </div>

            <div className="flex-1">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={step}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 1.05 }}
                        transition={{ type: 'spring', damping: 20 }}
                    >
                        {steps[step-1].component}
                    </motion.div>
                </AnimatePresence>
            </div>
        </div>

        {/* Global Navigation Bar - Fixed at bottom with safe area */}
        <div className="fixed bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-[#05050C] via-[#05050C]/90 to-transparent pt-12 pb-8 z-50">
            <div className="max-w-md mx-auto flex gap-4">
                {step > 1 && (
                    <button
                        onClick={prevStep}
                        className="p-5 rounded-[2rem] bg-white/5 border border-white/10 text-white hover:bg-white/10 transition-all font-bold"
                    >
                        <ChevronLeft className="w-6 h-6" />
                    </button>
                )}
                {step < 7 ? (
                    <button
                        onClick={nextStep}
                        disabled={step === 1 && !formData.name}
                        className="flex-1 p-5 rounded-[2rem] bg-gradient-to-r from-cyan-500 to-purple-600 text-white font-bold flex items-center justify-center gap-3 shadow-xl shadow-cyan-500/20 disabled:opacity-50 disabled:grayscale transition-all active:scale-95"
                    >
                        Next Step <ChevronRight className="w-6 h-6" />
                    </button>
                ) : (
                    <button
                        onClick={handleFinish}
                        disabled={isCalculating}
                        className="flex-1 p-5 rounded-[2rem] bg-gradient-to-r from-emerald-400 to-cyan-500 text-white font-bold flex items-center justify-center gap-3 shadow-xl shadow-emerald-500/20 transition-all active:scale-95 disabled:opacity-70"
                    >
                        {isCalculating ? (
                            <><Loader2 className="w-6 h-6 animate-spin" /> AI is Calculating...</>
                        ) : (
                            <><Check className="w-6 h-6" /> Start Your Journey</>
                        )}
                    </button>
                )}
            </div>
        </div>
    </div>
  );
}
