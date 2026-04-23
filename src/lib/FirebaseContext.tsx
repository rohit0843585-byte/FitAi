import React, { createContext, useContext, useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc, updateDoc, collection, addDoc, getDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { db, auth, handleFirestoreError } from './firebase';
import { UserProfile, FoodEntry, WaterEntry, WeightEntry, SupplementEntry, WorkoutPlan } from '../types';

interface FirebaseContextType {
  userId: string;
  user: any;
  profile: UserProfile | null;
  loading: boolean;
  logout: () => void;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
  updateStreak: () => Promise<void>;
  addFood: (food: Omit<FoodEntry, 'id'>) => Promise<void>;
  addWater: (water: Omit<WaterEntry, 'id'>) => Promise<void>;
  addWeight: (weight: Omit<WeightEntry, 'id'>) => Promise<void>;
  saveAIPlan: (plan: any) => Promise<void>;
  saveWorkoutPlan: (plan: WorkoutPlan) => Promise<void>;
  toggleFavoriteMeal: (meal: any) => Promise<void>;
  addStagedFood: (food: any) => Promise<void>;
  deleteStagedFood: (id: string) => Promise<void>;
  addSupplement: (entry: Omit<SupplementEntry, 'id'>) => Promise<void>;
}

const FirebaseContext = createContext<FirebaseContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY = 'fitai_user_id';

export function FirebaseProvider({ children }: { children: React.ReactNode }) {
  const [userId, setUserId] = useState<string>('');
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);
      if (authUser) {
        setUserId(authUser.uid);
      } else {
        let id = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!id) {
          id = 'guest_' + Math.random().toString(36).substring(2, 11);
          localStorage.setItem(LOCAL_STORAGE_KEY, id);
        }
        setUserId(id);
      }
    });

    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (!userId) return;

    const userRef = doc(db, 'users', userId);
    const unsubscribeProfile = onSnapshot(userRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as UserProfile;
        setProfile(data);
        if (data.onboarded) {
          checkStreak(data);
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    }, (error) => {
      console.warn("Profile fetch error:", error);
      setLoading(false);
    });

    return () => unsubscribeProfile();
  }, [userId]);

  const checkStreak = async (p: UserProfile) => {
    if (!p.lastActive) return;
    const lastDate = new Date(p.lastActive);
    const today = new Date();
    lastDate.setHours(0,0,0,0);
    today.setHours(0,0,0,0);
    const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays > 1) {
      await updateProfile({ streak: 1, lastActive: new Date().toISOString() });
    }
  };

  const updateStreak = async () => {
    if (!profile || !userId) return;
    const lastDate = new Date(profile.lastActive || 0);
    const today = new Date();
    lastDate.setHours(0,0,0,0);
    today.setHours(0,0,0,0);
    const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      await updateProfile({ streak: (profile.streak || 0) + 1, lastActive: new Date().toISOString() });
    } else if (diffDays > 1 || !profile.lastActive) {
      await updateProfile({ streak: 1, lastActive: new Date().toISOString() });
    } else {
      await updateProfile({ lastActive: new Date().toISOString() });
    }
  };

  const logout = async () => {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    await signOut(auth);
    window.location.reload();
  };

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!userId) return;
    const userRef = doc(db, 'users', userId);
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) {
        await setDoc(userRef, {
          name: 'Guest User',
          ...data,
          createdAt: serverTimestamp(),
          onboarded: true,
          streak: 1,
          lastActive: new Date().toISOString()
        });
      } else {
        await updateDoc(userRef, {
          ...data,
          updatedAt: serverTimestamp()
        });
      }
    } catch (error) {
      handleFirestoreError(error, 'write', `users/${userId}`);
    }
  };

  const addFood = async (food: Omit<FoodEntry, 'id'>) => {
    if (!userId) return;
    try {
      // Optimistic update for localStorage to fulfill user request for immediate feedback
      const savedFoods = localStorage.getItem("foods");
      const currentFoods = savedFoods ? JSON.parse(savedFoods) : [];
      const optimisticFood = { ...food, id: 'temp_' + Date.now() };
      localStorage.setItem("foods", JSON.stringify([optimisticFood, ...currentFoods]));

      const foodRef = collection(db, 'users', userId, 'foodEntries');
      await addDoc(foodRef, { 
        ...food, 
        fat: (food as any).fats || food.fat, // Handle both 'fat' and 'fats'
        timestamp: serverTimestamp() 
      });
      await updateStreak();
    } catch (error) {
      handleFirestoreError(error, 'create', `users/${userId}/foodEntries`);
    }
  };

  const addWater = async (water: Omit<WaterEntry, 'id'>) => {
    if (!userId) return;
    try {
      const waterRef = collection(db, 'users', userId, 'waterEntries');
      await addDoc(waterRef, { ...water, timestamp: serverTimestamp() });
      await updateStreak();
    } catch (error) {
      handleFirestoreError(error, 'create', `users/${userId}/waterEntries`);
    }
  };

  const addWeight = async (weight: Omit<WeightEntry, 'id'>) => {
    if (!userId) return;
    try {
      const weightRef = collection(db, 'users', userId, 'weightHistory');
      await addDoc(weightRef, { ...weight, date: serverTimestamp() });
      await updateStreak();
    } catch (error) {
      handleFirestoreError(error, 'create', `users/${userId}/weightHistory`);
    }
  };

  const saveAIPlan = async (plan: any) => {
    if (!userId) return;
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { aiPlan: plan, planUpdatedAt: serverTimestamp() });
      await updateStreak();
    } catch (error) {
      handleFirestoreError(error, 'write', `users/${userId}`);
    }
  };

  const saveWorkoutPlan = async (plan: WorkoutPlan) => {
    if (!userId) return;
    try {
      const userRef = doc(db, 'users', userId);
      await updateDoc(userRef, { workoutPlan: plan, planUpdatedAt: serverTimestamp() });
      await updateStreak();
    } catch (error) {
      handleFirestoreError(error, 'write', `users/${userId}`);
    }
  };

  const toggleFavoriteMeal = async (meal: any) => {
    if (!userId) return;
    try {
      const favRef = doc(db, 'users', userId, 'favorites', meal.name.replace(/\//g, '_'));
      const snap = await getDoc(favRef);
      if (snap.exists()) {
        const { deleteDoc } = await import('firebase/firestore');
        await deleteDoc(favRef);
      } else {
        await setDoc(favRef, { ...meal, savedAt: serverTimestamp() });
      }
    } catch (error) {
      handleFirestoreError(error, 'write', `users/${userId}/favorites`);
    }
  };

  const addStagedFood = async (food: any) => {
    if (!userId) return;
    try {
      const stagedRef = collection(db, 'users', userId, 'stagedFoods');
      await addDoc(stagedRef, { ...food, createdAt: serverTimestamp() });
    } catch (error) {
      handleFirestoreError(error, 'create', `users/${userId}/stagedFoods`);
    }
  };

  const deleteStagedFood = async (id: string) => {
    if (!userId) return;
    try {
      const { deleteDoc } = await import('firebase/firestore');
      await deleteDoc(doc(db, 'users', userId, 'stagedFoods', id));
    } catch (error) {
      handleFirestoreError(error, 'delete', `users/${userId}/stagedFoods/${id}`);
    }
  };

  const addSupplement = async (entry: Omit<SupplementEntry, 'id'>) => {
    if (!userId) return;
    try {
      const suppRef = collection(db, 'users', userId, 'supplementEntries');
      await addDoc(suppRef, { ...entry, timestamp: serverTimestamp() });
      await updateStreak();
    } catch (error) {
      handleFirestoreError(error, 'create', `users/${userId}/supplementEntries`);
    }
  };

  return (
    <FirebaseContext.Provider value={{ 
      userId, profile, loading, logout, updateProfile, updateStreak, addFood, addWater, addWeight, saveAIPlan, saveWorkoutPlan, toggleFavoriteMeal,
      addStagedFood, deleteStagedFood, addSupplement
    }}>
      {children}
    </FirebaseContext.Provider>
  );
}

export function useFirebase() {
  const context = useContext(FirebaseContext);
  if (context === undefined) {
    throw new Error('useFirebase must be used within a FirebaseProvider');
  }
  return context;
}
