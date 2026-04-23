import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, FoodEntry, WaterEntry, SupplementEntry } from '../../types';
import { Plus, Droplets, Flame, Utensils, Zap, Search, Loader2, X, Check, Droplet, ArrowRight, Pill, FlaskConical, Pencil, Sun, Shield, ChevronDown, ChevronUp, Info } from 'lucide-react';
import { cn } from '../../lib/utils';
import { askNutritionAssistant, analyzeSupplementNutrition } from '../../lib/ai';
import { useFirebase } from '../../lib/FirebaseContext';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../../lib/firebase';

interface DashboardProps {
  profile: UserProfile;
  foodEntries: FoodEntry[];
  waterEntries: WaterEntry[];
  supplementEntries: SupplementEntry[];
  onAddFood: (food: Omit<FoodEntry, 'id'>) => Promise<void>;
  onAddWater: (water: Omit<WaterEntry, 'id'>) => Promise<void>;
  onAddSupplement: (entry: Omit<SupplementEntry, 'id'>) => Promise<void>;
  onUpdateProfile: (p: Partial<UserProfile>) => Promise<void>;
}

interface StagedFood {
  id: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  vitaminD: number;
  calcium: number;
  zinc: number;
  isLogged?: boolean;
}

export default function Dashboard({ 
  profile, 
  foodEntries, 
  waterEntries, 
  supplementEntries,
  onAddFood, 
  onAddWater,
  onAddSupplement,
  onUpdateProfile
}: DashboardProps) {
  const { addStagedFood, deleteStagedFood, user } = useFirebase();
  const [foodInput, setFoodInput] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [stagedFoods, setStagedFoods] = useState<StagedFood[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'users', user.uid, 'stagedFoods'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const foods = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as StagedFood[];
      setStagedFoods(foods);
    });
    return () => unsubscribe();
  }, [user]);

  const todayEntries = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return foodEntries.filter(e => {
      const ts = e.timestamp;
      const dateStr = (ts && typeof ts === 'object' && 'toDate' in ts) 
        ? ts.toDate().toISOString().split('T')[0]
        : (typeof ts === 'string' ? ts.split('T')[0] : '');
      return dateStr === today;
    });
  }, [foodEntries]);

  const totals = useMemo(() => {
    return todayEntries.reduce((acc, e) => ({
      calories: acc.calories + (e.calories || 0),
      protein: acc.protein + (e.protein || 0),
      carbs: acc.carbs + (e.carbs || 0),
      fat: acc.fat + (e.fat || 0),
      vitaminD: acc.vitaminD + (e.vitaminD || 0),
      calcium: acc.calcium + (e.calcium || 0),
      zinc: acc.zinc + (e.zinc || 0)
    }), {
      calories: 0,
      protein: 0,
      carbs: 0,
      fat: 0,
      vitaminD: 0,
      calcium: 0,
      zinc: 0
    });
  }, [todayEntries]);

  const caloriesConsumed = totals.calories;

  const waterToday = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return waterEntries.filter(e => {
      const ts = e.timestamp;
      const dateStr = (ts && typeof ts === 'object' && 'toDate' in ts) 
        ? ts.toDate().toISOString().split('T')[0]
        : (typeof ts === 'string' ? ts.split('T')[0] : '');
      return dateStr === today;
    }).reduce((sum, e) => sum + e.amount, 0);
  }, [waterEntries]);

  const supplementTotals = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todaySupps = supplementEntries.filter(e => {
        const ts = e.timestamp;
        const dateStr = (ts && typeof ts === 'object' && 'toDate' in ts) 
          ? (ts as any).toDate().toISOString().split('T')[0]
          : (typeof ts === 'string' ? ts.split('T')[0] : '');
        return dateStr === today;
    });

    return todaySupps.reduce((acc, entry) => {
      const name = entry.name.toLowerCase();
      acc[name] = (acc[name] || 0) + entry.amount;
      return acc;
    }, {} as Record<string, number>);
  }, [supplementEntries]);

  const [editingSupp, setEditingSupp] = useState<string | null>(null);
  const [suppValue, setSuppValue] = useState('');
  const [isEditingWater, setIsEditingWater] = useState(false);
  const [waterValue, setWaterValue] = useState('');

  const startEditing = (name: string, current: number) => {
    setEditingSupp(name);
    setSuppValue(current.toString());
  };

  const saveSuppSize = async () => {
    const val = parseFloat(suppValue);
    if (!isNaN(val) && val > 0 && editingSupp) {
      const newDosages = { ...(profile.supplementDosages || {}), [editingSupp]: val };
      await onUpdateProfile({ supplementDosages: newDosages });
    }
    setEditingSupp(null);
  };

  const saveWaterCupSize = async () => {
    const val = parseInt(waterValue);
    if (!isNaN(val) && val > 0) {
      await onUpdateProfile({ waterCupSize: val });
    }
    setIsEditingWater(false);
  };

  const getDoseSize = (name: string) => {
    if (profile.supplementDosages?.[name]) return profile.supplementDosages[name];
    const lower = name.toLowerCase();
    if (lower.includes('creatine')) return 5;
    if (lower.includes('protein')) return 25;
    return 5; // default
  };

  const handleAIAnalysis = async () => {
    if (!foodInput.trim()) return;
    setIsAnalyzing(true);
    console.log("Analyzing food input:", foodInput); // Debug log
    
    try {
      const result = await askNutritionAssistant(`Analyze this food for calorie and macro logging: ${foodInput}`);
      console.log("AI Response received:", result); // Debug log
      
      if (result) {
        // Add to staged foods as requested, NOT directly to totals
        await addStagedFood({
          name: result.mealName || foodInput,
          calories: result.calories,
          protein: result.protein,
          carbs: result.carbs,
          fat: result.fats || result.fat,
          vitaminD: result.vitaminD || 0,
          calcium: result.calcium || 0,
          zinc: result.zinc || 0,
          createdAt: new Date().toISOString()
        });
        
        setFoodInput('');
      } else {
        throw new Error("No data received from AI");
      }
    } catch (error: any) {
      console.error("AI Analysis failed:", error);
      alert("Food Log Error: " + (error?.message || "Check your internet or API key and try again."));
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleLogFood = async (food: StagedFood) => {
    await onAddFood({
      name: food.name,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
      vitaminD: food.vitaminD,
      calcium: food.calcium,
      zinc: food.zinc,
      timestamp: new Date().toISOString()
    });
    await deleteStagedFood(food.id);
  };

  const removeStagedFood = async (id: string) => {
    await deleteStagedFood(id);
  };

  const [isLoggingSupp, setIsLoggingSupp] = useState<string | null>(null);
  const handleLogSupplement = async (name: string) => {
    const amount = getDoseSize(name);
    setIsLoggingSupp(name);
    try {
      await onAddSupplement({ 
        name, 
        amount, 
        timestamp: new Date().toISOString() 
      });

      // AI Analysis for macros/calories
      const nutrition = await analyzeSupplementNutrition(name, amount);
      if (nutrition && (nutrition.calories > 0 || nutrition.protein > 0)) {
        await onAddFood({
          name: `${name} (${amount}g)`,
          calories: nutrition.calories,
          protein: nutrition.protein,
          carbs: nutrition.carbs,
          fat: nutrition.fat,
          vitaminD: nutrition.vitaminD || 0,
          calcium: nutrition.calcium || 0,
          zinc: nutrition.zinc || 0,
          timestamp: new Date().toISOString()
        });
      }

      // Handle water adjustment if needed
      if (nutrition.waterAdjustment > 0) {
        await onAddWater({
          amount: nutrition.waterAdjustment,
          timestamp: new Date().toISOString()
        });
      }
    } catch (err) {
      console.error("Supp Log Error:", err);
    } finally {
      setIsLoggingSupp(null);
    }
  };

  const caloriesRemaining = Math.max(0, profile.dailyCalorieGoal - caloriesConsumed);
  const progressPercent = Math.min(100, (caloriesConsumed / profile.dailyCalorieGoal) * 100);

  const protein = todayEntries.reduce((sum, e) => sum + e.protein, 0);
  const carbs = todayEntries.reduce((sum, e) => sum + e.carbs, 0);
  const fat = todayEntries.reduce((sum, e) => sum + e.fat, 0);

  // Use AI-calculated targets from profile
  const proteinTarget = profile.proteinTarget || 120;
  const carbsTarget = profile.carbsTarget || 200;
  const fatTarget = profile.fatTarget || 60;
  const waterTarget = profile.waterTarget || 2.5; 

  return (
    <div className="p-6 pt-12 space-y-8 pb-32 no-scrollbar">
        {/* Header */}
        <div className="flex justify-between items-center px-2">
            <div className="space-y-1">
                <p className="text-[10px] text-slate-500 font-black uppercase tracking-[3px]">Stats Overview</p>
                <h2 className="text-3xl font-black italic tracking-tighter">My Day</h2>
            </div>
            <div className="w-12 h-12 rounded-[1.2rem] bg-gradient-to-tr from-cyan-500 to-purple-600 p-[2px] shadow-xl shadow-cyan-500/10 rotate-3">
                <div className="w-full h-full bg-[#0c0c1e] rounded-[1.1rem] flex items-center justify-center text-xl font-black italic">
                    {profile.name[0]?.toUpperCase() || 'U'}
                </div>
            </div>
        </div>

        {/* Calorie Ring Section */}
        <div className="relative flex justify-center py-4 translate-z-0">
            <div className="relative w-[240px] h-[240px] flex items-center justify-center">
                {/* Simplified Frosted UI Core */}
                <div className="glass-card rounded-full border border-white/5 shadow-2xl overflow-hidden" />
                
                <svg className="absolute w-full h-full transform -rotate-90">
                    <circle
                        cx="120"
                        cy="120"
                        r="100"
                        stroke="rgba(255, 255, 255, 0.03)"
                        strokeWidth="10"
                        fill="transparent"
                    />
                    <motion.circle
                        cx="120"
                        cy="120"
                        r="100"
                        stroke="url(#grad1)"
                        strokeWidth="10"
                        strokeDasharray={2 * Math.PI * 100}
                        initial={{ strokeDashoffset: 2 * Math.PI * 100 }}
                        animate={{ strokeDashoffset: 2 * Math.PI * 100 * (1 - progressPercent / 100) }}
                        strokeLinecap="round"
                        fill="transparent"
                        transition={{ duration: 2, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <defs>
                        <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                            <stop offset="0%" stopColor="#22d3ee" />
                            <stop offset="100%" stopColor="#a855f7" />
                        </linearGradient>
                    </defs>
                </svg>
                <div className="absolute flex flex-col items-center justify-center text-center space-y-1">
                    <motion.div 
                      key={caloriesRemaining}
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="flex flex-col items-center"
                    >
                      <span className="text-4xl font-black italic tracking-tighter">
                        {caloriesRemaining.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-[3px] mt-1">kcal remaining</span>
                    </motion.div>
                </div>
            </div>
        </div>

        {/* Top Nutrition Section - Macros & Micros */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 px-2">
            {[
                { label: 'Protein', value: totals.protein, color: '#6366f1', target: profile.proteinTarget || 120, unit: 'g', icon: <Zap className="w-3 h-3" /> },
                { label: 'Carbs', value: totals.carbs, color: '#06b6d4', target: profile.carbsTarget || 200, unit: 'g', icon: <Utensils className="w-3 h-3" /> },
                { label: 'Fats', value: totals.fat, color: '#f43f5e', target: profile.fatTarget || 60, unit: 'g', icon: <Droplet className="w-3 h-3" /> },
                { label: 'Vitamin D', value: totals.vitaminD, color: '#fbbf24', target: profile.vitaminDTarget || 0.015, unit: 'mg', icon: <Sun className="w-3 h-3" /> },
                { label: 'Calcium', value: totals.calcium, color: '#cbd5e1', target: profile.calciumTarget || 1000, unit: 'mg', icon: <Info className="w-3 h-3" /> },
                { label: 'Zinc', value: totals.zinc, color: '#94a3b8', target: profile.zincTarget || 11, unit: 'mg', icon: <Shield className="w-3 h-3" /> }
            ].map(nutrient => (
                <div key={nutrient.label} className="glass-card rounded-[1.5rem] p-4 flex flex-col border border-white/5 h-full relative overflow-hidden group">
                    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                    <div className="flex items-center gap-2 mb-2 relative z-10">
                        <div className="p-1.5 rounded-lg bg-white/5 text-slate-400 group-hover:text-white transition-colors">
                            {nutrient.icon}
                        </div>
                        <span className="text-[8px] text-slate-500 font-black uppercase tracking-widest">{nutrient.label}</span>
                    </div>
                    <div className="flex flex-col relative z-10">
                        <div className="text-[10px] font-black italic">{nutrient.value.toFixed(nutrient.unit === 'mg' && nutrient.value < 1 ? 3 : 1)}{nutrient.unit} / {nutrient.target}{nutrient.unit}</div>
                    </div>
                    <div className="mt-auto pt-2 relative z-10">
                        <div className="h-1 bg-white/5 rounded-full relative overflow-hidden">
                            <motion.div 
                                initial={{ width: 0 }}
                                animate={{ width: `${Math.min(100, (nutrient.value / nutrient.target) * 100)}%` }}
                                style={{ backgroundColor: nutrient.color }}
                                className="absolute top-0 left-0 h-full rounded-full shadow-[0_0_8px_rgba(255,255,255,0.1)]"
                            />
                        </div>
                    </div>
                </div>
            ))}
        </div>

        {/* Supplement Cards (Dynamic) */}
        {(profile.detectedSupplements || []).length > 0 && (
            <div className="space-y-4 px-2">
                <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[3px]">Smart Supplements</h3>
                <div className="grid grid-cols-2 gap-4">
                    {(profile.detectedSupplements || []).map(suppName => {
                        const amount = getDoseSize(suppName);
                        const progress = supplementTotals[suppName.toLowerCase()] || 0;
                        const isEditing = editingSupp === suppName;
                        const isLogging = isLoggingSupp === suppName;

                        return (
                            <div key={suppName} className="rounded-[2.5rem] p-6 relative overflow-hidden group shadow-2xl bg-[#111118] border border-white/5 flex flex-col items-center text-center">
                                {/* Solid background gradient layer only - no glassmorphism bleed */}
                                <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] to-transparent pointer-events-none" />
                                
                                <div className="relative z-10 w-full flex flex-col items-center">
                                    {suppName.toLowerCase().includes('creatine') ? (
                                        <FlaskConical className="w-8 h-8 text-cyan-400/50 mb-3" />
                                    ) : suppName.toLowerCase().includes('protein') ? (
                                        <Zap className="w-8 h-8 text-purple-400/50 mb-3" />
                                    ) : (
                                        <Pill className="w-8 h-8 text-emerald-400/50 mb-3" />
                                    )}
                                    
                                    <h4 className="text-base font-black italic tracking-tight capitalize">{suppName}</h4>
                                    <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mb-4">
                                        {progress}g Today
                                    </p>

                                    {isEditing ? (
                                        <div className="flex flex-col gap-2 w-full mb-4">
                                            <input 
                                               autoFocus
                                               type="number"
                                               value={suppValue}
                                               onChange={(e) => setSuppValue(e.target.value)}
                                               className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-sm font-bold outline-none text-white text-center"
                                               placeholder="Grams"
                                            />
                                            <div className="flex gap-2">
                                                <button 
                                                    onClick={saveSuppSize} 
                                                    className="flex-1 py-2 bg-emerald-500 rounded-xl text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg active:scale-95"
                                                >
                                                    <Check className="w-3 h-3" /> Save
                                                </button>
                                                <button 
                                                    onClick={() => setEditingSupp(null)} 
                                                    className="p-2 bg-white/5 rounded-xl text-slate-400"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <button 
                                          onClick={() => startEditing(suppName, amount)}
                                          className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-all mb-6 bg-white/5 px-4 py-2 rounded-full"
                                        >
                                          <Pencil className="w-3 h-3" /> Edit Dose
                                        </button>
                                    )}

                                    {!isEditing && (
                                        <button 
                                            disabled={isLogging}
                                            onClick={() => handleLogSupplement(suppName)}
                                            className={cn(
                                              "w-full py-4 rounded-2xl font-black text-xs uppercase tracking-[2px] transition-all active:scale-95 flex items-center justify-center gap-2",
                                              suppName.toLowerCase().includes('creatine') 
                                                ? "bg-cyan-500 text-white shadow-[0_0_20px_rgba(34,211,238,0.2)]" 
                                                : suppName.toLowerCase().includes('protein')
                                                ? "bg-purple-500 text-white shadow-[0_0_20px_rgba(168,85,247,0.2)]"
                                                : "bg-emerald-500 text-white shadow-[0_0_20px_rgba(16,185,129,0.2)]"
                                            )}
                                        >
                                            {isLogging ? (
                                              <Loader2 className="w-4 h-4 animate-spin" />
                                            ) : (
                                              `+ Add ${amount}g`
                                            )}
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        )}

        {/* AI Food Input Section */}
        <div className="space-y-4 px-2">
          <div className="flex items-center justify-between">
            <h3 className="text-[10px] font-black uppercase text-slate-500 tracking-[3px]">AI Food Logger</h3>
            <div className="flex items-center gap-1">
               <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
               <span className="text-[8px] font-black uppercase text-slate-600">FitAI Engine v3.0</span>
            </div>
          </div>
          
          <div className="relative group">
            <input 
              type="text" 
              value={foodInput}
              onChange={(e) => setFoodInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAIAnalysis()}
              placeholder="e.g. 2 roti, butter paneer, 1 egg"
              className="w-full bg-white/5 border border-white/5 rounded-[2rem] py-5 px-6 text-sm placeholder:text-slate-600 focus:bg-white/10 focus:border-indigo-500/50 outline-none transition-all pr-16 font-bold"
            />
            <button 
              onClick={handleAIAnalysis}
              disabled={isAnalyzing || !foodInput}
              className="absolute right-2 top-2 bottom-2 w-12 rounded-[1.5rem] bg-indigo-500 flex items-center justify-center text-white shadow-lg active:scale-90 transition-all disabled:opacity-50"
            >
              {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Plus className="w-5 h-5" />}
            </button>
          </div>

          {/* Staged Food List */}
          <div className="min-h-[100px] max-h-[300px] overflow-y-auto pr-2 no-scrollbar space-y-3">
             <AnimatePresence mode="popLayout">
                {/* Recent Logged Foods (Today's Entries) */}
                {todayEntries.map((food) => (
                  <motion.div 
                    key={food.id}
                    layout
                    initial={{ opacity: 0, x: -20, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="glass-card rounded-[1.8rem] p-4 border border-emerald-500/10 flex flex-col gap-4 group bg-emerald-500/5"
                  >
                    <div className="flex items-center gap-4 w-full">
                      <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">
                         <Check className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0" onClick={() => setExpandedId(expandedId === food.id ? null : food.id)}>
                        <h4 className="text-sm font-black italic tracking-tight truncate">{food.name}</h4>
                        <p className="text-[10px] text-slate-500 font-black uppercase tracking-wider">
                           {food.calories} Cal
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setExpandedId(expandedId === food.id ? null : food.id)}
                          className="w-8 h-8 rounded-full bg-white/5 text-slate-500 flex items-center justify-center"
                        >
                          {expandedId === food.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                        <div className="text-[8px] font-black uppercase text-slate-600 bg-white/5 px-2 py-1 rounded-md">
                           Logged
                        </div>
                      </div>
                    </div>

                    <AnimatePresence>
                      {expandedId === food.id && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/5 mt-2">
                            {[
                                { label: 'Protein', value: food.protein, unit: 'g', icon: <Zap className="w-3 h-3 text-indigo-400" /> },
                                { label: 'Carbs', value: food.carbs, unit: 'g', icon: <Utensils className="w-3 h-3 text-cyan-400" /> },
                                { label: 'Fats', value: food.fat, unit: 'g', icon: <Droplet className="w-3 h-3 text-rose-400" /> },
                                { label: 'Vitamin D', value: food.vitaminD, unit: 'mg', icon: <Sun className="w-3 h-3 text-amber-400" /> },
                                { label: 'Calcium', value: food.calcium, unit: 'mg', icon: <Info className="w-3 h-3 text-slate-300" /> },
                                { label: 'Zinc', value: food.zinc, unit: 'mg', icon: <Shield className="w-3 h-3 text-slate-400" /> }
                            ].map(item => (
                              <div key={item.label} className="flex flex-col p-2 bg-white/5 rounded-2xl border border-white/5">
                                <div className="flex items-center gap-1.5 mb-1">
                                  {item.icon}
                                  <span className="text-[8px] font-black uppercase text-slate-500">{item.label}</span>
                                </div>
                                <div className="text-xs font-black italic">{(item.value || 0).toFixed(item.unit === 'mg' && item.value < 1 ? 3 : 1)}{item.unit}</div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}

                {/* Staged Foods (Remaining suggestions) */}
                {stagedFoods.map((food) => (
                  <motion.div 
                    key={food.id}
                    layout
                    initial={{ opacity: 0, x: -20, scale: 0.9 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className={cn(
                      "glass-card rounded-[1.8rem] p-4 border border-white/5 flex flex-col gap-4 group",
                      food.isLogged ? "opacity-40 grayscale" : ""
                    )}
                  >
                    <div className="flex items-center gap-4 w-full">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center text-indigo-400 font-bold group-hover:scale-110 transition-transform">
                         <Utensils className="w-5 h-5" />
                      </div>
                      <div className="flex-1 min-w-0" onClick={() => setExpandedId(expandedId === food.id ? null : food.id)}>
                        <h4 className="text-sm font-black italic tracking-tight truncate">{food.name}</h4>
                        <p className="text-[10px] text-slate-500 font-black uppercase tracking-wider">
                           {food.calories} Cal
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          onClick={() => setExpandedId(expandedId === food.id ? null : food.id)}
                          className="w-8 h-8 rounded-full bg-white/5 text-slate-500 flex items-center justify-center"
                        >
                          {expandedId === food.id ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                        </button>
                         {!food.isLogged && (
                           <>
                              <button 
                                onClick={() => handleLogFood(food)}
                                className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center hover:bg-emerald-500 hover:text-white transition-all active:scale-90 shadow-lg shadow-emerald-500/10"
                              >
                                <Plus className="w-5 h-5" />
                              </button>
                              <button 
                                onClick={() => removeStagedFood(food.id)}
                                className="w-9 h-9 rounded-xl bg-white/5 text-slate-600 flex items-center justify-center hover:bg-pink-500/10 hover:text-pink-500 transition-all active:scale-90"
                              >
                                <X className="w-4 h-4" />
                              </button>
                           </>
                         )}
                         {food.isLogged && (
                           <div className="w-9 h-9 rounded-xl bg-emerald-500 flex items-center justify-center text-white">
                              <Check className="w-4 h-4" />
                           </div>
                         )}
                      </div>
                    </div>

                    <AnimatePresence>
                      {expandedId === food.id && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-white/5 mt-2">
                            {[
                                { label: 'Protein', value: food.protein, unit: 'g', icon: <Zap className="w-3 h-3 text-indigo-400" /> },
                                { label: 'Carbs', value: food.carbs, unit: 'g', icon: <Utensils className="w-3 h-3 text-cyan-400" /> },
                                { label: 'Fats', value: food.fat, unit: 'g', icon: <Droplet className="w-3 h-3 text-rose-400" /> },
                                { label: 'Vitamin D', value: food.vitaminD, unit: 'mg', icon: <Sun className="w-3 h-3 text-amber-400" /> },
                                { label: 'Calcium', value: food.calcium, unit: 'mg', icon: <Info className="w-3 h-3 text-slate-300" /> },
                                { label: 'Zinc', value: food.zinc, unit: 'mg', icon: <Shield className="w-3 h-3 text-slate-400" /> }
                            ].map(item => (
                              <div key={item.label} className="flex flex-col p-2 bg-white/5 rounded-2xl border border-white/5">
                                <div className="flex items-center gap-1.5 mb-1">
                                  {item.icon}
                                  <span className="text-[8px] font-black uppercase text-slate-500">{item.label}</span>
                                </div>
                                <div className="text-xs font-black italic">{item.value?.toFixed(item.unit === 'mg' && item.value < 1 ? 3 : 1)}{item.unit}</div>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                ))}
                {stagedFoods.length === 0 && !isAnalyzing && (
                   <div className="py-12 text-center space-y-3 opacity-20 group">
                      <Search className="w-10 h-10 mx-auto text-slate-500 group-hover:scale-110 transition-transform" />
                      <p className="text-[10px] font-black uppercase tracking-[4px]">Nothing staged for log</p>
                   </div>
                )}
             </AnimatePresence>
          </div>
        </div>

        {/* Hydration Card Enhancement */}
        <div className="glass-card rounded-[2.5rem] p-6 mx-2 border border-white/5 relative overflow-hidden group shadow-xl bg-gradient-to-br from-[#0c0c1e] to-[#050510]">
            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent pointer-events-none" />
            
            <div className="flex justify-between items-start mb-6">
                <div className="space-y-1 relative">
                    <div className="flex items-center gap-2">
                        <Droplet className="w-5 h-5 text-blue-400 fill-blue-400" />
                        <h3 className="text-xl font-black italic tracking-tighter text-white">Daily Hydration</h3>
                    </div>
                    <p className="text-[10px] text-slate-500 font-black uppercase tracking-[2px]">
                      {(waterToday / 1000).toFixed(1)}L / {waterTarget.toFixed(1)}L Goal
                    </p>
                </div>
                {isEditingWater ? (
                    <div className="flex items-center gap-2 bg-white/5 p-1 rounded-xl border border-white/10 relative z-20">
                        <input 
                            autoFocus
                            type="number"
                            value={waterValue}
                            onChange={(e) => setWaterValue(e.target.value)}
                            className="w-16 bg-transparent border-none text-xs font-black text-center text-white outline-none"
                            placeholder="ml"
                        />
                        <button onClick={saveWaterCupSize} className="p-1.5 bg-emerald-500 rounded-lg text-white active:scale-90">
                            <Check className="w-3 h-3" />
                        </button>
                    </div>
                ) : (
                    <button 
                        onClick={() => {
                            setIsEditingWater(true);
                            setWaterValue((profile.waterCupSize || 250).toString());
                        }}
                        className="text-[8px] font-black uppercase tracking-widest text-slate-500 hover:text-white transition-all bg-white/5 px-3 py-1.5 rounded-full flex items-center gap-1.5 active:scale-95"
                    >
                        <Pencil className="w-3 h-3" /> {profile.waterCupSize || 250}ml Cup
                    </button>
                )}
            </div>

            <div className="space-y-6 relative">
                <div className="relative h-4 bg-white/5 rounded-full overflow-hidden border border-white/5 shadow-inner">
                    <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (waterToday / (waterTarget * 1000)) * 100)}%` }}
                        className="absolute h-full bg-gradient-to-r from-blue-600 to-cyan-400 shadow-[0_0_20px_rgba(37,99,235,0.4)]"
                        transition={{ duration: 1.5, ease: "easeOut" }}
                    />
                </div>

                <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                        <span className="text-2xl font-black italic text-white tracking-tighter">
                            {Math.max(0, (waterTarget * 1000 - waterToday) / 1000).toFixed(1)}L
                        </span>
                        <span className="text-[8px] text-slate-500 font-black uppercase tracking-widest">Remaining Today</span>
                    </div>
                    
                    <motion.button 
                        whileTap={{ scale: 0.9 }}
                        onClick={() => onAddWater({ amount: profile.waterCupSize || 250, timestamp: new Date().toISOString() })}
                        className="flex items-center gap-3 px-6 py-4 bg-blue-600 rounded-2xl text-white shadow-[0_10px_25px_-5px_rgba(37,99,235,0.4)] hover:bg-blue-500 transition-all font-black italic uppercase text-[10px] tracking-widest group"
                    >
                        <Droplets className="w-4 h-4 group-hover:scale-110 transition-transform" />
                        + {profile.waterCupSize || 250}ml
                    </motion.button>
                </div>
            </div>
        </div>
    </div>
  );
}
