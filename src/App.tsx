/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, FoodEntry, WaterEntry, WeightEntry, SupplementEntry } from './types';
import OnboardingFlow from './components/onboarding/OnboardingFlow';
import Dashboard from './components/dashboard/Dashboard';
import AIChat from './components/chat/AIChat';
import ProgressCharts from './components/progress/ProgressCharts';
import ProfileView from './components/profile/ProfileView';
import CoachingPlans from './components/plans/CoachingPlans';
import WorkoutView from './components/workout/WorkoutView';
import BottomNav from './components/common/BottomNav';
import { FirebaseProvider, useFirebase } from './lib/FirebaseContext';
import { cn } from './lib/utils';
import { LogIn, Sparkles } from 'lucide-react';
import { collection, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from './lib/firebase';

function MainApp() {
  const { userId, profile, loading, updateProfile, addFood, addWater, addWeight, addSupplement } = useFirebase();
  const [activeTab, setActiveTab] = useState<'home' | 'chat' | 'workout' | 'progress'>('home');
  const [activeView, setActiveView] = useState<'chat' | 'plans'>('chat');
  
  const [foodEntries, setFoodEntries] = useState<FoodEntry[]>(() => {
    const saved = localStorage.getItem("foods");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error("Failed to parse saved foods:", e);
        return [];
      }
    }
    return [];
  });
  const [waterEntries, setWaterEntries] = useState<WaterEntry[]>([]);
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>([]);
  const [supplementEntries, setSupplementEntries] = useState<SupplementEntry[]>([]);

  // Real-time data syncing
  useEffect(() => {
    if (!userId) return;

    const qFood = query(collection(db, 'users', userId, 'foodEntries'), orderBy('timestamp', 'desc'));
    const unsubFood = onSnapshot(qFood, (snap) => {
      const foods = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as FoodEntry));
      setFoodEntries(foods);
      localStorage.setItem("foods", JSON.stringify(foods));
    });

    const qWater = query(collection(db, 'users', userId, 'waterEntries'), orderBy('timestamp', 'desc'));
    const unsubWater = onSnapshot(qWater, (snap) => {
      setWaterEntries(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WaterEntry)));
    });

    const qWeight = query(collection(db, 'users', userId, 'weightHistory'), orderBy('date', 'desc'));
    const unsubWeight = onSnapshot(qWeight, (snap) => {
      setWeightHistory(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as WeightEntry)));
    });

    const qSupps = query(collection(db, 'users', userId, 'supplementEntries'), orderBy('timestamp', 'desc'));
    const unsubSupps = onSnapshot(qSupps, (snap) => {
      setSupplementEntries(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as SupplementEntry)));
    });

    return () => {
      unsubFood();
      unsubWater();
      unsubWeight();
      unsubSupps();
    };
  }, [userId]);

  if (loading) {
    return (
      <div className="h-screen w-screen bg-[#05050C] flex items-center justify-center">
        <motion.div
           animate={{ scale: [1, 1.2, 1], opacity: [1, 0.5, 1] }}
           transition={{ duration: 2, repeat: Infinity }}
           className="w-16 h-16 rounded-full bg-gradient-to-tr from-cyan-400 to-purple-600 blur-xl"
        />
      </div>
    );
  }

  if (!profile || !profile.onboarded) {
    return <OnboardingFlow onComplete={updateProfile} />;
  }

  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        return <Dashboard 
          profile={profile} 
          foodEntries={foodEntries} 
          waterEntries={waterEntries}
          supplementEntries={supplementEntries}
          onAddFood={addFood}
          onAddWater={addWater}
          onAddSupplement={addSupplement}
          onUpdateProfile={updateProfile}
        />;
      case 'chat':
        return (
          <div className="h-full flex flex-col">
            <div className="flex gap-4 p-4 pb-0">
               <button onClick={() => setActiveView('chat')} className={cn("px-4 py-2 rounded-xl text-xs font-bold", activeView === 'chat' ? "bg-cyan-500 text-white" : "bg-white/5 text-slate-500")}>Nutri-Chat</button>
               <button onClick={() => setActiveView('plans')} className={cn("px-4 py-2 rounded-xl text-xs font-bold", activeView === 'plans' ? "bg-purple-500 text-white" : "bg-white/5 text-slate-500")}>Fitness Plans</button>
            </div>
            {activeView === 'chat' ? (
              <AIChat profile={profile} onAddFood={addFood} />
            ) : (
              <CoachingPlans profile={profile} />
            )}
          </div>
        );
      case 'workout':
        return <WorkoutView profile={profile} />;
      case 'progress':
        return <ProfileView profile={profile} onUpdateProfile={updateProfile} />;
    }
  };

  return (
    <div className="h-screen w-screen flex flex-col font-sans selection:bg-purple-500/30 overflow-hidden relative">
      <main className="flex-1 overflow-y-auto no-scrollbar relative">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.02 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="h-full"
          >
            {renderContent()}
          </motion.div>
        </AnimatePresence>
      </main>

      <BottomNav activeTab={activeTab} setActiveTab={setActiveTab} />
    </div>
  );
}

export default function App() {
  return (
    <FirebaseProvider>
      <MainApp />
    </FirebaseProvider>
  );
}
