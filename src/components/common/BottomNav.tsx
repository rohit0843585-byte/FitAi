import { motion } from 'motion/react';
import { Home, MessageSquare, Dumbbell, User } from 'lucide-react';
import { cn } from '../../lib/utils';

interface BottomNavProps {
  activeTab: 'home' | 'chat' | 'workout' | 'progress';
  setActiveTab: (tab: 'home' | 'chat' | 'workout' | 'progress') => void;
}

export default function BottomNav({ activeTab, setActiveTab }: BottomNavProps) {
  const tabs = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'chat', icon: MessageSquare, label: 'AI' },
    { id: 'workout', icon: Dumbbell, label: 'Workout' },
    { id: 'progress', icon: User, label: 'Profile' },
  ] as const;

  return (
    <nav className="fixed bottom-0 left-0 w-full px-6 pb-8 pt-4 bg-[#05050C]/80 backdrop-blur-xl border-t border-white/5 z-50">
      <div className="flex justify-between items-center max-w-md mx-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="relative flex flex-col items-center gap-1 group outline-none"
            >
              <div
                className={cn(
                  "p-2 rounded-2xl transition-all duration-300",
                  isActive ? "bg-gradient-to-tr from-cyan-500 to-purple-600 shadow-[0_0_15px_rgba(34,211,238,0.4)]" : "text-slate-400 group-hover:text-white"
                )}
              >
                <tab.icon className={cn("w-6 h-6", isActive ? "text-white" : "inherit")} />
              </div>
              <span className={cn(
                "text-[10px] font-medium tracking-wide uppercase transition-all duration-300",
                isActive ? "text-white opacity-100" : "text-slate-500 opacity-0 group-hover:opacity-100"
              )}>
                {tab.label}
              </span>
              {isActive && (
                <motion.div
                  layoutId="activeTabDot"
                  className="absolute -top-1 w-1 h-1 bg-cyan-400 rounded-full"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
