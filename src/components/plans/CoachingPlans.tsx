import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile } from '../../types';
import { generateFitnessPlan } from '../../lib/gemini';
import { Sparkles, Utensils, Dumbbell, Loader2, Calendar, Heart, Zap, Flame, Info, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useFirebase } from '../../lib/FirebaseContext';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { db } from '../../lib/firebase';

interface CoachingPlansProps {
  profile: UserProfile;
}

export default function CoachingPlans({ profile }: CoachingPlansProps) {
  const { saveAIPlan, toggleFavoriteMeal, user, addFood } = useFirebase();
  const [plans, setPlans] = useState<any>(profile.aiPlan || null);
  const [loading, setLoading] = useState(false);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [expandedDay, setExpandedDay] = useState<number | null>(0);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'favorites'));
    const unsub = onSnapshot(q, (snap) => {
      setFavorites(snap.docs.map(doc => doc.id));
    });
    return () => unsub();
  }, [user]);

  const generateNewPlan = async () => {
    setLoading(true);
    const result = await generateFitnessPlan(profile);
    if (result) {
      setPlans(result);
      await saveAIPlan(result);
    }
    setLoading(false);
  };

  const isFavorite = (name: string) => favorites.includes(name.replace(/\//g, '_'));

  const handleFavorite = async (mealName: string, calories: number, type: string) => {
    await toggleFavoriteMeal({
      name: mealName,
      calories,
      mealType: type,
    });
  };

  const handleLogMeal = async (mealName: string, macros: any) => {
    await addFood({
      name: mealName,
      calories: Math.round(macros.calories / 3),
      protein: Math.round(macros.protein / 3),
      carbs: Math.round(macros.carbs / 3),
      fat: Math.round(macros.fat / 3),
      timestamp: new Date().toISOString()
    });
    alert('Meal logged to diary!');
  };

  return (
    <div className="p-6 pt-12 space-y-8 pb-32 no-scrollbar">
      <div className="flex justify-between items-center">
        <div className="space-y-1">
          <h2 className="text-3xl font-black">AI Coaching</h2>
          <p className="text-[10px] text-slate-500 font-black uppercase tracking-[3px]">Bespoke Fitness AI</p>
        </div>
        <button 
          onClick={generateNewPlan}
          disabled={loading}
          className="p-3 rounded-[1.2rem] bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 active:scale-95 transition-all disabled:opacity-50"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
        </button>
      </div>

      {!plans && !loading && (
        <div className="glass-card rounded-[3rem] py-20 px-8 text-center space-y-8 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-indigo-500/5 to-purple-500/5 -z-10" />
          <div className="w-24 h-24 bg-gradient-to-tr from-cyan-500 to-purple-600 rounded-[2rem] flex items-center justify-center mx-auto shadow-2xl shadow-cyan-500/20 rotate-3">
            <Sparkles className="w-12 h-12 text-white" />
          </div>
          <div className="space-y-3">
            <h3 className="text-2xl font-black italic tracking-tight">Your Coach is Ready</h3>
            <p className="text-slate-400 text-sm leading-relaxed">Let FitAI design a 100% data-driven meal and workout plan specifically for your {(profile.goals || []).join(' & ')} journey.</p>
          </div>
          <button 
            onClick={generateNewPlan}
            className="w-full py-5 rounded-[2rem] bg-white text-[#0c0c1e] font-black uppercase tracking-widest text-xs shadow-xl shadow-white/10 active:scale-95 transition-all"
          >
            Generate My DNA-Plan
          </button>
        </div>
      )}

      {loading && (
        <div className="text-center py-24 space-y-6">
           <div className="relative w-16 h-16 mx-auto">
              <div className="absolute top-0 left-0 w-full h-full border-4 border-indigo-500/20 rounded-full" />
              <div className="absolute top-0 left-0 w-full h-full border-4 border-t-indigo-500 rounded-full animate-spin" />
           </div>
           <div className="space-y-2">
              <p className="text-indigo-400 font-bold uppercase tracking-widest text-xs animate-pulse text-center">Constructing Biological Models...</p>
              <p className="text-slate-500 text-[10px] uppercase font-black tracking-widest">Optimizing Indian Macro-Ratios</p>
           </div>
        </div>
      )}

      {plans && !loading && (
        <div className="space-y-6">
          {(plans.mealPlan || []).map((day: any, i: number) => {
            const isExpanded = expandedDay === i;
            const macros = day.macros || { calories: 0, protein: 0, carbs: 0, fat: 0 };
            
            return (
              <div key={i} className={cn(
                "glass-card rounded-[2.5rem] border border-white/5 overflow-hidden transition-all duration-500 translate-z-0",
                isExpanded ? "ring-2 ring-indigo-500/20" : ""
              )}>
                <button 
                  onClick={() => setExpandedDay(isExpanded ? null : i)}
                  className="w-full p-6 flex items-center justify-between group"
                >
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "w-10 h-10 rounded-2xl flex items-center justify-center transition-colors",
                      isExpanded ? "bg-indigo-500/20 text-indigo-400" : "bg-white/5 text-slate-500"
                    )}>
                      <Calendar className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                       <h4 className="font-black italic text-lg">{day.day}</h4>
                       <div className="flex gap-2 mt-1">
                          <span className="text-[8px] font-black uppercase px-2 py-0.5 bg-indigo-500/10 text-indigo-400 rounded-full">{macros.calories} Kcal</span>
                          <span className="text-[8px] font-black uppercase px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded-full">{macros.protein}g Protein</span>
                       </div>
                    </div>
                  </div>
                  {isExpanded ? <ChevronUp className="w-5 h-5 text-slate-700" /> : <ChevronDown className="w-5 h-5 text-slate-700" />}
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="px-6 pb-6 space-y-6"
                    >
                      <div className="grid grid-cols-1 gap-4">
                        {[
                          { title: 'Breakfast', meal: day.breakfast, icon: Zap, color: 'text-amber-400' },
                          { title: 'Lunch', meal: day.lunch, icon: Utensils, color: 'text-cyan-400' },
                          { title: 'Dinner', meal: day.dinner, icon: Flame, color: 'text-orange-400' }
                        ].map((item, idx) => (
                          <div key={idx} className="bg-white/5 rounded-3xl p-5 border border-white/5 group hover:bg-white/10 transition-all">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                <item.icon className={cn("w-3 h-3", item.color)} />
                                <span className="text-[10px] text-slate-500 font-black uppercase tracking-widest">{item.title}</span>
                              </div>
                              <div className="flex gap-2">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleFavorite(item.meal, Math.round(macros.calories / 3), item.title);
                                  }}
                                  className={cn(
                                    "p-2 rounded-xl transition-all",
                                    isFavorite(item.meal) ? "bg-pink-500/20 text-pink-500" : "text-slate-700 hover:text-white"
                                  )}
                                >
                                  <Heart className={cn("w-4 h-4", isFavorite(item.meal) ? "fill-current" : "")} />
                                </button>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleLogMeal(item.meal, macros);
                                  }}
                                  className="p-2 rounded-xl text-indigo-400 hover:bg-indigo-500/10 transition-all"
                                >
                                  <Zap className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                            <p className="text-sm font-bold leading-relaxed">{item.meal}</p>
                           </div>
                        ))}
                      </div>

                      <div className="pt-6 border-t border-white/5 space-y-3">
                        <div className="flex items-center gap-2 text-[10px] text-slate-500 font-black uppercase tracking-widest">
                           <Info className="w-3 h-3" /> Micronutrient Density
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                           <div className="bg-white/5 rounded-2xl p-4 text-center">
                              <div className="text-sm font-black">{macros.protein}g</div>
                              <div className="text-[8px] opacity-40 uppercase font-black mt-1">Prot</div>
                              <div className="h-0.5 bg-indigo-500 w-full mt-2 rounded-full" />
                           </div>
                           <div className="bg-white/5 rounded-2xl p-4 text-center">
                              <div className="text-sm font-black">{macros.carbs}g</div>
                              <div className="text-[8px] opacity-40 uppercase font-black mt-1">Carb</div>
                              <div className="h-0.5 bg-cyan-500 w-full mt-2 rounded-full" />
                           </div>
                           <div className="bg-white/5 rounded-2xl p-4 text-center">
                              <div className="text-sm font-black">{macros.fat}g</div>
                              <div className="text-[8px] opacity-40 uppercase font-black mt-1">Fat</div>
                              <div className="h-0.5 bg-pink-500 w-full mt-2 rounded-full" />
                           </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      )}

      {plans && (
        <p className="text-center text-[10px] text-slate-600 font-black uppercase tracking-widest">
           Plan Updated: {profile.planUpdatedAt ? new Date(profile.planUpdatedAt).toLocaleDateString() : 'Just now'}
        </p>
      )}
    </div>
  );
}
