import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, WeightEntry } from '../../types';
import { User, Pencil, Flame, LogOut, Ruler, Weight, Activity, Check, X, Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useFirebase } from '../../lib/FirebaseContext';
import { calculateNutritionTargets } from '../../lib/gemini';

interface ProfileViewProps {
  profile: UserProfile;
  onUpdateProfile: (p: Partial<UserProfile>) => void;
}

export default function ProfileView({ profile, onUpdateProfile }: ProfileViewProps) {
  const { logout } = useFirebase();
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState(profile.name);
  
  const [isEditingMetrics, setIsEditingMetrics] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [metrics, setMetrics] = useState({
    weight: profile.weight,
    activityLevel: profile.activityLevel
  });

  const handleSaveName = async () => {
    if (newName.trim() && newName !== profile.name) {
      await onUpdateProfile({ name: newName.trim() });
    }
    setIsEditingName(false);
  };

  const handleUpdateMetrics = async () => {
    setIsUpdating(true);
    try {
      const updatedProfile = { ...profile, ...metrics };
      const targets = await calculateNutritionTargets(updatedProfile);
      
      await onUpdateProfile({
        ...metrics,
        dailyCalorieGoal: targets?.calories || profile.dailyCalorieGoal,
        proteinTarget: targets?.protein || profile.proteinTarget,
        carbsTarget: targets?.carbs || profile.carbsTarget,
        fatTarget: targets?.fat || profile.fatTarget,
        waterTarget: targets?.water || profile.waterTarget
      });
      setIsEditingMetrics(false);
    } catch (err) {
      console.error("Metric update error:", err);
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex flex-col h-full p-6 pt-20 pb-32 overflow-y-auto no-scrollbar font-sans">
      {/* Centered Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center gap-12 py-10">
        <div className="relative">
            <motion.div 
               whileHover={{ scale: 1.05 }}
               transition={{ type: 'spring', stiffness: 400, damping: 10 }}
               className="w-36 h-36 rounded-[3.5rem] bg-gradient-to-tr from-cyan-500 to-purple-600 p-[3px] shadow-[0_0_50px_-12px_rgba(34,211,238,0.3)] transition-all duration-500"
            >
                <div className="w-full h-full bg-[#05050C] rounded-[3.45rem] flex items-center justify-center text-6xl font-black italic uppercase text-white">
                    {profile.name[0] || 'U'}
                </div>
            </motion.div>
            <div className="absolute -bottom-2 -right-2 w-12 h-12 rounded-2xl bg-indigo-600 border-4 border-[#05050C] flex items-center justify-center shadow-2xl">
                <User className="w-6 h-6 text-white" />
            </div>
        </div>

        <div className="text-center space-y-6 w-full max-w-sm px-6">
            <div className="flex items-center justify-center gap-3">
                <AnimatePresence mode="wait">
                    {isEditingName ? (
                        <motion.div 
                           initial={{ opacity: 0, scale: 0.9 }}
                           animate={{ opacity: 1, scale: 1 }}
                           exit={{ opacity: 0, scale: 0.9 }}
                           className="flex items-center gap-2 w-full"
                        >
                            <input 
                                autoFocus
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                onBlur={handleSaveName}
                                onKeyDown={(e) => e.key === 'Enter' && handleSaveName()}
                                className="bg-white/5 border border-cyan-500/50 rounded-2xl px-6 py-3 text-3xl font-black italic text-white outline-none w-full text-center shadow-2xl shadow-cyan-500/10"
                            />
                        </motion.div>
                    ) : (
                        <motion.div 
                           initial={{ opacity: 0 }}
                           animate={{ opacity: 1 }}
                           className="flex items-center gap-3 cursor-pointer group"
                           onClick={() => setIsEditingName(true)}
                        >
                            <h2 className="text-4xl font-black italic text-white tracking-tighter leading-none">{profile.name}</h2>
                            <Pencil className="w-6 h-6 text-slate-700 group-hover:text-cyan-400 transition-colors" />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
            
            {/* Glowing Streak Badge */}
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="inline-flex items-center gap-4 px-8 py-4 rounded-[2rem] bg-orange-500/10 border border-orange-500/20 relative overflow-hidden group shadow-[0_0_30px_-5px_rgba(249,115,22,0.2)]"
            >
                <div className="absolute inset-0 bg-gradient-to-tr from-orange-600/20 to-yellow-500/20 blur-2xl group-hover:opacity-100 opacity-60 transition-opacity" />
                <motion.div
                  animate={{ scale: [1, 1.2, 1], rotate: [0, 10, -10, 0] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                  className="relative z-10"
                >
                  <Flame className="w-8 h-8 text-orange-500 fill-orange-500 drop-shadow-[0_0_8px_rgba(249,115,22,0.8)]" />
                </motion.div>
                <div className="flex flex-col items-start relative z-10">
                    <span className="text-xl font-black italic text-white leading-none">
                        {profile.streak || 1} DAYS
                    </span>
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-500/80">
                        Daily Streak
                    </span>
                </div>
            </motion.div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="w-full max-w-md mx-auto space-y-4 px-2">
          <div className="grid grid-cols-2 gap-4">
              <div className="glass-card rounded-[2rem] p-6 border border-white/5 flex flex-col items-center gap-2">
                  <Ruler className="w-5 h-5 text-cyan-400" />
                  <span className="text-2xl font-black italic">{profile.height} cm</span>
                  <span className="text-[8px] font-black uppercase tracking-widest text-slate-600">Height</span>
              </div>
              <div 
                onClick={() => setIsEditingMetrics(true)}
                className="glass-card rounded-[2rem] p-6 border border-white/5 flex flex-col items-center gap-2 cursor-pointer hover:bg-white/5 transition-all"
              >
                  <Weight className="w-5 h-5 text-purple-400" />
                  <span className="text-2xl font-black italic">{profile.weight} kg</span>
                  <span className="text-[8px] font-black uppercase tracking-widest text-slate-600 flex items-center gap-1">
                    Weight <Pencil className="w-2 h-2" />
                  </span>
              </div>
          </div>

          <div 
            onClick={() => setIsEditingMetrics(true)}
            className="glass-card rounded-[2.5rem] p-6 border border-white/5 flex items-center justify-between cursor-pointer hover:bg-white/5 transition-all"
          >
              <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center">
                    <Activity className="w-6 h-6 text-emerald-400" />
                  </div>
                  <div className="flex flex-col">
                      <span className="text-sm font-black italic uppercase tracking-tight truncate max-w-[150px]">
                        {profile.activityLevel.replace('_', ' ')}
                      </span>
                      <span className="text-[8px] font-black uppercase tracking-widest text-slate-600">Daily Movement</span>
                  </div>
              </div>
              <Pencil className="w-4 h-4 text-slate-700" />
          </div>
      </div>

      {/* Edit Metrics Modal */}
      <AnimatePresence>
        {isEditingMetrics && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => !isUpdating && setIsEditingMetrics(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-sm bg-[#0c0c1e] border border-white/10 rounded-[3rem] p-8 shadow-2xl space-y-8"
            >
              <div className="space-y-1">
                <h3 className="text-2xl font-black italic text-white tracking-tighter">Update Stats</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Adjusting these will re-calculate your AI targets.</p>
              </div>

              <div className="space-y-6">
                {/* Weight Edit */}
                <div className="space-y-2">
                  <div className="flex justify-between items-end">
                    <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Current Weight</label>
                    <span className="text-xl font-black text-white italic">{metrics.weight}kg</span>
                  </div>
                  <input 
                    type="range"
                    min="30"
                    max="200"
                    value={metrics.weight}
                    onChange={(e) => setMetrics(m => ({ ...m, weight: parseInt(e.target.value) }))}
                    className="w-full h-1.5 accent-purple-500"
                  />
                </div>

                {/* Activity Edit */}
                <div className="space-y-3">
                  <label className="text-[10px] font-black uppercase tracking-widest text-slate-400">Activity Level</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['sedentary', 'lightly_active', 'moderately_active', 'very_active'].map((level) => (
                      <button
                        key={level}
                        onClick={() => setMetrics(m => ({ ...m, activityLevel: level as any }))}
                        className={cn(
                          "py-3 rounded-xl border text-[9px] font-black uppercase tracking-tighter transition-all",
                          metrics.activityLevel === level
                            ? "bg-emerald-500 border-transparent text-white"
                            : "bg-white/5 border-white/10 text-slate-500 hover:bg-white/10"
                        )}
                      >
                        {level.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button 
                  disabled={isUpdating}
                  onClick={() => setIsEditingMetrics(false)}
                  className="flex-1 py-4 rounded-2xl bg-white/5 text-slate-400 font-bold uppercase tracking-widest text-[10px] active:scale-95 transition-all"
                >
                  Cancel
                </button>
                <button 
                  disabled={isUpdating}
                  onClick={handleUpdateMetrics}
                  className="flex-1 py-4 rounded-2xl bg-emerald-500 text-white font-black italic uppercase tracking-widest text-[10px] active:scale-95 transition-all flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/20"
                >
                  {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : "Save Changes"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Logout Container */}
      <div className="w-full max-w-[300px] mx-auto pt-10 pb-10 flex flex-col items-center gap-8">
          <button 
            onClick={() => logout()}
            className="w-full p-6 rounded-[2.2rem] bg-rose-500/5 hover:bg-rose-500/10 text-rose-500 border border-rose-500/10 font-bold uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-3 active:scale-95 transition-all group"
          >
            <LogOut className="w-5 h-5 group-hover:-translate-x-1 transition-transform" /> 
            Sign Out
          </button>

          <div className="opacity-10">
              <p className="text-[10px] font-black uppercase tracking-[0.8em]">FitAI Minimal</p>
          </div>
      </div>
    </div>
  );
}
