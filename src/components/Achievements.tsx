import React from 'react';
import { motion } from 'motion/react';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
}

const GoldenBase: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="relative w-full h-full flex items-center justify-center">
    <div className="absolute inset-0 bg-gradient-to-br from-amber-300 via-yellow-500 to-amber-600 rounded-full shadow-inner opacity-20" />
    <div className="relative z-10 w-3/4 h-3/4 flex items-center justify-center">
      {children}
    </div>
  </div>
);

export const ACHIEVEMENT_ICONS: Record<string, React.ReactNode> = {
  'course_master': (
    <GoldenBase>
      <svg viewBox="0 0 24 24" fill="none" className="w-full h-full text-amber-100">
        <path d="M19 20L12 16L5 20V5C5 3.89543 5.89543 3 7 3H17C18.1046 3 19 3.89543 19 5V20Z" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.5" />
        <path d="M7 8H17M7 12H13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 2L13 5L16 6L13 7L12 10L11 7L8 6L11 5L12 2Z" fill="#FFD700" className="animate-pulse" />
        <text x="8" y="15" fontSize="2" fill="currentColor" opacity="0.5" fontFamily="monospace">10101</text>
      </svg>
    </GoldenBase>
  ),
  'perfect_score': (
    <GoldenBase>
      <svg viewBox="0 0 24 24" fill="none" className="w-full h-full text-amber-100">
        <path d="M5 15L3 6L8 9L12 3L16 9L21 6L19 15H5Z" fill="currentColor" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <circle cx="12" cy="18" r="1.5" fill="currentColor" />
        <circle cx="5" cy="15" r="1" fill="currentColor" />
        <circle cx="19" cy="15" r="1" fill="currentColor" />
      </svg>
    </GoldenBase>
  ),
  'ghost_protocol': (
    <div className="w-full h-full flex items-center justify-center bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden">
      <svg viewBox="0 0 24 24" fill="none" className="w-3/4 h-3/4 text-zinc-400">
        <path d="M12 3C7.58172 3 4 6.58172 4 11V21L7 18L10 21L12 19L14 21L17 18L20 21V11C20 6.58172 16.4183 3 12 3Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="9" cy="10" r="1" fill="currentColor" />
        <circle cx="15" cy="10" r="1" fill="currentColor" />
        <rect x="14" y="14" width="6" height="4" rx="1" fill="#8B4513" />
        <text x="6" y="14" fontSize="1.5" fill="currentColor" opacity="0.5" fontFamily="monospace">010</text>
      </svg>
    </div>
  ),
  'trial_error': (
    <div className="w-full h-full flex items-center justify-center bg-yellow-50 dark:bg-yellow-900/20 rounded-full border-2 border-yellow-400">
      <svg viewBox="0 0 24 24" fill="none" className="w-3/4 h-3/4">
        <circle cx="12" cy="12" r="10" stroke="#EAB308" strokeWidth="1.5" strokeDasharray="2 2" />
        <text x="12" y="16" fontSize="12" textAnchor="middle" fill="#EAB308">🤔</text>
        <path d="M4 8H20M4 16H20" stroke="#EAB308" strokeWidth="0.5" opacity="0.5" className="animate-pulse" />
      </svg>
    </div>
  ),
  'over_engineer': (
    <div className="w-full h-full flex items-center justify-center bg-blue-50 dark:bg-blue-900/20 rounded-full">
      <svg viewBox="0 0 24 24" fill="none" className="w-3/4 h-3/4 text-blue-500">
        <path d="M4 4H8V8H4V4Z" stroke="currentColor" strokeWidth="1" />
        <path d="M8 6H12L14 10L12 14H8" stroke="currentColor" strokeWidth="1" />
        <circle cx="14" cy="16" r="2" stroke="currentColor" strokeWidth="1" />
        <path d="M16 16H20V20" stroke="currentColor" strokeWidth="1" />
        <path d="M12 18V22" stroke="currentColor" strokeWidth="1" />
        <path d="M12 2L12 4" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" className="animate-bounce" />
        <circle cx="12" cy="6" r="1" fill="#FACC15" />
      </svg>
    </div>
  ),
  'memory_leak': (
    <div className="w-full h-full flex items-center justify-center bg-red-50 dark:bg-red-900/20 rounded-full">
      <svg viewBox="0 0 24 24" fill="none" className="w-3/4 h-3/4 text-red-500">
        <path d="M5 8H19L17 20H7L5 8Z" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="9" cy="14" r="0.5" fill="white" />
        <circle cx="15" cy="17" r="0.5" fill="white" />
        <text x="10" y="22" fontSize="3" fill="currentColor" fontFamily="monospace">101</text>
        <text x="6" y="24" fontSize="3" fill="currentColor" fontFamily="monospace">0</text>
      </svg>
    </div>
  ),
  'motivation_404': (
    <div className="w-full h-full flex items-center justify-center bg-indigo-50 dark:bg-indigo-900/20 rounded-full">
      <svg viewBox="0 0 24 24" fill="none" className="w-3/4 h-3/4 text-indigo-500">
        <path d="M4 14C4 12.8954 4.89543 12 6 12H18C19.1046 12 20 12.8954 20 14V18H4V14Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M6 12V10M18 12V10" stroke="currentColor" strokeWidth="1.5" />
        <path d="M2 16H22M4 18H20" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 2" />
        <circle cx="12" cy="15" r="3" stroke="#EF4444" strokeWidth="1.5" />
        <path d="M10 15H14" stroke="#EF4444" strokeWidth="1.5" />
      </svg>
    </div>
  ),
  'night_owl': (
    <div className="w-full h-full flex items-center justify-center bg-zinc-900 rounded-full border-2 border-emerald-500/30">
      <svg viewBox="0 0 24 24" fill="none" className="w-3/4 h-3/4">
        <path d="M12 3C7.5 3 4 7 4 12C4 17 7.5 21 12 21C16.5 21 20 17 20 12C20 7 16.5 3 12 3Z" fill="#18181B" stroke="#10B981" strokeWidth="1" />
        <rect x="6" y="9" width="12" height="4" rx="1" fill="#10B981" fillOpacity="0.2" stroke="#10B981" strokeWidth="1" />
        <circle cx="9" cy="11" r="1.5" fill="#10B981" className="animate-pulse" />
        <circle cx="15" cy="11" r="1.5" fill="#10B981" className="animate-pulse" />
      </svg>
    </div>
  ),
  'doc_skipper': (
    <div className="w-full h-full flex items-center justify-center bg-orange-50 dark:bg-orange-900/20 rounded-full">
      <svg viewBox="0 0 24 24" fill="none" className="w-3/4 h-3/4 text-orange-500">
        <path d="M4 18H10V20H4V18ZM4 14H12V16H4V14ZM4 10H14V12H4V10Z" fill="currentColor" opacity="0.3" />
        <path d="M14 18L18 14L22 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M18 14V22" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        <path d="M16 6C16 4.89543 16.8954 4 18 4C19.1046 4 20 4.89543 20 6V10H16V6Z" fill="#EF4444" />
      </svg>
    </div>
  ),
  'hello_world': (
    <div className="w-full h-full flex items-center justify-center bg-emerald-50 dark:bg-emerald-900/20 rounded-full">
      <svg viewBox="0 0 24 24" fill="none" className="w-3/4 h-3/4 text-emerald-500">
        <rect x="4" y="14" width="16" height="6" rx="1" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" />
        <path d="M8 14V10C8 7.79086 9.79086 6 12 6C14.2091 6 16 7.79086 16 10V14" stroke="currentColor" strokeWidth="1.5" />
        <path d="M12 6V2" stroke="#10B981" strokeWidth="2" strokeLinecap="round" />
        <path d="M10 4L12 2L14 4" stroke="#10B981" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M4 16H20" stroke="currentColor" strokeWidth="0.5" strokeDasharray="1 1" />
      </svg>
    </div>
  )
};

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'course_master',
    name: 'Course Master',
    description: 'Awarded for completing any of the 9 certification courses.',
    icon: ACHIEVEMENT_ICONS['course_master']
  },
  {
    id: 'perfect_score',
    name: 'Perfect Score',
    description: 'Awarded for scoring 100% on a module quiz on the first attempt.',
    icon: ACHIEVEMENT_ICONS['perfect_score']
  },
  {
    id: 'ghost_protocol',
    name: 'The Ghost Protocol',
    description: 'Awarded for being inactive for more than 30 days.',
    icon: ACHIEVEMENT_ICONS['ghost_protocol']
  },
  {
    id: 'trial_error',
    name: 'Trial & Error Specialist',
    description: 'Awarded for failing all quizzes in a module on the first attempt.',
    icon: ACHIEVEMENT_ICONS['trial_error']
  },
  {
    id: 'over_engineer',
    name: 'The Over-Engineer',
    description: 'Awarded for taking the most complex path for a simple task.',
    icon: ACHIEVEMENT_ICONS['over_engineer']
  },
  {
    id: 'memory_leak',
    name: 'Memory Leak',
    description: 'Awarded for failing an answer that was previously answered correctly.',
    icon: ACHIEVEMENT_ICONS['memory_leak']
  },
  {
    id: 'motivation_404',
    name: '404: Motivation Not Found',
    description: 'Awarded for opening the app 5 days in a row without completing any lessons.',
    icon: ACHIEVEMENT_ICONS['motivation_404']
  },
  {
    id: 'night_owl',
    name: 'Night Owl Engineer',
    description: 'Awarded for completing a lesson between 2:00 AM and 5:00 AM.',
    icon: ACHIEVEMENT_ICONS['night_owl']
  },
  {
    id: 'doc_skipper',
    name: 'Documentation Skipper',
    description: 'Awarded for attempting the final exam without opening any mandatory readings.',
    icon: ACHIEVEMENT_ICONS['doc_skipper']
  },
  {
    id: 'hello_world',
    name: 'Hello World!',
    description: 'Awarded for completing the very first lesson of any course.',
    icon: ACHIEVEMENT_ICONS['hello_world']
  }
];

interface AchievementCardProps {
  achievement: Achievement;
  isUnlocked: boolean;
}

export const AchievementCard: React.FC<AchievementCardProps> = ({ achievement, isUnlocked }) => {
  return (
    <div className="group relative flex flex-col items-center gap-3">
      <div className={`w-24 h-24 rounded-2xl flex items-center justify-center transition-all duration-500 overflow-hidden ${isUnlocked ? 'bg-white dark:bg-zinc-800 shadow-lg scale-100' : 'bg-zinc-100 dark:bg-zinc-900/50 grayscale opacity-40 scale-95'}`}>
        <div className="w-20 h-20 flex items-center justify-center">
          {achievement.icon}
        </div>
      </div>
      <span className="text-xs font-bold text-zinc-600 dark:text-zinc-400 text-center max-w-[100px] line-clamp-2">
        {achievement.name}
      </span>

      {/* Tooltip */}
      <div className="absolute bottom-full mb-4 left-1/2 -translate-x-1/2 w-48 p-3 bg-zinc-900 text-white text-xs rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50 shadow-2xl border border-zinc-800">
        <p className="font-bold mb-1 text-brand-400">{achievement.name}</p>
        <p className="text-zinc-400 leading-relaxed">{achievement.description}</p>
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-top-zinc-900" />
      </div>
    </div>
  );
};
