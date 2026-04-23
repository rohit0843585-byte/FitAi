import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, FoodEntry } from '../../types';
import { askNutritionAssistant } from '../../lib/ai';
import { Send, Utensils, MessageCircle, Sparkles, Loader2, PlusCircle } from 'lucide-react';
import { cn } from '../../lib/utils';

interface AIChatProps {
  profile: UserProfile;
  onAddFood: (food: FoodEntry) => void;
}

export default function AIChat({ profile, onAddFood }: AIChatProps) {
  const [messages, setMessages] = useState<{ role: 'user' | 'ai', text: string, data?: any }[]>([
    { role: 'ai', text: "Hello! I am FitAI. Aap aaj kya khana chahte hain? Ask me anything about calories or budget diet tips!" }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo(0, scrollRef.current.scrollHeight);
  }, [messages, isTyping]);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;

    const userMsg = input;
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    
    setIsTyping(true);
    try {
      const aiResponse = await askNutritionAssistant(userMsg);
      setMessages(prev => [...prev, { 
        role: 'ai', 
        text: aiResponse.response,
        data: aiResponse.calories > 0 ? aiResponse : null
      }]);
    } catch (error: any) {
      setMessages(prev => [...prev, { 
        role: 'ai', 
        text: `Error: ${error.message || "Failed to connect to FitAI."}`
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="h-screen flex flex-col p-6 pt-12 pb-32">
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
          <Sparkles className="w-6 h-6 text-white" />
        </div>
        <div>
          <h2 className="text-2xl font-black italic">FitAI Assistant</h2>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
            <span className="text-[10px] font-black uppercase tracking-widest text-emerald-400">Online & Ready</span>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-6 no-scrollbar pr-1">
        {messages.map((msg, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            className={cn(
              "max-w-[85%] p-4 rounded-3xl",
              msg.role === 'user' 
                ? "ml-auto bg-gradient-to-tr from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/10 rounded-tr-none" 
                : "mr-auto glass-card rounded-tl-none border-l-4 border-l-purple-500"
            )}
          >
            <p className="text-sm font-medium leading-relaxed">{msg.text}</p>
            
            {msg.data && (
              <div className="mt-4 p-4 rounded-2xl bg-white/5 border border-white/5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-black uppercase text-slate-500">{msg.data.mealName}</span>
                  <span className="text-sm font-black text-cyan-400">{msg.data.calories} kcal</span>
                </div>
                <div className="grid grid-cols-3 gap-2">
                   <div className="text-center">
                      <div className="text-xs font-bold">{msg.data.protein}g</div>
                      <div className="text-[8px] uppercase opacity-50">Prot</div>
                   </div>
                   <div className="text-center">
                      <div className="text-xs font-bold">{msg.data.carbs}g</div>
                      <div className="text-[8px] uppercase opacity-50">Carb</div>
                   </div>
                   <div className="text-center">
                      <div className="text-xs font-bold">{msg.data.fat}g</div>
                      <div className="text-[8px] uppercase opacity-50">Fat</div>
                   </div>
                </div>
                {(msg.data.vitaminD > 0 || msg.data.calcium > 0 || msg.data.zinc > 0) && (
                   <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/5">
                      <div className="text-center">
                         <div className="text-[10px] font-bold text-amber-400">{msg.data.vitaminD?.toFixed(3)}mg</div>
                         <div className="text-[7px] uppercase opacity-50">Vit D</div>
                      </div>
                      <div className="text-center">
                         <div className="text-[10px] font-bold text-slate-300">{msg.data.calcium}mg</div>
                         <div className="text-[7px] uppercase opacity-50">Calc</div>
                      </div>
                      <div className="text-center">
                         <div className="text-[10px] font-bold text-slate-400">{msg.data.zinc}mg</div>
                         <div className="text-[7px] uppercase opacity-50">Zinc</div>
                      </div>
                   </div>
                )}
                <button 
                  onClick={() => {
                    onAddFood({
                      id: Math.random().toString(),
                      name: msg.data.mealName,
                      calories: msg.data.calories,
                      protein: msg.data.protein,
                      carbs: msg.data.carbs,
                      fat: msg.data.fat,
                      vitaminD: msg.data.vitaminD || 0,
                      calcium: msg.data.calcium || 0,
                      zinc: msg.data.zinc || 0,
                      timestamp: new Date().toISOString()
                    });
                  }}
                  className="w-full py-2 rounded-xl bg-cyan-500/20 text-cyan-400 text-xs font-bold flex items-center justify-center gap-2 hover:bg-cyan-500/30 transition-all border border-cyan-500/30"
                >
                  <PlusCircle className="w-4 h-4" /> Add to Today's Logs
                </button>
              </div>
            )}
          </motion.div>
        ))}
        {isTyping && (
          <div className="mr-auto glass-card p-4 rounded-3xl rounded-tl-none flex gap-1">
             <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
             <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
             <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
          </div>
        )}
      </div>

      <div className="mt-4 glass-card p-2 rounded-[2.5rem] flex gap-2 border border-white/10 shadow-2xl">
        <input 
          type="text" 
          placeholder="Ask FitAI anything..."
          className="flex-1 bg-transparent px-6 py-4 outline-none text-sm placeholder:text-slate-600"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSend()}
        />
        <button 
          onClick={handleSend}
          disabled={!input.trim() || isTyping}
          className="w-12 h-12 rounded-full bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg shadow-cyan-500/20 active:scale-90 transition-all disabled:opacity-50"
        >
          <Send className="w-5 h-5 text-white" />
        </button>
      </div>
    </div>
  );
}
