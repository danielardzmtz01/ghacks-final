import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { 
  BookOpen, 
  GraduationCap, 
  MessageSquare, 
  CheckCircle2, 
  ChevronRight, 
  BrainCircuit,
  LayoutDashboard,
  Menu,
  X,
  ArrowLeft,
  RefreshCw,
  Send,
  User,
  Target,
  Clock,
  Zap,
  ChevronLeft,
  Lightbulb,
  Moon,
  Sun,
  PlayCircle,
  Image as ImageIcon,
  Headphones,
  Code,
  PlusCircle,
  Trash2,
  ShoppingBag,
  CircleDollarSign,
  Link,
  Settings,
  Pencil,
  Check,
  ChevronDown,
} from 'lucide-react';
import { certifications, Chapter } from './data/studyGuide';
import { generateQuizQuestions, QuizQuestion, askTutor, generateStudyContent, generateAudio, startVideoGeneration, pollVideoOperation, generateAudioScript, generateFinalQuizFeedback } from './services/gemini';
import Mermaid from './components/Mermaid';
import { RobotAvatar } from './components/RobotAvatar';
import { ACHIEVEMENTS, AchievementCard } from './components/Achievements';

type View = 'intro' | 'onboarding' | 'dashboard' | 'chapter' | 'quiz' | 'tutor' | 'plan' | 'profile' | 'shop' | 'settings';

interface UserProfile {
  name: string;
  experience_level: string;
  learning_style: string;
  onboarded: boolean;
  points: number;
  avatar: string;
  theme: string;
  study_time: number;
  achievements: string[];
  last_active: string;
}

interface CertificationSettings {
  exam_timeline: string;
  weekly_hours: number;
}

const THEMES: Record<string, Record<string, string>> = {
  brand: {
    '--theme-50': '#f0fdf4', '--theme-100': '#dcfce7', '--theme-200': '#bbf7d0',
    '--theme-300': '#86efac', '--theme-400': '#4ade80', '--theme-500': '#22c55e',
    '--theme-600': '#16a34a', '--theme-700': '#15803d', '--theme-800': '#166534', '--theme-900': '#14532d',
  },
  ocean: {
    '--theme-50': '#eff6ff', '--theme-100': '#dbeafe', '--theme-200': '#bfdbfe',
    '--theme-300': '#93c5fd', '--theme-400': '#60a5fa', '--theme-500': '#3b82f6',
    '--theme-600': '#2563eb', '--theme-700': '#1d4ed8', '--theme-800': '#1e40af', '--theme-900': '#1e3a8a',
  },
  forest: {
    '--theme-50': '#ecfdf5', '--theme-100': '#d1fae5', '--theme-200': '#a7f3d0',
    '--theme-300': '#6ee7b7', '--theme-400': '#34d399', '--theme-500': '#10b981',
    '--theme-600': '#059669', '--theme-700': '#047857', '--theme-800': '#065f46', '--theme-900': '#064e3b',
  },
  sunset: {
    '--theme-50': '#fff7ed', '--theme-100': '#ffedd5', '--theme-200': '#fed7aa',
    '--theme-300': '#fdba74', '--theme-400': '#fb923c', '--theme-500': '#f97316',
    '--theme-600': '#ea580c', '--theme-700': '#c2410c', '--theme-800': '#9a3412', '--theme-900': '#7c2d12',
  },
  midnight: {
    '--theme-50': '#faf5ff', '--theme-100': '#f3e8ff', '--theme-200': '#e9d5ff',
    '--theme-300': '#d8b4fe', '--theme-400': '#c084fc', '--theme-500': '#a855f7',
    '--theme-600': '#9333ea', '--theme-700': '#7e22ce', '--theme-800': '#6b21a8', '--theme-900': '#581c87',
  },
  cherry: {
    '--theme-50': '#fff1f2', '--theme-100': '#ffe4e6', '--theme-200': '#fecdd3',
    '--theme-300': '#fda4af', '--theme-400': '#fb7185', '--theme-500': '#f43f5e',
    '--theme-600': '#e11d48', '--theme-700': '#be123c', '--theme-800': '#9f1239', '--theme-900': '#881337',
  }
};

export default function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [certSettings, setCertSettings] = useState<Record<string, CertificationSettings>>({});
  const [activeCertId, setActiveCertId] = useState<string | null>(null);
  const [showAddCertWizard, setShowAddCertWizard] = useState(false);
  const [currentChapters, setCurrentChapters] = useState<Chapter[]>([]);
  const [selectedChapter, setSelectedChapter] = useState<Chapter | null>(null);
  const [completedChapters, setCompletedChapters] = useState<Record<string, number[]>>({});
  const [recentScores, setRecentScores] = useState<any[]>([]);
  const [purchasedItems, setPurchasedItems] = useState<{item_type: string, item_id: string}[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [pursuedCertIds, setPursuedCertIds] = useState<string[]>([]);
  const [expandedCerts, setExpandedCerts] = useState<string[]>([]);
  const [chapterStudyContent, setChapterStudyContent] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('study_content_cache');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('study_content_cache', JSON.stringify(chapterStudyContent));
    } catch (e) {}
  }, [chapterStudyContent]);

  const [cachedQuizQuestions, setCachedQuizQuestions] = useState<Record<string, QuizQuestion[]>>(() => {
    try {
      const saved = localStorage.getItem('quiz_questions_cache');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('quiz_questions_cache', JSON.stringify(cachedQuizQuestions));
    } catch (e) {}
  }, [cachedQuizQuestions]);

  const [isContentLoading, setIsContentLoading] = useState(false);
  const [chapterAudio, setChapterAudio] = useState<Record<string, string>>({});
  const [chapterAudioScript, setChapterAudioScript] = useState<Record<string, string>>({});
  const [chapterVideo, setChapterVideo] = useState<Record<string, string>>({});
  const [isVideoGenerating, setIsVideoGenerating] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [certToRemove, setCertToRemove] = useState<string | null>(null);
  const [showClearUserConfirm, setShowClearUserConfirm] = useState(false);
  const [showClearProgressConfirm, setShowClearProgressConfirm] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [newName, setNewName] = useState('');

  const [chapterFeedback, setChapterFeedback] = useState<Record<string, string>>(() => {
    try {
      const saved = localStorage.getItem('chapter_feedback_cache');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });
  const [feedbackInput, setFeedbackInput] = useState('');
  const [isRegeneratingWithFeedback, setIsRegeneratingWithFeedback] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem('chapter_feedback_cache', JSON.stringify(chapterFeedback));
    } catch (e) {}
  }, [chapterFeedback]);

  const clearUser = async () => {
    try {
      await fetch('/api/profile', { method: 'DELETE' });
      setUserProfile(null);
      setPursuedCertIds([]);
      setCertSettings({});
      setCompletedChapters({});
      setRecentScores([]);
      setActiveCertId(null);
      setCurrentChapters([]);
      setShowClearUserConfirm(false);
      setCurrentView('intro');
    } catch (error) {
      console.error("Failed to clear user:", error);
    }
  };

  const clearCertificationProgress = async () => {
    try {
      await fetch('/api/progress', { method: 'DELETE' });
      setCompletedChapters({});
      setRecentScores([]);
      // Refresh data
      const res = await fetch('/api/progress');
      const data = await res.json();
      setCompletedChapters(data);
      
      const resScores = await fetch('/api/scores');
      const dataScores = await resScores.json();
      setRecentScores(dataScores);
    } catch (error) {
      console.error("Failed to clear certification progress:", error);
    }
  };

  const updateUserProfile = async (updates: Partial<UserProfile>) => {
    if (!userProfile) return;
    const updatedProfile = { ...userProfile, ...updates };
    setUserProfile(updatedProfile);
    try {
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: updatedProfile.name,
          experienceLevel: updatedProfile.experience_level,
          learningStyle: updatedProfile.learning_style,
          pursuedCertIds: pursuedCertIds,
          certSettings: certSettings,
          achievements: updatedProfile.achievements
        })
      });
    } catch (error) {
      console.error("Failed to update profile:", error);
    }
  };

  const unlockAchievement = (achievementId: string) => {
    if (!userProfile || userProfile.achievements.includes(achievementId)) return;
    
    const updatedAchievements = [...userProfile.achievements, achievementId];
    updateUserProfile({ achievements: updatedAchievements });
    
    // Optional: Add a toast or notification here
    console.log(`Achievement Unlocked: ${achievementId}`);
  };

  const pcmToWav = (pcmBase64: string, sampleRate: number = 24000) => {
    const binaryString = window.atob(pcmBase64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    const wavHeader = new ArrayBuffer(44);
    const view = new DataView(wavHeader);

    // RIFF identifier
    view.setUint32(0, 0x52494646, false); // "RIFF"
    // file length
    view.setUint32(4, 36 + len, true);
    // RIFF type
    view.setUint32(8, 0x57415645, false); // "WAVE"
    // format chunk identifier
    view.setUint32(12, 0x666d7420, false); // "fmt "
    // format chunk length
    view.setUint32(16, 16, true);
    // sample format (raw)
    view.setUint16(20, 1, true);
    // channel count
    view.setUint16(22, 1, true);
    // sample rate
    view.setUint32(24, sampleRate, true);
    // byte rate (sample rate * block align)
    view.setUint32(28, sampleRate * 2, true);
    // block align (channel count * bytes per sample)
    view.setUint16(32, 2, true);
    // bits per sample
    view.setUint16(34, 16, true);
    // data chunk identifier
    view.setUint32(36, 0x64617461, false); // "data"
    // data chunk length
    view.setUint32(40, len, true);

    const blob = new Blob([wavHeader, bytes], { type: 'audio/wav' });
    return URL.createObjectURL(blob);
  };

  const [isDarkMode, setIsDarkMode] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = localStorage.getItem('theme');
        if (saved) return saved === 'dark';
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
    } catch (e) {
      // Fallback if localStorage is restricted
    }
    return false;
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (isDarkMode) {
      root.classList.add('dark');
      root.style.colorScheme = 'dark';
      try { localStorage.setItem('theme', 'dark'); } catch (e) {}
    } else {
      root.classList.remove('dark');
      root.style.colorScheme = 'light';
      try { localStorage.setItem('theme', 'light'); } catch (e) {}
    }
  }, [isDarkMode]);

  const getStudyPace = (certId: string) => {
    if (!userProfile) return null;
    const cert = certifications.find(c => c.id === certId);
    const settings = certSettings[certId];
    if (!cert || !settings) return null;

    const weeks = settings.exam_timeline === '1 month' ? 4 : 
                 settings.exam_timeline === '3 months' ? 12 : 
                 settings.exam_timeline === '6 months' ? 24 : 52;
    
    const chaptersLeft = cert.chapters.length - (completedChapters[certId]?.length || 0);
    const chaptersPerWeek = Math.ceil(chaptersLeft / weeks);
    const hoursPerChapter = Math.round((settings.weekly_hours / (chaptersPerWeek || 1)) * 10) / 10;

    return {
      chaptersPerWeek,
      hoursPerChapter,
      weeksLeft: weeks,
      totalChapters: cert.chapters.length
    };
  };

  const getNextChapters = (certId: string) => {
    const cert = certifications.find(c => c.id === certId);
    if (!cert) return [];
    return cert.chapters.filter(c => !(completedChapters[certId] || []).includes(c.id)).slice(0, 3);
  };

  const getStudyPlan = (certId: string) => {
    if (!userProfile) return [];
    const cert = certifications.find(c => c.id === certId);
    if (!cert) return [];
    
    const pace = getStudyPace(certId);
    if (!pace) return [];
    
    const plan: { week: number; chapters: Chapter[] }[] = [];
    let chapterIndex = 0;
    
    // We assume a max of 52 weeks to avoid infinite loops
    for (let week = 1; week <= 52 && chapterIndex < cert.chapters.length; week++) {
      const weekChapters = cert.chapters.slice(chapterIndex, chapterIndex + pace.chaptersPerWeek);
      if (weekChapters.length > 0) {
        plan.push({
          week,
          chapters: weekChapters
        });
        chapterIndex += pace.chaptersPerWeek;
      }
    }
    return plan;
  };

  const getNextChaptersWithWeek = (certId: string) => {
    const plan = getStudyPlan(certId);
    const nextChapters = getNextChapters(certId);
    if (!nextChapters) return [];
    
    return nextChapters.map(chapter => {
      const weekInfo = plan.find(p => p.chapters.some(c => c.id === chapter.id));
      return {
        ...chapter,
        week: weekInfo ? weekInfo.week : null
      };
    });
  };

  const getStudyTip = () => {
    if (!userProfile) return "Stay consistent and keep pushing!";
    const tips: Record<string, string> = {
      'Reading': "Deep dive into the official Google Cloud documentation for the services mentioned in these chapters.",
      'Visual diagrams': "Try sketching out the architecture diagrams for the data flow described in the next lessons.",
      'Video': "Look for the Google Cloud Next sessions related to the topics in your upcoming chapters.",
      'Audio': "Listen to the GCP Podcast episodes that cover the core services in your current domain.",
      'Practice-focused': "Open the GCP Console and try to manually configure the services you're reading about today."
    };
    return tips[userProfile.learning_style] || "Focus on one concept at a time and take regular breaks.";
  };

  const getWeeklyGoal = (certId: string) => {
    const pace = getStudyPace(certId);
    if (!pace) return null;
    return {
      target: pace.chaptersPerWeek,
      completed: 0, // In a real app, we'd track weekly progress
      remaining: pace.chaptersPerWeek
    };
  };

  // Fetch initial data
  useEffect(() => {
    fetch('/api/profile')
      .then(res => res.json())
      .then(data => {
        if (data && data.onboarded) {
          setUserProfile(data);
          
          const loadedPursuedIds = data.pursued_cert_ids || [];
          const loadedSettings = data.cert_settings || {};
          
          setPursuedCertIds(loadedPursuedIds);
          setExpandedCerts(loadedPursuedIds);
          setCertSettings(loadedSettings);
          
          if (loadedPursuedIds.length > 0) {
            setActiveCertId(loadedPursuedIds[0]);
            const cert = certifications.find(c => c.id === loadedPursuedIds[0]) || certifications[0];
            setCurrentChapters(cert.chapters);
            setCurrentView('dashboard');
          } else {
            setShowAddCertWizard(true);
          }
        } else {
          setCurrentView('intro');
        }
      });
  }, []);

  useEffect(() => {
    fetch('/api/progress')
      .then(res => res.json())
      .then(data => setCompletedChapters(data));
    
    fetch('/api/scores')
      .then(res => res.json())
      .then(data => setRecentScores(data));

    fetch('/api/shop/purchases')
      .then(res => res.json())
      .then(data => setPurchasedItems(data));
  }, []);

  useEffect(() => {
    if (userProfile?.theme && THEMES[userProfile.theme]) {
      const themeVars = THEMES[userProfile.theme];
      for (const [key, value] of Object.entries(themeVars)) {
        document.documentElement.style.setProperty(key, value);
      }
    }
  }, [userProfile?.theme]);

  useEffect(() => {
    if (!userProfile) return;

    const interval = setInterval(() => {
      fetch('/api/study_time', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ minutes: 1 })
      }).then(res => {
        if (res.ok) {
          setUserProfile(prev => prev ? { ...prev, study_time: prev.study_time + 1 } : null);
        }
      }).catch(err => console.error("Failed to update study time", err));
    }, 60000); // Every minute

    return () => clearInterval(interval);
  }, [userProfile]);

  useEffect(() => {
    if (userProfile?.last_active) {
      const lastActive = new Date(userProfile.last_active);
      const now = new Date();
      const diffDays = Math.floor((now.getTime() - lastActive.getTime()) / (1000 * 60 * 60 * 24));
      if (diffDays > 30) {
        unlockAchievement('ghost_protocol');
      }
    }
  }, [userProfile?.last_active]);

  const handleOnboardingComplete = (profile: UserProfile) => {
    setUserProfile(profile);
    setShowAddCertWizard(true);
  };

  const handleAddCertComplete = async (certId: string, settings: CertificationSettings) => {
    const newSettings = { ...certSettings, [certId]: settings };
    const newPursuedIds = Array.from(new Set([...pursuedCertIds, certId]));
    
    setCertSettings(newSettings);
    const cert = certifications.find(c => c.id === certId) || certifications[0];
    setCurrentChapters(cert.chapters);
    setPursuedCertIds(newPursuedIds);
    setExpandedCerts(prev => Array.from(new Set([...prev, certId])));
    setActiveCertId(certId);
    setCurrentView('dashboard');
    setUserProfile(prev => prev ? { ...prev, onboarded: true } : null);
    setTutorMessages([]); // Clear tutor messages on certification change
    setSelectedChapter(null); // Clear selected chapter on certification change
    setShowAddCertWizard(false);

    if (userProfile) {
      await fetch('/api/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: userProfile.name,
          experienceLevel: userProfile.experience_level,
          learningStyle: userProfile.learning_style,
          pursuedCertIds: newPursuedIds,
          certSettings: newSettings
        })
      });
    }

    // Background generation for the first chapter
    if (cert && cert.chapters.length > 0) {
      const firstChapter = cert.chapters[0];
      const cacheKey = `${cert.id}_${firstChapter.id}_${userProfile?.learning_style || 'Reading'}`;
      if (!chapterStudyContent[cacheKey]) {
        generateStudyContent(
          cert.title,
          firstChapter.title,
          firstChapter.summary,
          firstChapter.keyConcepts,
          userProfile?.learning_style || 'Reading'
        ).then(content => {
          setChapterStudyContent(prev => ({ ...prev, [cacheKey]: content }));
        }).catch(err => console.error("Background generation failed for first chapter", err));
      }
    }
  };

  const handleUpdateCustomization = async (avatar?: string, theme?: string) => {
    await fetch('/api/profile/customization', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ avatar, theme })
    });
    setUserProfile(prev => prev ? { ...prev, avatar: avatar || prev.avatar, theme: theme || prev.theme } : null);
  };

  const handlePurchase = async (itemType: string, itemId: string, cost: number) => {
    const res = await fetch('/api/shop/purchase', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemType, itemId, cost })
    });
    if (res.ok) {
      setPurchasedItems(prev => [...prev, { item_type: itemType, item_id: itemId }]);
      setUserProfile(prev => prev ? { ...prev, points: prev.points - cost } : null);
    }
  };

  const toggleChapterCompletion = async (id: number, certId?: string) => {
    const targetCertId = certId || activeCertId;
    if (!targetCertId) return;

    const certCompleted = completedChapters[targetCertId] || [];
    const isCompleted = certCompleted.includes(id);
    const newCertCompleted = isCompleted 
      ? certCompleted.filter(c => c !== id) 
      : [...certCompleted, id];
    
    setCompletedChapters(prev => ({
      ...prev,
      [targetCertId]: newCertCompleted
    }));

    const cert = certifications.find(c => c.id === targetCertId);
    const isCourseCompleted = !isCompleted && cert && newCertCompleted.length === cert.chapters.length;

    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chapterId: id, completed: !isCompleted, certificationId: targetCertId, isCourseCompleted })
    });
    
    if (res.ok) {
      const data = await res.json();
      if (data.pointsAwarded > 0) {
        setUserProfile(prev => prev ? { ...prev, points: prev.points + data.pointsAwarded } : null);
        
        // Hello World! (First lesson ever)
        const totalCompleted = Object.values(completedChapters).reduce((acc, curr: any) => acc + curr.length, 0);
        if (totalCompleted === 0 && !isCompleted) {
          unlockAchievement('hello_world');
        }

        // Night Owl Engineer (2 AM - 5 AM)
        const hour = new Date().getHours();
        if (hour >= 2 && hour < 5 && !isCompleted) {
          unlockAchievement('night_owl');
        }
      }

      // Course Master
      if (isCourseCompleted) {
        unlockAchievement('course_master');
      }
    }
  };

  // Quiz State
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [isQuizLoading, setIsQuizLoading] = useState(false);
  const [showQuizResults, setShowQuizResults] = useState(false);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [showBonusPrompt, setShowBonusPrompt] = useState(false);
  const [isFinalQuiz, setIsFinalQuiz] = useState(false);
  const [finalQuizFeedback, setFinalQuizFeedback] = useState<string | null>(null);

  // Tutor State
  const [tutorMessages, setTutorMessages] = useState<Record<string, {role: 'user' | 'ai', text: string}[]>>({});
  const [activeTutorId, setActiveTutorId] = useState<string | null>(null);
  const [isTutorMenuExpanded, setIsTutorMenuExpanded] = useState(false);
  const [tutorInput, setTutorInput] = useState('');
  const [isTutorLoading, setIsTutorLoading] = useState(false);

  useEffect(() => {
    if (currentView === 'tutor' && !activeTutorId) {
      setActiveTutorId(activeCertId || pursuedCertIds[0] || null);
    }
  }, [currentView, activeTutorId, activeCertId, pursuedCertIds]);

  const startFinalQuiz = async (certId: string, isRetry: boolean = false) => {
    setIsQuizLoading(true);
    setCurrentView('quiz');
    setIsFinalQuiz(true);
    setSelectedChapter(null);
    setFinalQuizFeedback(null);
    setQuizQuestions([]);
    setCurrentQuestionIndex(0);
    setQuizScore(0);
    setShowQuizResults(false);
    setSelectedAnswer(null);
    setUserAnswers([]);
    setShowBonusPrompt(false);

    const cert = certifications.find(c => c.id === certId);
    if (!cert) return;

    const cacheKey = `${certId}_final_quiz`;
    if (!isRetry && cachedQuizQuestions[cacheKey] && cachedQuizQuestions[cacheKey].length >= 20) {
      setQuizQuestions(cachedQuizQuestions[cacheKey]);
      setIsQuizLoading(false);
    } else {
      const allKeyConcepts = cert.chapters.flatMap(c => c.keyConcepts);
      const allSummaries = cert.chapters.map(c => c.summary).join(" ");
      const questions = await generateQuizQuestions(cert.title, "Final Certification Quiz", allSummaries, allKeyConcepts, 20, isRetry);
      if (!isRetry) {
        setCachedQuizQuestions(prev => ({ ...prev, [cacheKey]: questions }));
      }
      setQuizQuestions(questions);
      setIsQuizLoading(false);
    }
  };

  const startQuiz = async (chapter: Chapter, isRetry: boolean = false) => {
    setIsQuizLoading(true);
    setCurrentView('quiz');
    setIsFinalQuiz(false);
    setSelectedChapter(chapter);
    setQuizQuestions([]);
    setCurrentQuestionIndex(0);
    setQuizScore(0);
    setShowQuizResults(false);
    setSelectedAnswer(null);
    setUserAnswers([]);
    setShowBonusPrompt(false);

    // Documentation Skipper
    const studyCacheKey = `${activeCertId}_${chapter.id}`;
    if (!chapterStudyContent[studyCacheKey]) {
      unlockAchievement('doc_skipper');
    }

    const cacheKey = `${activeCertId}_${chapter.id}`;
    if (!isRetry && cachedQuizQuestions[cacheKey] && cachedQuizQuestions[cacheKey].length >= 5) {
      setQuizQuestions(cachedQuizQuestions[cacheKey]);
      setIsQuizLoading(false);
    } else {
      const certTitle = userProfile ? certifications.find(c => c.id === activeCertId)?.title : "Google Cloud Certification";
      const questions = await generateQuizQuestions(certTitle || "Google Cloud", chapter.title, chapter.summary, chapter.keyConcepts, 5, isRetry);
      if (!isRetry) {
        setCachedQuizQuestions(prev => ({ ...prev, [cacheKey]: questions }));
      }
      setQuizQuestions(questions);
      setIsQuizLoading(false);
    }
  };

  const handleAnswerSelect = (index: number) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(index);
    setUserAnswers(prev => {
      const newAnswers = [...prev];
      newAnswers[currentQuestionIndex] = index;
      return newAnswers;
    });
    if (index === quizQuestions[currentQuestionIndex].correctAnswer) {
      setQuizScore(prev => prev + 1);
    }
  };

  const nextQuestion = async () => {
    if (currentQuestionIndex + 1 < quizQuestions.length) {
      setCurrentQuestionIndex(prev => prev + 1);
      setSelectedAnswer(null);
    } else {
      // Check for bonus round
      if (quizQuestions.length === 5 && quizScore === 5) {
        setShowBonusPrompt(true);
        return;
      }

      finishQuiz();
    }
  };

  const finishQuiz = async () => {
    setShowBonusPrompt(false);
    setShowQuizResults(true);

    if (isFinalQuiz) {
      setIsQuizLoading(true);
      const cert = certifications.find(c => c.id === activeCertId);
      const incorrectQuestions = quizQuestions.map((q, idx) => {
        if (userAnswers[idx] !== q.correctAnswer) {
          return {
            question: q.question,
            correctAnswer: q.options[q.correctAnswer],
            userAnswer: userAnswers[idx] !== undefined ? q.options[userAnswers[idx]] : "No Answer"
          };
        }
        return null;
      }).filter(Boolean) as {question: string, correctAnswer: string, userAnswer: string}[];

      const feedback = await generateFinalQuizFeedback(cert?.title || "Google Cloud", quizScore, quizQuestions.length, incorrectQuestions);
      setFinalQuizFeedback(feedback);
      setIsQuizLoading(false);

      if (quizScore === quizQuestions.length) {
        unlockAchievement('perfect_score');
      } else if (quizScore === 0) {
        unlockAchievement('trial_error');
      }

      await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          chapterId: 'final_quiz', 
          score: quizScore, 
          total: quizQuestions.length,
          certificationId: activeCertId
        })
      });
      const res = await fetch('/api/scores');
      const data = await res.json();
      setRecentScores(data);
      return;
    }

    if (selectedChapter && userProfile) {
      // Perfect Score & Trial & Error
      if (quizQuestions.length > 0) {
        const previousAttempts = recentScores.filter(s => s.chapter_id === selectedChapter.id);
        if (previousAttempts.length === 0) {
          if (quizScore === quizQuestions.length) {
            unlockAchievement('perfect_score');
          } else if (quizScore === 0) {
            unlockAchievement('trial_error');
          }
        }
      }

      await fetch('/api/scores', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          chapterId: selectedChapter.id, 
          score: quizScore, 
          total: quizQuestions.length,
          certificationId: activeCertId
        })
      });
      // Refresh recent scores
      const res = await fetch('/api/scores');
      const data = await res.json();
      setRecentScores(data);
    }
  };

  const startBonusRound = async () => {
    setShowBonusPrompt(false);
    setIsQuizLoading(true);
    const certTitle = userProfile ? certifications.find(c => c.id === activeCertId)?.title : "Google Cloud Certification";
    const bonusQuestions = await generateQuizQuestions(certTitle || "Google Cloud", selectedChapter!.title, selectedChapter!.summary, selectedChapter!.keyConcepts, 5, true);
    setQuizQuestions(prev => [...prev, ...bonusQuestions]);
    setCurrentQuestionIndex(prev => prev + 1);
    setSelectedAnswer(null);
    setIsQuizLoading(false);
  };

  const handleTutorSubmitDirect = async (message: string, context: string, targetCertId: string) => {
    setIsTutorLoading(true);
    const certTitle = userProfile ? certifications.find(c => c.id === targetCertId)?.title : "Google Cloud Certification";
    
    setTutorMessages(prev => ({
      ...prev,
      [targetCertId]: [...(prev[targetCertId] || []), { role: 'user', text: message }]
    }));

    const response = await askTutor(message, context, certTitle, userProfile?.learning_style || 'Reading');
    
    setTutorMessages(prev => ({
      ...prev,
      [targetCertId]: [...(prev[targetCertId] || []), { role: 'ai', text: response }]
    }));
    setIsTutorLoading(false);
  };

  const handleTutorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tutorInput.trim() || isTutorLoading || !activeTutorId) return;

    const userMsg = tutorInput;
    setTutorInput('');
    
    const certTitle = userProfile ? certifications.find(c => c.id === activeTutorId)?.title : "Google Cloud Certification";
    const context = selectedChapter && activeTutorId === activeCertId ? selectedChapter.summary : `General ${certTitle} topics`;
    await handleTutorSubmitDirect(userMsg, context, activeTutorId);
  };

  const handleChapterSelect = async (chapter: Chapter, certId?: string) => {
    const targetCertId = certId || activeCertId;
    
    if (targetCertId && targetCertId !== activeCertId) {
      // Switch active certification
      const cert = certifications.find(c => c.id === targetCertId);
      if (cert && userProfile) {
        setActiveCertId(targetCertId);
        setCurrentChapters(cert.chapters);
        
        // Update profile on server
        fetch('/api/profile', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: userProfile.name,
            experienceLevel: userProfile.experience_level,
            learningStyle: userProfile.learning_style
          })
        });
      }
    }

    setSelectedChapter(chapter);
    setCurrentView('chapter');
    
    const cacheKey = `${targetCertId}_${chapter.id}_${userProfile?.learning_style}`;
    
    // Get feedback from previous chapter if it exists
    let previousFeedback: string | undefined = undefined;
    const cert = certifications.find(c => c.id === targetCertId);
    if (cert) {
      const currentIndex = cert.chapters.findIndex(c => c.id === chapter.id);
      if (currentIndex > 0) {
        const previousChapter = cert.chapters[currentIndex - 1];
        previousFeedback = chapterFeedback[`${targetCertId}_${previousChapter.id}`];
      }
    }
    
    // Generate content if not already cached
    if (!chapterStudyContent[cacheKey]) {
      setIsContentLoading(true);
      const certTitle = userProfile ? certifications.find(c => c.id === activeCertId)?.title : "Google Cloud Certification";
      try {
        const content = await generateStudyContent(
          certTitle || "GCP Certification",
          chapter.title,
          chapter.summary,
          chapter.keyConcepts,
          userProfile?.learning_style || 'Reading',
          previousFeedback
        );
        setChapterStudyContent(prev => ({ ...prev, [cacheKey]: content }));
        
        // If learning style is Audio, also generate audio
        if (userProfile?.learning_style === 'Audio') {
          setIsAudioLoading(true);
          try {
            const script = await generateAudioScript(certTitle || "Google Cloud", chapter.title, chapter.summary, chapter.keyConcepts);
            setChapterAudioScript(prev => ({ ...prev, [chapter.id]: script }));
            const audioData = await generateAudio(script, certTitle || "Google Cloud");
            if (audioData) {
              const wavUrl = pcmToWav(audioData);
              setChapterAudio(prev => ({ ...prev, [chapter.id]: wavUrl }));
            }
          } catch (e) {
            console.error("Audio generation failed", e);
          } finally {
            setIsAudioLoading(false);
          }
        }
      } catch (error) {
        console.error("Failed to generate study content", error);
      } finally {
        setIsContentLoading(false);
      }
    } else {
      // Content is already cached, ensure we're not showing a loading state
      setIsContentLoading(false);
      
      // If learning style is Audio and no audio cached, generate it
      if (userProfile?.learning_style === 'Audio' && !chapterAudio[chapter.id]) {
        setIsAudioLoading(true);
        const certTitle = userProfile ? certifications.find(c => c.id === activeCertId)?.title : "Google Cloud Certification";
        try {
          const script = await generateAudioScript(certTitle || "Google Cloud", chapter.title, chapter.summary, chapter.keyConcepts);
          setChapterAudioScript(prev => ({ ...prev, [chapter.id]: script }));
          const audioData = await generateAudio(script, certTitle || "Google Cloud");
          if (audioData) {
            const wavUrl = pcmToWav(audioData);
            setChapterAudio(prev => ({ ...prev, [chapter.id]: wavUrl }));
          }
        } catch (e) {
          console.error("Audio generation failed", e);
        } finally {
          setIsAudioLoading(false);
        }
      }
    }

    // Background generation for the next chapter
    if (cert) {
      const currentIndex = cert.chapters.findIndex(c => c.id === chapter.id);
      if (currentIndex !== -1 && currentIndex + 1 < cert.chapters.length) {
        const nextChapter = cert.chapters[currentIndex + 1];
        const nextCacheKey = `${targetCertId}_${nextChapter.id}_${userProfile?.learning_style || 'Reading'}`;
        const currentFeedback = chapterFeedback[`${targetCertId}_${chapter.id}`];
        if (!chapterStudyContent[nextCacheKey]) {
          generateStudyContent(
            cert.title,
            nextChapter.title,
            nextChapter.summary,
            nextChapter.keyConcepts,
            userProfile?.learning_style || 'Reading',
            currentFeedback
          ).then(content => {
            setChapterStudyContent(prev => ({ ...prev, [nextCacheKey]: content }));
          }).catch(err => console.error("Background generation failed for next chapter", err));
        }
      }
    }

    // Background generation for quiz questions of the current chapter
    const quizCacheKey = `${targetCertId}_${chapter.id}`;
    if (!cachedQuizQuestions[quizCacheKey] || cachedQuizQuestions[quizCacheKey].length < 5) {
      const certTitle = userProfile ? certifications.find(c => c.id === targetCertId)?.title : "Google Cloud Certification";
      generateQuizQuestions(certTitle || "Google Cloud", chapter.title, chapter.summary, chapter.keyConcepts, 5)
        .then(questions => {
          setCachedQuizQuestions(prev => ({ ...prev, [quizCacheKey]: questions }));
        })
        .catch(err => console.error("Background generation failed for quiz questions", err));
    }
  };

  const handleGenerateVideo = async () => {
    if (!selectedChapter || !userProfile) return;
    
    // Check if user has selected a key
    if (typeof (window as any).aistudio !== 'undefined') {
      if (!(await (window as any).aistudio.hasSelectedApiKey())) {
        await (window as any).aistudio.openSelectKey();
      }
    }

    setIsVideoGenerating(true);
    try {
      const prompt = `A professional educational video summary for ${selectedChapter.title} in the context of ${activeCertId}. Summary: ${selectedChapter.summary}`;
      let operation = await startVideoGeneration(prompt);
      
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await pollVideoOperation(operation);
      }
      
      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const apiKey = (process.env as any).API_KEY || (process.env as any).GEMINI_API_KEY;
        const response = await fetch(downloadLink, {
          method: 'GET',
          headers: {
            'x-goog-api-key': apiKey,
          },
        });
        const blob = await response.blob();
        const videoUrl = URL.createObjectURL(blob);
        setChapterVideo(prev => ({ ...prev, [selectedChapter.id]: videoUrl }));
      }
    } catch (error: any) {
      console.error("Video generation failed", error);
      if (error.message?.includes("Requested entity was not found") && typeof (window as any).aistudio !== 'undefined') {
        await (window as any).aistudio.openSelectKey();
      }
    } finally {
      setIsVideoGenerating(false);
    }
  };

  const removeCertification = async (certId: string) => {
    if (!userProfile) return;

    const updatedPursuedIds = pursuedCertIds.filter(id => id !== certId);
    setPursuedCertIds(updatedPursuedIds);
    setExpandedCerts(prev => prev.filter(id => id !== certId));
    
    // Remove from certSettings
    const newSettings = { ...certSettings };
    delete newSettings[certId];
    setCertSettings(newSettings);

    // If we are deleting the currently active certification
    if (activeCertId === certId) {
        if (updatedPursuedIds.length > 0) {
            // Make the first remaining cert the active one
            const newActiveCertId = updatedPursuedIds[0];
            setActiveCertId(newActiveCertId);
            const cert = certifications.find(c => c.id === newActiveCertId);
            if (cert) {
                setCurrentChapters(cert.chapters);
            }
        } else {
            // No certs left, reset to onboarding
            setActiveCertId(null);
            setCurrentChapters([]);
            setShowAddCertWizard(true);
        }
    }

    // Call backend to delete progress for this cert
    try {
      await fetch(`/api/progress/${certId}`, {
          method: 'DELETE',
      });

      // Refresh progress and scores from server to reflect deletion
      fetch('/api/progress').then(res => res.json()).then(setCompletedChapters);
      fetch('/api/scores').then(res => res.json()).then(setRecentScores);
    } catch (error) {
      console.error("Failed to delete progress:", error);
    }

    // Update profile on server
    await fetch('/api/profile', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: userProfile.name,
        experienceLevel: userProfile.experience_level,
        learningStyle: userProfile.learning_style,
        pursuedCertIds: updatedPursuedIds,
        certSettings: newSettings
      })
    });

    setCertToRemove(null);
  };

  const addCertification = () => {
    setShowAddCertWizard(true);
  };

  return (
    <div className={`flex flex-col h-screen w-full overflow-hidden transition-colors duration-300 ${isDarkMode ? 'dark bg-zinc-950 text-zinc-50' : 'bg-zinc-50 text-zinc-900'}`}>
      {/* Unified Header */}
      <header className="h-16 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between px-6 z-20 shrink-0">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentView('profile')}>
            <div className="w-10 h-10 bg-brand-100 dark:bg-brand-900/30 rounded-xl flex items-center justify-center text-2xl overflow-hidden">
              <RobotAvatar type={userProfile?.avatar || '👤'} className="w-8 h-8" />
            </div>
            <div>
              <h1 className="font-bold text-zinc-900 dark:text-zinc-50 leading-tight">
                {userProfile?.name || 'Student'}
              </h1>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Cloud Student</p>
            </div>
          </div>
          
          <div className="h-8 w-px bg-zinc-200 dark:bg-zinc-800 hidden sm:block"></div>

          <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-500 dark:text-zinc-400"
            >
              {isSidebarOpen ? <X size={20} /> : <Menu size={20} />}
            </button>

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => {
                console.log("Toggling dark mode to:", !isDarkMode);
                setIsDarkMode(!isDarkMode);
              }}
              className="p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-lg text-zinc-500 dark:text-zinc-400 transition-colors relative z-50"
              title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
            </motion.button>
          </div>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setCurrentView('shop')}
            className="flex items-center gap-2 bg-amber-100 dark:bg-amber-900/30 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors px-3 py-1.5 rounded-full border border-amber-200 dark:border-amber-800/50 cursor-pointer"
            title="Go to Points Shop"
          >
            <CircleDollarSign size={18} className="text-amber-500 dark:text-amber-400" />
            <span className="font-bold text-amber-700 dark:text-amber-400">{userProfile?.points || 0}</span>
          </button>
          <div className="text-right hidden sm:block">
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Progress</p>
            <p className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{Math.round(((completedChapters[activeCertId || '']?.length || 0) / (currentChapters.length || 1)) * 100)}% Complete</p>
          </div>
          <div className="w-24 h-2 bg-zinc-100 dark:bg-zinc-800 rounded-full overflow-hidden hidden sm:block">
            <div 
              className="h-full bg-brand-500 transition-all duration-500" 
              style={{ width: `${((completedChapters[activeCertId || '']?.length || 0) / (currentChapters.length || 1)) * 100}%` }}
            />
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <motion.aside 
          initial={false}
          animate={{ width: isSidebarOpen ? 300 : 0, opacity: isSidebarOpen ? 1 : 0 }}
          className="bg-white dark:bg-zinc-900 border-r border-zinc-200 dark:border-zinc-800 flex flex-col overflow-hidden shrink-0"
        >
          <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
          <button 
            onClick={() => setCurrentView('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${currentView === 'dashboard' ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
          >
            <LayoutDashboard size={18} />
            Dashboard
          </button>
          <div>
            <button 
              onClick={() => {
                if (pursuedCertIds.length > 1) {
                  setIsTutorMenuExpanded(!isTutorMenuExpanded);
                } else if (pursuedCertIds.length === 1) {
                  setActiveTutorId(pursuedCertIds[0]);
                  setCurrentView('tutor');
                } else {
                  setCurrentView('tutor');
                }
              }}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-lg text-sm font-medium transition-colors ${currentView === 'tutor' ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
            >
              <div className="flex items-center gap-3">
                <MessageSquare size={18} />
                AI Tutor
              </div>
              {pursuedCertIds.length > 1 && (
                <ChevronDown size={16} className={`transition-transform ${isTutorMenuExpanded ? 'rotate-180' : ''}`} />
              )}
            </button>
            {isTutorMenuExpanded && pursuedCertIds.length > 1 && (
              <div className="mt-1 ml-4 pl-4 border-l border-zinc-200 dark:border-zinc-800 space-y-1">
                {certifications.filter(c => pursuedCertIds.includes(c.id)).map(cert => (
                  <button
                    key={`tutor-${cert.id}`}
                    onClick={() => {
                      setActiveTutorId(cert.id);
                      setCurrentView('tutor');
                    }}
                    className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-xs font-medium transition-colors ${currentView === 'tutor' && activeTutorId === cert.id ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
                  >
                    {cert.title.split(' ').slice(1).join(' ')} Tutor
                  </button>
                ))}
              </div>
            )}
          </div>
          <button 
            onClick={() => setCurrentView('profile')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${currentView === 'profile' ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
          >
            <User size={18} />
            Profile
          </button>
          <button 
            onClick={() => setCurrentView('shop')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${currentView === 'shop' ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
          >
            <ShoppingBag size={18} />
            Shop
          </button>
          <button 
            onClick={() => setCurrentView('settings')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${currentView === 'settings' ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
          >
            <Settings size={18} />
            Settings
          </button>
          
          <div className="pt-6 pb-2 px-4">
            <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Certifications</p>
          </div>
          
          {certifications.filter(c => pursuedCertIds.includes(c.id)).map(cert => (
            <div key={cert.id} className="space-y-1">
              <div
                onClick={() => {
                  setExpandedCerts(prev => 
                    prev.includes(cert.id) 
                      ? prev.filter(id => id !== cert.id) 
                      : [...prev, cert.id]
                  );
                }}
                className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer ${activeCertId === cert.id ? 'text-brand-600 dark:text-brand-400' : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
              >
                <div className={`w-1.5 h-1.5 rounded-full ${activeCertId === cert.id ? 'bg-brand-500' : 'bg-transparent'}`} />
                <span className="flex-1 text-left truncate">{cert.title.replace('Professional ', '').replace('Associate ', '')}</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setCertToRemove(cert.id);
                    }}
                    className="p-1 rounded-md hover:bg-red-100 dark:hover:bg-red-500/20 text-zinc-400 dark:text-zinc-500 hover:text-red-500 dark:hover:text-red-400 z-10"
                    title="Remove Certification"
                  >
                    <Trash2 size={14} />
                  </button>
                  <motion.div
                    animate={{ rotate: expandedCerts.includes(cert.id) ? 90 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    <ChevronRight size={14} />
                  </motion.div>
                </div>
              </div>

              <AnimatePresence>
                {expandedCerts.includes(cert.id) && (
                  <motion.div
                    key="content"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden pl-4 space-y-1"
                  >
                    {cert.chapters.map(chapter => (
                      <button
                        key={`${cert.id}-${chapter.id}`}
                        onClick={() => handleChapterSelect(chapter, cert.id)}
                        className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-xs font-medium transition-colors group ${selectedChapter?.id === chapter.id && activeCertId === cert.id && currentView === 'chapter' ? 'bg-brand-50 dark:bg-brand-500/10 text-brand-700 dark:text-brand-400' : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50'}`}
                      >
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[8px] ${(completedChapters[cert.id] || []).includes(chapter.id) ? 'bg-brand-500 border-brand-500 text-white' : 'border-zinc-300 dark:border-zinc-700'}`}>
                          {(completedChapters[cert.id] || []).includes(chapter.id) ? <CheckCircle2 size={10} /> : chapter.id}
                        </div>
                        <span className="truncate flex-1 text-left">{chapter.title}</span>
                      </button>
                    ))}
                    <button
                      key={`${cert.id}-final-quiz`}
                      onClick={() => {
                        if (activeCertId !== cert.id) {
                          setActiveCertId(cert.id);
                        }
                        startFinalQuiz(cert.id);
                      }}
                      className={`w-full flex items-center gap-3 px-4 py-2 rounded-lg text-xs font-bold transition-colors group ${isFinalQuiz && activeCertId === cert.id && currentView === 'quiz' ? 'bg-brand-500 text-white' : 'text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-500/10'}`}
                    >
                      <div className={`w-4 h-4 rounded-full border flex items-center justify-center text-[8px] ${isFinalQuiz && activeCertId === cert.id && currentView === 'quiz' ? 'border-white' : 'border-brand-300 dark:border-brand-700'}`}>
                        <GraduationCap size={10} />
                      </div>
                      <span className="truncate flex-1 text-left">Final Quiz</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}

          <button 
            onClick={addCertification}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors mt-2"
          >
            <PlusCircle size={18} />
            Add Certification to Curriculum
          </button>
        </nav>
      </motion.aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* View Content */}
        <div className="flex-1 overflow-y-auto p-6 lg:p-10">
          <AnimatePresence mode="wait">
            {currentView === 'intro' && (
              <IntroPage 
                key="intro" 
                onStart={() => setCurrentView('onboarding')} 
                isDarkMode={isDarkMode}
                setIsDarkMode={setIsDarkMode}
              />
            )}

            {currentView === 'onboarding' && (
              <OnboardingWizard key="onboarding" onComplete={handleOnboardingComplete} />
            )}

            {showAddCertWizard && (
              <AddCertWizard 
                key="add-cert"
                onComplete={handleAddCertComplete} 
                onCancel={() => setShowAddCertWizard(false)} 
                pursuedCertIds={pursuedCertIds} 
                isInitialSetup={currentView === 'onboarding'}
              />
            )}

            {currentView === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto space-y-10"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Welcome back, {userProfile?.name || 'Engineer'}</h2>
                    <p className="text-zinc-500 dark:text-zinc-400">Cloud Student</p>
                  </div>
                </div>

                {/* Resume Journey Card */}
                {activeCertId && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="relative overflow-hidden bg-emerald-600 dark:bg-emerald-700 rounded-[32px] p-8 md:p-12 text-white shadow-2xl shadow-emerald-500/20"
                  >
                    <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
                      <div className="space-y-6 max-w-xl">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 bg-white/20 backdrop-blur-md border border-white/30 rounded-full">
                          <Zap size={14} className="fill-white" />
                          <span className="text-[10px] font-black uppercase tracking-widest">Resume Your Journey</span>
                        </div>
                        
                        <h3 className="text-4xl md:text-5xl font-bold leading-[1.1] tracking-tight">
                          Ready to pick up where you left off?
                        </h3>
                        
                        {(() => {
                          const nextChapter = getNextChapters(activeCertId)[0];
                          if (nextChapter) {
                            return (
                              <p className="text-emerald-50 font-medium text-lg opacity-90">
                                Next up: Chapter {nextChapter.id} - {nextChapter.title}
                              </p>
                            );
                          }
                          return (
                            <p className="text-emerald-50 font-medium text-lg opacity-90">
                              You've completed all current chapters! Ready for the final quiz?
                            </p>
                          );
                        })()}
                      </div>

                      <div className="shrink-0">
                        {(() => {
                          const nextChapter = getNextChapters(activeCertId)[0];
                          if (nextChapter) {
                            return (
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                onClick={() => handleChapterSelect(nextChapter, activeCertId)}
                                className="group flex items-center gap-3 px-8 py-5 bg-white text-emerald-600 rounded-3xl font-bold text-xl shadow-xl hover:shadow-2xl transition-all"
                              >
                                {Object.values(completedChapters).every(chapters => chapters.length === 0) ? "Start Learning" : "Continue Learning"}
                                <ChevronRight size={24} className="group-hover:translate-x-1 transition-transform" />
                              </motion.button>
                            );
                          }
                          return (
                            <button
                              onClick={() => startFinalQuiz(activeCertId)}
                              className="group flex items-center gap-3 px-8 py-5 bg-white text-emerald-600 rounded-3xl font-bold text-xl shadow-xl hover:shadow-2xl transition-all"
                            >
                              Take Final Quiz
                              <GraduationCap size={24} className="group-hover:translate-x-1 transition-transform" />
                            </button>
                          );
                        })()}
                      </div>
                    </div>

                    {/* Decorative background elements */}
                    <div className="absolute -right-16 -top-16 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
                    <div className="absolute -left-16 -bottom-16 w-64 h-64 bg-emerald-400/20 rounded-full blur-3xl" />
                  </motion.div>
                )}

                {/* Study Plan Summary */}
                <div className="space-y-6">
                  <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Personalized Study Plans</h3>
                  {certifications.filter(c => pursuedCertIds.includes(c.id)).map(cert => {
                    const pace = getStudyPace(cert.id);
                    const weeklyGoal = getWeeklyGoal(cert.id);
                    const certChapters = cert.chapters;
                    const completedCount = completedChapters[cert.id]?.length || 0;
                    const totalChapters = certChapters.length;
                    const completionPercentage = Math.round((completedCount / (totalChapters || 1)) * 100);

                    return (
                      <div key={cert.id} className="p-8 bg-zinc-900 dark:bg-zinc-950 rounded-3xl text-white shadow-xl overflow-hidden relative border border-zinc-800">
                        <div className="relative z-10 space-y-6">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                              <h3 className="text-sm font-bold uppercase tracking-widest text-zinc-400 dark:text-zinc-500">{cert.title}</h3>
                            </div>
                            <span className="px-3 py-1 bg-white/10 rounded-full text-[10px] font-bold uppercase tracking-wider border border-white/10">
                              {certSettings[cert.id]?.exam_timeline} Timeline
                            </span>
                          </div>
                          
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
                            <div className="space-y-1">
                              <p className="text-zinc-500 dark:text-zinc-600 text-[10px] uppercase font-bold tracking-widest">Weekly Target</p>
                              <p className="text-2xl font-black">{pace?.chaptersPerWeek} <span className="text-xs font-normal text-zinc-400">Chapters</span></p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-zinc-500 dark:text-zinc-600 text-[10px] uppercase font-bold tracking-widest">Study Load</p>
                              <p className="text-2xl font-black">{certSettings[cert.id]?.weekly_hours} <span className="text-xs font-normal text-zinc-400">Hours/wk</span></p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-zinc-500 dark:text-zinc-600 text-[10px] uppercase font-bold tracking-widest">Pace</p>
                              <p className="text-2xl font-black">{pace?.hoursPerChapter} <span className="text-xs font-normal text-zinc-400">h/Chapter</span></p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-zinc-500 dark:text-zinc-600 text-[10px] uppercase font-bold tracking-widest">Completion</p>
                              <p className="text-2xl font-black">{completionPercentage}%</p>
                            </div>
                          </div>

                          <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center gap-4">
                            <div className="flex-1 w-full">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-medium text-zinc-400">Overall Curriculum Progress</span>
                                <span className="text-xs font-bold">{completedCount} / {totalChapters} Chapters</span>
                              </div>
                              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${completionPercentage}%` }}
                                  className="h-full bg-brand-500"
                                />
                              </div>
                            </div>
                            <div className="flex items-center gap-3 w-full sm:w-auto">
                              <div className="px-4 py-2 bg-brand-500/10 border border-brand-500/20 rounded-xl text-center flex-1 sm:flex-none">
                                <p className="text-[10px] font-bold text-brand-400 uppercase tracking-widest">Weekly Goal</p>
                                <p className="text-lg font-black text-brand-500">{weeklyGoal?.target} <span className="text-[10px] font-normal">Ch.</span></p>
                              </div>
                              <button 
                                onClick={() => setCurrentView('plan')}
                                className="px-4 py-2 bg-white text-zinc-900 rounded-xl text-xs font-bold hover:bg-zinc-100 transition-colors flex items-center gap-2 whitespace-nowrap"
                              >
                                View Full Plan
                                <ChevronRight size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                        {/* Decorative background elements */}
                        <div className="absolute -right-20 -top-20 w-64 h-64 bg-brand-600/20 rounded-full blur-3xl" />
                        <div className="absolute -left-20 -bottom-20 w-64 h-64 bg-emerald-600/10 rounded-full blur-3xl" />
                      </div>
                    )
                  })}
                </div>

                {/* Personalized Tip */}
                <motion.div 
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="p-6 bg-brand-50 dark:bg-brand-500/10 border border-brand-100 dark:border-brand-500/20 rounded-2xl flex items-start gap-4"
                >
                  <div className="w-10 h-10 bg-brand-500 text-white rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-brand-200 dark:shadow-none">
                    <Lightbulb size={20} />
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-bold text-brand-900 dark:text-brand-400 text-sm">Study Strategy for {userProfile?.learning_style} Learners</h4>
                    <p className="text-sm text-brand-700 dark:text-brand-300 leading-relaxed">{getStudyTip()}</p>
                  </div>
                </motion.div>

                <div className="space-y-4">
                  <h3 className="font-bold text-zinc-900 dark:text-zinc-50 text-lg">Recent Quiz Performance</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {recentScores.length > 0 ? (
                      recentScores.slice(0, 4).map((score, idx) => {
                        const isFinal = score.chapter_id === 'final_quiz';
                        const chapter = isFinal ? null : certifications.flatMap(c => c.chapters).find(c => c.id === score.chapter_id);
                        const percentage = Math.round((score.score / score.total) * 100);
                        const isPerfect = percentage === 100;
                        const needsReview = percentage < 70;
                        
                        return (
                          <div key={idx} className="p-4 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-800 flex flex-col gap-4">
                            <div className="flex items-start justify-between">
                              <div>
                                <p className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">{isFinal ? 'Certification' : `Chapter ${score.chapter_id}`}</p>
                                <p className="font-bold text-zinc-900 dark:text-zinc-50">{isFinal ? 'Final Quiz' : (chapter?.title || 'Unknown Chapter')}</p>
                              </div>
                              <div className={`px-2 py-1 rounded-md text-sm font-bold ${isPerfect ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400' : 'bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-400'}`}>
                                {score.score}/{score.total}
                              </div>
                            </div>
                            
                            {needsReview ? (
                              <div className="space-y-3">
                                <div className="text-sm text-zinc-600 dark:text-zinc-400 bg-zinc-50 dark:bg-zinc-800/50 p-3 rounded-lg border border-zinc-100 dark:border-zinc-800">
                                  <p className="font-medium text-zinc-900 dark:text-zinc-100 mb-1 flex items-center gap-2">
                                    <Lightbulb size={14} className="text-brand-500" />
                                    Review Suggestion
                                  </p>
                                  <p>Focus on: <span className="italic">{isFinal ? 'All Topics' : chapter?.keyConcepts.slice(0, 2).join(', ')}</span></p>
                                </div>
                                <button 
                                  onClick={() => {
                                    setActiveCertId(score.certification_id);
                                    if (isFinal) {
                                      startFinalQuiz(score.certification_id);
                                    } else {
                                      setSelectedChapter(chapter || null);
                                      setCurrentView('quiz');
                                    }
                                  }}
                                  className="w-full py-2 bg-brand-50 hover:bg-brand-100 dark:bg-brand-500/10 dark:hover:bg-brand-500/20 text-brand-700 dark:text-brand-400 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 border border-brand-200 dark:border-brand-500/30"
                                >
                                  <RefreshCw size={16} />
                                  Retake Quiz
                                </button>
                              </div>
                            ) : (
                              <div className="space-y-3">
                                <div className="text-sm text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10 p-3 rounded-lg border border-emerald-100 dark:border-emerald-500/20">
                                  <p className="font-medium mb-1 flex items-center gap-2">
                                    <CheckCircle2 size={14} />
                                    Great Job!
                                  </p>
                                  <p className="text-emerald-600 dark:text-emerald-500">You have a strong grasp of these concepts.</p>
                                </div>
                                {!isPerfect && (
                                  <button 
                                    onClick={() => {
                                      setActiveCertId(score.certification_id);
                                      if (isFinal) {
                                        startFinalQuiz(score.certification_id);
                                      } else {
                                        setSelectedChapter(chapter || null);
                                        setCurrentView('quiz');
                                      }
                                    }}
                                    className="w-full py-2 bg-zinc-50 hover:bg-zinc-100 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-zinc-600 dark:text-zinc-400 text-sm font-medium rounded-lg transition-colors flex items-center justify-center gap-2 border border-zinc-200 dark:border-zinc-700"
                                  >
                                    <RefreshCw size={16} />
                                    Try for 100%
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="col-span-full p-8 bg-zinc-100 dark:bg-zinc-900 rounded-2xl text-center text-zinc-500 dark:text-zinc-400 italic">
                        No quiz scores yet. Start a chapter to test your knowledge!
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h3 className="font-bold text-zinc-900 dark:text-zinc-50 text-xl">Continue Learning</h3>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">Next steps based on your personalized plan</p>
                    </div>
                    <span className="text-[10px] font-black text-brand-600 dark:text-brand-400 bg-brand-50 dark:bg-brand-500/10 px-3 py-1 rounded-full uppercase tracking-widest border border-brand-100 dark:border-brand-500/20">
                      Recommended
                    </span>
                  </div>
                  
                  <div>
                    {pursuedCertIds.map(certId => {
                      const cert = certifications.find(c => c.id === certId);
                      if (!cert) return null;
                      const nextChapters = getNextChaptersWithWeek(certId);
                      const studyPace = getStudyPace(certId);

                      return (
                        <div key={certId}>
                          <h4 className="font-bold text-zinc-800 dark:text-zinc-200 mt-6 mb-2 text-base">{cert.title}</h4>
                          <div className="grid grid-cols-1 gap-4">
                            {nextChapters.length > 0 ? (
                              nextChapters.map((chapter, index) => (
                                <motion.button 
                                  key={`${certId}-${chapter.id}`}
                                  initial={{ opacity: 0, x: -20 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{ delay: index * 0.1 }}
                                  onClick={() => handleChapterSelect(chapter, cert.id)}
                                  className="flex items-center justify-between p-5 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200 dark:border-zinc-800 hover:border-brand-500 dark:hover:border-brand-500 hover:shadow-md transition-all group relative overflow-hidden"
                                >
                                  <div className="flex items-center gap-5 relative z-10">
                                    <div className="flex flex-col items-center">
                                      <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-black text-lg transition-colors ${(completedChapters[cert.id] || []).includes(chapter.id) ? 'bg-brand-500 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500 group-hover:bg-brand-50 dark:group-hover:bg-brand-500/20 group-hover:text-brand-600 dark:group-hover:text-brand-400'}`}>
                                        {chapter.id}
                                      </div>
                                      {chapter.week && (
                                        <span className="text-[9px] font-black text-zinc-400 dark:text-zinc-500 mt-1 uppercase tracking-tighter">Week {chapter.week}</span>
                                      )}
                                    </div>
                                    <div className="text-left">
                                      <p className="font-bold text-zinc-900 dark:text-zinc-50 group-hover:text-brand-700 dark:group-hover:text-brand-400 transition-colors">{chapter.title}</p>
                                      <p className="text-xs text-zinc-500 dark:text-zinc-400 line-clamp-1 max-w-md">{chapter.summary}</p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-3 relative z-10">
                                    <div className="hidden sm:flex flex-col items-end">
                                      <span className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Est. Time</span>
                                      <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">{studyPace?.hoursPerChapter}h</span>
                                    </div>
                                    <div className="w-8 h-8 rounded-full bg-zinc-50 dark:bg-zinc-800 flex items-center justify-center text-zinc-300 dark:text-zinc-600 group-hover:bg-brand-500 group-hover:text-white transition-all">
                                      <ChevronRight size={18} />
                                    </div>
                                  </div>
                                  {/* Hover background effect */}
                                  <div className="absolute inset-0 bg-gradient-to-r from-brand-50/0 to-brand-50/50 dark:from-brand-500/0 dark:to-brand-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                </motion.button>
                              ))
                            ) : (
                              <motion.div 
                                initial={{ scale: 0.9, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                className="p-12 bg-emerald-50 dark:bg-emerald-500/10 rounded-3xl border border-emerald-100 dark:border-emerald-500/20 text-center space-y-4"
                              >
                                <div className="w-20 h-20 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto shadow-lg shadow-emerald-200 dark:shadow-none">
                                  <CheckCircle2 size={40} />
                                </div>
                                <div className="space-y-2">
                                  <h4 className="text-2xl font-black text-emerald-900 dark:text-emerald-400 uppercase tracking-tight">Curriculum Mastered!</h4>
                                  <p className="text-emerald-700 dark:text-emerald-300 max-w-md mx-auto">
                                    Incredible work! You've completed every chapter in your study plan for this certification.
                                  </p>
                                </div>
                              </motion.div>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </motion.div>
            )}

            {currentView === 'plan' && (
              <motion.div 
                key="plan"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="max-w-4xl mx-auto space-y-8"
              >
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setCurrentView('dashboard')}
                    className="w-10 h-10 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl flex items-center justify-center text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-50 transition-colors"
                  >
                    <ArrowLeft size={20} />
                  </button>
                  <div className="space-y-1">
                    <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Your Study Plan</h2>
                    <p className="text-zinc-500 dark:text-zinc-400">A week-by-week breakdown of your certification journey.</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-6">
                  {activeCertId && getStudyPlan(activeCertId).map((weekData) => (
                    <div key={weekData.week} className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-3xl overflow-hidden shadow-sm">
                      <div className="px-6 py-4 bg-zinc-50 dark:bg-zinc-800/50 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                        <h3 className="font-black text-zinc-900 dark:text-zinc-50 uppercase tracking-widest text-sm">Week {weekData.week}</h3>
                        <span className="text-xs font-bold text-zinc-400 dark:text-zinc-500">{weekData.chapters.length} Chapters</span>
                      </div>
                      <div className="p-6 space-y-4">
                        {weekData.chapters.map((chapter) => (
                          <div 
                            key={`${activeCertId}-${chapter.id}`}
                            className={`flex items-center justify-between p-4 rounded-2xl border transition-all ${(completedChapters[activeCertId || ''] || []).includes(chapter.id) ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-100 dark:border-emerald-500/20' : 'bg-white dark:bg-zinc-800/50 border-zinc-100 dark:border-zinc-800'}`}
                          >
                            <div className="flex items-center gap-4">
                              <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold ${(completedChapters[activeCertId || ''] || []).includes(chapter.id) ? 'bg-emerald-500 text-white' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-400 dark:text-zinc-500'}`}>
                                {chapter.id}
                              </div>
                              <div>
                                <p className={`font-bold ${(completedChapters[activeCertId || ''] || []).includes(chapter.id) ? 'text-emerald-900 dark:text-emerald-400' : 'text-zinc-900 dark:text-zinc-50'}`}>{chapter.title}</p>
                                <p className="text-xs text-zinc-500 dark:text-zinc-400">{chapter.summary}</p>
                              </div>
                            </div>
                            {(completedChapters[activeCertId || ''] || []).includes(chapter.id) ? (
                              <div className="w-6 h-6 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center">
                                <CheckCircle2 size={14} />
                              </div>
                            ) : (
                              <button 
                                onClick={() => handleChapterSelect(chapter, activeCertId || undefined)}
                                className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-300"
                              >
                                Start
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {currentView === 'chapter' && selectedChapter && (
              <motion.div 
                key="chapter"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="w-full mx-auto space-y-8"
              >
                <div className="flex items-center justify-between">
                  <button 
                    onClick={() => setCurrentView('dashboard')}
                    className="flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-50"
                  >
                    <ArrowLeft size={16} />
                    Back to Dashboard
                  </button>
                  <button 
                    onClick={() => toggleChapterCompletion(selectedChapter.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${(completedChapters[activeCertId || ''] || []).includes(selectedChapter.id) ? 'bg-brand-500 text-white' : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800'}`}
                  >
                    {(completedChapters[activeCertId || ''] || []).includes(selectedChapter.id) ? (
                      <>
                        <CheckCircle2 size={16} />
                        Completed
                      </>
                    ) : (
                      'Mark as Complete'
                    )}
                  </button>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 rounded-full text-[10px] font-bold uppercase tracking-wider">Chapter {selectedChapter.id}</span>
                    <h2 className="text-4xl font-bold text-zinc-900 dark:text-zinc-50">{selectedChapter.title}</h2>
                  </div>
                  <p className="text-xl text-zinc-600 dark:text-zinc-400 leading-relaxed">{selectedChapter.summary}</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  <div className="lg:col-span-2 space-y-8">
                    {/* Audio Player Section */}
                    {userProfile?.learning_style === 'Audio' && (
                      <div className="p-6 bg-brand-50 dark:bg-brand-500/10 border border-brand-100 dark:border-brand-500/20 rounded-3xl space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-brand-900 dark:text-brand-400 flex items-center gap-2">
                            <Headphones size={18} />
                            Audio Study Summary
                          </h3>
                          {isAudioLoading && <RefreshCw size={14} className="animate-spin text-brand-500" />}
                        </div>
                        {chapterAudio[selectedChapter.id] ? (
                          <div className="space-y-4">
                            <audio key={chapterAudio[selectedChapter.id]} controls className="w-full h-10 rounded-lg">
                              <source src={chapterAudio[selectedChapter.id]} type="audio/wav" />
                              Your browser does not support the audio element.
                            </audio>
                            {chapterAudioScript[selectedChapter.id] && (
                              <div className="mt-4 p-4 bg-white/60 dark:bg-zinc-900/60 rounded-xl border border-brand-100/50 dark:border-brand-500/10">
                                <h4 className="text-sm font-bold text-brand-800 dark:text-brand-300 mb-2 flex items-center gap-2">
                                  <BookOpen size={14} />
                                  Audio Transcript
                                </h4>
                                <div className="prose dark:prose-invert prose-sm max-w-none text-zinc-700 dark:text-zinc-300 h-48 overflow-y-auto pr-2 custom-scrollbar">
                                  <Markdown>{chapterAudioScript[selectedChapter.id]}</Markdown>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="p-4 bg-white/50 dark:bg-zinc-900/50 rounded-xl text-center text-sm text-zinc-500 italic">
                            {isAudioLoading || isContentLoading ? (
                              <div className="flex items-center justify-center gap-2">
                                <RefreshCw size={14} className="animate-spin" />
                                Preparing your audio study session...
                              </div>
                            ) : "Audio summary not available."}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Video Player Section */}
                    {userProfile?.learning_style === 'Video' && (
                      <div className="p-6 bg-zinc-900 rounded-3xl border border-white/10 space-y-4 shadow-xl">
                        <div className="flex items-center justify-between">
                          <h3 className="font-bold text-white flex items-center gap-2">
                            <PlayCircle size={18} className="text-brand-500" />
                            AI Video Summary
                          </h3>
                          {isVideoGenerating && <RefreshCw size={14} className="animate-spin text-brand-500" />}
                        </div>
                        
                        {chapterVideo[selectedChapter.id] ? (
                          <div className="aspect-video rounded-2xl overflow-hidden bg-black border border-white/5 shadow-2xl">
                            <video key={chapterVideo[selectedChapter.id]} controls className="w-full h-full">
                              <source src={chapterVideo[selectedChapter.id]} type="video/mp4" />
                            </video>
                          </div>
                        ) : (
                          <div className="aspect-video rounded-2xl bg-zinc-800 flex flex-col items-center justify-center gap-4 p-8 text-center border border-dashed border-white/10">
                            {isVideoGenerating ? (
                              <div className="space-y-4">
                                <div className="w-12 h-12 border-4 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto" />
                                <div className="space-y-1">
                                  <p className="text-white font-bold">Generating Video...</p>
                                  <p className="text-zinc-400 text-xs">This usually takes about 30-60 seconds.</p>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="w-16 h-16 bg-zinc-700/50 rounded-full flex items-center justify-center text-zinc-500">
                                  <PlayCircle size={32} />
                                </div>
                                <div className="space-y-2">
                                  <p className="text-white font-bold">Generate AI Video Summary</p>
                                  <p className="text-zinc-400 text-xs max-w-xs">Create a personalized AI video summary for this chapter using Veo.</p>
                                  <p className="text-zinc-500 text-[10px] max-w-xs italic">Note: AI-generated videos are currently limited to ~10 second high-impact summaries.</p>
                                </div>
                                <button 
                                  onClick={handleGenerateVideo}
                                  className="px-6 py-2 bg-brand-500 text-white rounded-xl text-sm font-bold hover:bg-brand-600 transition-all shadow-lg shadow-brand-500/20"
                                >
                                  Generate Video
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Study Material */}
                    <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-sm">
                      <div className="p-6 border-b border-zinc-100 dark:border-zinc-800 flex items-center justify-between bg-zinc-50/50 dark:bg-zinc-800/50">
                        <h3 className="font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                          <BookOpen size={18} className="text-brand-500" />
                          Detailed Study Material
                        </h3>
                        <div className="flex items-center gap-4">
                          {chapterStudyContent[`${activeCertId}_${selectedChapter.id}_${userProfile?.learning_style}`] && !isContentLoading && (
                            <button 
                              onClick={async () => {
                                const cacheKey = `${activeCertId}_${selectedChapter.id}_${userProfile?.learning_style}`;
                                // Clear cache for this chapter
                                setChapterStudyContent(prev => {
                                  const next = { ...prev };
                                  delete next[cacheKey];
                                  return next;
                                });
                                
                                // Trigger a fresh generation
                                setIsContentLoading(true);
                                const certTitle = userProfile ? certifications.find(c => c.id === activeCertId)?.title : "Google Cloud Certification";
                                
                                // Get feedback from previous chapter if it exists
                                let previousFeedback: string | undefined = undefined;
                                const cert = certifications.find(c => c.id === activeCertId);
                                if (cert) {
                                  const currentIndex = cert.chapters.findIndex(c => c.id === selectedChapter.id);
                                  if (currentIndex > 0) {
                                    const previousChapter = cert.chapters[currentIndex - 1];
                                    previousFeedback = chapterFeedback[`${activeCertId}_${previousChapter.id}`];
                                  }
                                }

                                try {
                                  const content = await generateStudyContent(
                                    certTitle || "GCP Certification",
                                    selectedChapter.title,
                                    selectedChapter.summary,
                                    selectedChapter.keyConcepts,
                                    userProfile?.learning_style || 'Reading',
                                    previousFeedback
                                  );
                                  setChapterStudyContent(prev => ({ ...prev, [cacheKey]: content }));
                                } catch (error) {
                                  console.error("Failed to regenerate study content", error);
                                } finally {
                                  setIsContentLoading(false);
                                }
                              }}
                              className="text-xs text-zinc-500 hover:text-brand-600 dark:text-zinc-400 dark:hover:text-brand-400 font-medium flex items-center gap-1 transition-colors"
                              title="Regenerate content"
                            >
                              <RefreshCw size={12} />
                              Regenerate
                            </button>
                          )}
                          {isContentLoading && (
                            <div className="flex items-center gap-2 text-xs text-brand-600 dark:text-brand-400 font-medium">
                              <RefreshCw size={14} className="animate-spin" />
                              Generating...
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="p-8">
                        {isContentLoading ? (
                          <div className="space-y-6 py-10">
                            <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded-full w-3/4 animate-pulse" />
                            <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded-full w-full animate-pulse" />
                            <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded-full w-5/6 animate-pulse" />
                            <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded-full w-2/3 animate-pulse" />
                            <div className="h-4 bg-zinc-100 dark:bg-zinc-800 rounded-full w-full animate-pulse" />
                          </div>
                        ) : chapterStudyContent[`${activeCertId}_${selectedChapter.id}_${userProfile?.learning_style}`] ? (
                          <div className="prose dark:prose-invert">
                            <Markdown 
                              remarkPlugins={[remarkGfm]}
                              components={{
                                table: ({node, ...props}) => (
                                  <div className="overflow-x-auto my-6 rounded-xl border border-zinc-200 dark:border-zinc-800">
                                    <table className="w-full border-collapse" {...props} />
                                  </div>
                                ),
                                code: ({node, className, children, ...props}) => {
                                  const match = /language-(\w+)/.exec(className || '');
                                  if (match && match[1] === 'mermaid') {
                                    return <Mermaid chart={String(children).replace(/\n$/, '')} />;
                                  }
                                  return (
                                    <code className={className} {...props}>
                                      {children}
                                    </code>
                                  );
                                }
                              }}
                            >
                              {chapterStudyContent[`${activeCertId}_${selectedChapter.id}_${userProfile?.learning_style}`]}
                            </Markdown>
                          </div>
                        ) : (
                          <div className="text-center py-10 space-y-4">
                            <p className="text-zinc-500 dark:text-zinc-400 italic">Failed to load detailed content.</p>
                            <button 
                              onClick={() => handleChapterSelect(selectedChapter)}
                              className="text-brand-600 dark:text-brand-400 font-bold hover:underline"
                            >
                              Try generating again
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Feedback Box */}
                    <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 shadow-sm space-y-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                          <MessageSquare size={18} className="text-brand-500" />
                          Provide Feedback
                        </h3>
                      </div>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">
                        Help us improve! Your feedback will be used to adjust the content of the next chapter, or you can regenerate this chapter with your feedback.
                      </p>
                      <textarea
                        value={feedbackInput}
                        onChange={(e) => setFeedbackInput(e.target.value)}
                        placeholder="e.g., Make it simpler, add more examples, use a more professional tone..."
                        className="w-full p-4 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 focus:ring-2 focus:ring-brand-500 outline-none resize-none h-24 text-sm"
                      />
                      <div className="flex flex-wrap items-center gap-4">
                        <button
                          onClick={() => {
                            if (!feedbackInput.trim()) return;
                            setChapterFeedback(prev => ({ ...prev, [`${activeCertId}_${selectedChapter.id}`]: feedbackInput }));
                            setFeedbackInput('');
                          }}
                          className="px-4 py-2 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 rounded-lg text-sm font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
                        >
                          Save for Next Chapter
                        </button>
                        <button
                          onClick={async () => {
                            if (!feedbackInput.trim()) return;
                            setIsRegeneratingWithFeedback(true);
                            setChapterFeedback(prev => ({ ...prev, [`${activeCertId}_${selectedChapter.id}`]: feedbackInput }));
                            
                            const cacheKey = `${activeCertId}_${selectedChapter.id}_${userProfile?.learning_style}`;
                            setIsContentLoading(true);
                            const certTitle = userProfile ? certifications.find(c => c.id === activeCertId)?.title : "Google Cloud Certification";
                            try {
                              const content = await generateStudyContent(
                                certTitle || "GCP Certification",
                                selectedChapter.title,
                                selectedChapter.summary,
                                selectedChapter.keyConcepts,
                                userProfile?.learning_style || 'Reading',
                                feedbackInput
                              );
                              setChapterStudyContent(prev => ({ ...prev, [cacheKey]: content }));
                              setFeedbackInput('');
                            } catch (error) {
                              console.error("Failed to regenerate study content with feedback", error);
                            } finally {
                              setIsContentLoading(false);
                              setIsRegeneratingWithFeedback(false);
                            }
                          }}
                          disabled={isRegeneratingWithFeedback}
                          className="px-4 py-2 bg-brand-500 text-white rounded-lg text-sm font-bold hover:bg-brand-600 transition-colors disabled:opacity-50 flex items-center gap-2"
                        >
                          {isRegeneratingWithFeedback ? <RefreshCw size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                          Regenerate This Chapter
                        </button>
                      </div>
                      {chapterFeedback[`${activeCertId}_${selectedChapter.id}`] && (
                        <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 rounded-lg text-xs font-medium flex items-start gap-2">
                          <CheckCircle2 size={14} className="shrink-0 mt-0.5" />
                          <p>Feedback saved: "{chapterFeedback[`${activeCertId}_${selectedChapter.id}`]}"</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="space-y-8">
                    {/* Key Concepts */}
                    <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-4 shadow-sm">
                      <h3 className="font-bold text-zinc-900 dark:text-zinc-50 flex items-center gap-2">
                        <div className="w-1.5 h-6 bg-brand-500 rounded-full" />
                        Key Concepts
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {selectedChapter.keyConcepts.map(concept => (
                          <span key={concept} className="px-3 py-1.5 bg-zinc-50 dark:bg-zinc-800/50 border border-zinc-100 dark:border-zinc-800 rounded-lg text-xs font-medium text-zinc-700 dark:text-zinc-300">
                            {concept}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Action Card */}
                    <div className="bg-zinc-900 dark:bg-zinc-950 rounded-3xl p-8 text-white space-y-6 border border-zinc-800 shadow-xl relative overflow-hidden">
                      <div className="relative z-10 space-y-6">
                        <div>
                          <h3 className="font-bold text-xl">Practice & Learn</h3>
                          <p className="text-zinc-400 text-sm mt-1">Use AI to test your knowledge or get a deep dive.</p>
                        </div>
                        <div className="space-y-3">
                          <button 
                            onClick={() => startQuiz(selectedChapter)}
                            className="w-full py-5 px-8 bg-brand-500 hover:bg-brand-600 rounded-2xl font-bold transition-all shadow-lg shadow-brand-500/20 flex items-center justify-center gap-3"
                          >
                            <GraduationCap size={20} />
                            Start Chapter Quiz
                          </button>
                          <button 
                            onClick={() => {
                              if (activeCertId) {
                                setActiveTutorId(activeCertId);
                                setCurrentView('tutor');
                                const certTitle = userProfile ? certifications.find(c => c.id === activeCertId)?.title : "Google Cloud Certification";
                                const initialMsg = `I want to study Chapter ${selectedChapter.id}: ${selectedChapter.title} for the ${certTitle} certification. Can you give me a deep dive into the most important concepts?`;
                                handleTutorSubmitDirect(initialMsg, selectedChapter.summary, activeCertId);
                              }
                            }}
                            className="w-full py-5 px-8 bg-white/10 hover:bg-white/20 rounded-2xl font-bold transition-all flex items-center justify-center gap-3 border border-white/10"
                          >
                            <BrainCircuit size={20} />
                            Study with AI Tutor
                          </button>
                        </div>
                      </div>
                      {/* Decorative background */}
                      <div className="absolute top-0 right-0 w-32 h-32 bg-brand-500/10 rounded-full blur-3xl -mr-16 -mt-16" />
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {currentView === 'quiz' && (selectedChapter || isFinalQuiz) && (
              <motion.div 
                key="quiz"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.05 }}
                className="max-w-2xl mx-auto"
              >
                {isQuizLoading ? (
                  <div className="flex flex-col items-center justify-center py-20 space-y-4">
                    <RefreshCw className="animate-spin text-brand-500" size={48} />
                    <p className="text-zinc-500 dark:text-zinc-400 font-medium">
                      {showQuizResults ? "Gemini is analyzing your results and generating feedback..." : quizQuestions.length === 5 ? "Generating Bonus Round Questions..." : "Gemini is crafting your quiz questions..."}
                    </p>
                  </div>
                ) : showBonusPrompt ? (
                  <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-10 text-center space-y-8 shadow-xl">
                    <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-full flex items-center justify-center mx-auto">
                      <GraduationCap size={40} />
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Congratulations!</h2>
                      <p className="text-zinc-500 dark:text-zinc-400">You answered all 5 questions correctly. You've unlocked the Bonus Round!</p>
                    </div>
                    <div className="flex gap-4">
                      <button 
                        onClick={finishQuiz}
                        className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-50 font-bold rounded-2xl transition-colors"
                      >
                        Finish Quiz
                      </button>
                      <button 
                        onClick={startBonusRound}
                        className="flex-1 py-4 bg-emerald-500 hover:bg-emerald-600 text-white font-bold rounded-2xl transition-colors"
                      >
                        Enter Bonus Round
                      </button>
                    </div>
                  </div>
                ) : showQuizResults ? (
                  <div className="bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 p-10 text-center space-y-8 shadow-xl">
                    <div className="w-20 h-20 bg-brand-100 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-full flex items-center justify-center mx-auto">
                      <GraduationCap size={40} />
                    </div>
                    <div className="space-y-2">
                      <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Quiz Complete!</h2>
                      <p className="text-zinc-500 dark:text-zinc-400">You scored {quizScore} out of {quizQuestions.length}</p>
                    </div>

                    {isFinalQuiz && finalQuizFeedback && (
                      <div className="text-left p-6 bg-brand-50 dark:bg-brand-500/10 border border-brand-200 dark:border-brand-500/20 rounded-xl text-brand-900 dark:text-brand-100 text-sm my-6 prose dark:prose-invert max-w-none prose-a:text-brand-600 dark:prose-a:text-brand-400 prose-a:no-underline hover:prose-a:underline">
                        <Markdown>{finalQuizFeedback}</Markdown>
                      </div>
                    )}

                    {/* Feedback on wrong answers */}
                    {quizQuestions.length - quizScore > 0 && (
                      <div className="text-left space-y-4 mt-8">
                        <h3 className="font-bold text-zinc-900 dark:text-zinc-50 text-xl">Areas to Review</h3>
                        {!isFinalQuiz && quizQuestions.length >= 5 && (quizQuestions.length === 5 ? (5 - quizScore) >= 3 : (10 - quizScore) >= 3) && (
                          <div className="p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl text-amber-800 dark:text-amber-400 text-sm font-medium mb-4">
                            <p>It looks like you struggled with a few concepts. We recommend reviewing the chapter material again and doing some deeper research on these topics before retrying.</p>
                          </div>
                        )}
                        <div className="space-y-4 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
                          {quizQuestions.map((q, idx) => {
                            if (userAnswers[idx] !== q.correctAnswer) {
                              return (
                                <div key={idx} className="p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-100 dark:border-zinc-800">
                                  <p className="font-medium text-zinc-900 dark:text-zinc-50 text-sm mb-2">Q: {q.question}</p>
                                  <p className="text-xs text-rose-600 dark:text-rose-400 mb-1">Your answer: {q.options[userAnswers[idx]] || "Skipped"}</p>
                                  <p className="text-xs text-emerald-600 dark:text-emerald-400 mb-2">Correct answer: {q.options[q.correctAnswer]}</p>
                                  <div className="text-xs text-zinc-500 dark:text-zinc-400 italic prose dark:prose-invert prose-sm max-w-none prose-a:text-brand-600 dark:prose-a:text-brand-400 prose-a:no-underline hover:prose-a:underline">
                                    <Markdown>{q.explanation}</Markdown>
                                  </div>
                                </div>
                              );
                            }
                            return null;
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex gap-4">
                      <button 
                        onClick={() => isFinalQuiz ? startFinalQuiz(activeCertId, true) : startQuiz(selectedChapter!, true)}
                        className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-zinc-900 dark:text-zinc-50 font-bold rounded-2xl transition-colors"
                      >
                        Try Again
                      </button>
                      <button 
                        onClick={() => setCurrentView(isFinalQuiz ? 'dashboard' : 'chapter')}
                        className="flex-1 py-4 bg-brand-500 hover:bg-brand-600 text-white font-bold rounded-2xl transition-colors"
                      >
                        {isFinalQuiz ? 'Back to Dashboard' : 'Back to Chapter'}
                      </button>
                    </div>
                  </div>
                ) : quizQuestions.length > 0 ? (
                  <div className="space-y-8">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-widest">Question {currentQuestionIndex + 1} of {quizQuestions.length}</p>
                          {!isFinalQuiz && currentQuestionIndex >= 5 && (
                            <span className="px-2 py-0.5 bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold uppercase tracking-wider rounded-full">
                              Bonus Round
                            </span>
                          )}
                        </div>
                        <h3 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{quizQuestions[currentQuestionIndex].question}</h3>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                      {quizQuestions[currentQuestionIndex].options.map((option, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleAnswerSelect(idx)}
                          disabled={selectedAnswer !== null}
                          className={`p-5 text-left rounded-2xl border-2 transition-all ${
                            selectedAnswer === null 
                              ? 'bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800 hover:border-brand-500 dark:hover:border-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/5' 
                              : idx === quizQuestions[currentQuestionIndex].correctAnswer
                                ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500 text-emerald-900 dark:text-emerald-400'
                                : selectedAnswer === idx
                                  ? 'bg-rose-50 dark:bg-rose-500/10 border-rose-500 text-rose-900 dark:text-rose-400'
                                  : 'bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800 opacity-50'
                          }`}
                        >
                          <div className="flex items-center gap-4">
                            <span className="w-8 h-8 rounded-lg bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center font-bold text-zinc-500 dark:text-zinc-400">{String.fromCharCode(65 + idx)}</span>
                            <span className="font-medium">{option}</span>
                          </div>
                        </button>
                      ))}
                    </div>

                    {selectedAnswer !== null && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-6 bg-zinc-100 dark:bg-zinc-900 rounded-2xl space-y-4 border border-zinc-200 dark:border-zinc-800"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`mt-1 p-1 rounded-full ${selectedAnswer === quizQuestions[currentQuestionIndex].correctAnswer ? 'bg-emerald-500' : 'bg-rose-500'} text-white`}>
                            {selectedAnswer === quizQuestions[currentQuestionIndex].correctAnswer ? <CheckCircle2 size={14} /> : <X size={14} />}
                          </div>
                          <div>
                            <p className="font-bold text-zinc-900 dark:text-zinc-50">{selectedAnswer === quizQuestions[currentQuestionIndex].correctAnswer ? 'Correct!' : 'Incorrect'}</p>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed mt-1">{quizQuestions[currentQuestionIndex].explanation}</p>
                          </div>
                        </div>
                        <button 
                          onClick={nextQuestion}
                          className="w-full py-3 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 font-bold rounded-xl hover:bg-black dark:hover:bg-white transition-colors"
                        >
                          {currentQuestionIndex + 1 === quizQuestions.length ? 'Finish Quiz' : 'Next Question'}
                        </button>
                      </motion.div>
                    )}
                  </div>
                ) : null}
              </motion.div>
            )}

            {currentView === 'tutor' && (
              <motion.div 
                key="tutor"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="w-full max-w-5xl mx-auto h-full flex flex-col"
              >
                <div className="flex-1 overflow-y-auto space-y-6 pb-24 pr-4 scrollbar-hide">
                  {(!tutorMessages[activeTutorId || ''] || tutorMessages[activeTutorId || ''].length === 0) && (
                    <div className="text-center py-20 space-y-4">
                      <div className="w-16 h-16 bg-brand-100 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center mx-auto">
                        <MessageSquare size={32} />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">
                          {activeTutorId ? certifications.find(c => c.id === activeTutorId)?.title.split(' ').slice(1).join(' ') : 'Cloud'} Tutor
                        </h3>
                        <p className="text-zinc-500 dark:text-zinc-400 max-w-xs mx-auto">Ask me anything about the certification topics, architecture patterns, or GCP services.</p>
                      </div>
                      <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
                        {(activeTutorId === 'ml-engineer' 
                          ? ['Explain AUC-PR vs AUC-ROC', 'When to use TPU?', 'What is Data Drift?', 'BigQuery ML vs Vertex AI']
                          : activeTutorId === 'cloud-architect'
                          ? ['SLA vs SLO vs SLI', 'When to use Spanner?', 'Hybrid connectivity options', 'Disaster Recovery strategies']
                          : ['IAM vs Service Accounts', 'VPC Peering vs VPN', 'Cloud Storage classes', 'GCE vs GKE vs Cloud Run']
                        ).map(q => (
                          <button 
                            key={q}
                            onClick={() => setTutorInput(q)}
                            className="px-3 py-1.5 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-full text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(tutorMessages[activeTutorId || ''] || []).map((msg, idx) => (
                    <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                      <div className={`max-w-[85%] p-4 rounded-2xl ${msg.role === 'user' ? 'bg-brand-600 text-white rounded-tr-none' : 'bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-zinc-800 dark:text-zinc-200 rounded-tl-none shadow-sm'}`}>
                        <div className="text-sm leading-relaxed prose prose-zinc dark:prose-invert prose-sm max-w-none">
                          <Markdown 
                            remarkPlugins={[remarkGfm]}
                            components={{
                              table: ({node, ...props}) => (
                                <div className="overflow-x-auto my-4 rounded-xl border border-zinc-200 dark:border-zinc-800">
                                  <table className="w-full border-collapse" {...props} />
                                </div>
                              ),
                              code: ({node, className, children, ...props}) => {
                                const match = /language-(\w+)/.exec(className || '');
                                if (match && match[1] === 'mermaid') {
                                  return <Mermaid chart={String(children).replace(/\n$/, '')} />;
                                }
                                return (
                                  <code className={className} {...props}>
                                    {children}
                                  </code>
                                );
                              }
                            }}
                          >
                            {msg.text}
                          </Markdown>
                        </div>
                      </div>
                    </div>
                  ))}

                  {isTutorLoading && (
                    <div className="flex justify-start">
                      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 p-4 rounded-2xl rounded-tl-none shadow-sm flex gap-2">
                        <div className="w-2 h-2 bg-zinc-300 dark:bg-zinc-600 rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-zinc-300 dark:bg-zinc-600 rounded-full animate-bounce [animation-delay:0.2s]" />
                        <div className="w-2 h-2 bg-zinc-300 dark:bg-zinc-600 rounded-full animate-bounce [animation-delay:0.4s]" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="absolute bottom-6 left-6 right-6 lg:left-10 lg:right-10 pointer-events-none">
                  <form 
                    onSubmit={handleTutorSubmit}
                    className="w-full max-w-5xl mx-auto relative pointer-events-auto"
                  >
                    <input 
                      type="text"
                      value={tutorInput}
                      onChange={(e) => setTutorInput(e.target.value)}
                      placeholder={`Ask your ${activeTutorId ? certifications.find(c => c.id === activeTutorId)?.title.split(' ').slice(1).join(' ') : 'cloud'} question...`}
                      className="w-full p-4 pr-16 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-lg focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-zinc-900 dark:text-zinc-50"
                    />
                    <button 
                      type="submit"
                      disabled={!tutorInput.trim() || isTutorLoading}
                      className="absolute right-2 top-2 bottom-2 px-4 bg-brand-600 text-white rounded-xl hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                      <Send size={18} />
                    </button>
                  </form>
                </div>
              </motion.div>
            )}

            {currentView === 'profile' && (
              <motion.div 
                key="profile"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto space-y-8"
              >
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-20 h-20 bg-brand-100 dark:bg-brand-900/30 rounded-2xl flex items-center justify-center text-5xl overflow-hidden">
                    <RobotAvatar type={userProfile?.avatar || '👤'} className="w-16 h-16" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-3 group">
                      {isEditingName ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            className="text-3xl font-bold bg-zinc-100 dark:bg-zinc-800 border-b-2 border-brand-500 outline-none px-1 text-zinc-900 dark:text-zinc-50 rounded-t"
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                updateUserProfile({ name: newName });
                                setIsEditingName(false);
                              } else if (e.key === 'Escape') {
                                setIsEditingName(false);
                              }
                            }}
                          />
                          <button
                            onClick={() => {
                              updateUserProfile({ name: newName });
                              setIsEditingName(false);
                            }}
                            className="p-2 bg-brand-500 text-white rounded-full hover:bg-brand-600 transition-colors"
                          >
                            <Check size={20} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">{userProfile?.name}</h2>
                          <button
                            onClick={() => {
                              setNewName(userProfile?.name || '');
                              setIsEditingName(true);
                            }}
                            className="p-1.5 text-zinc-400 hover:text-brand-500 hover:bg-brand-50 dark:hover:bg-brand-500/10 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                            title="Edit name"
                          >
                            <Pencil size={18} />
                          </button>
                        </>
                      )}
                    </div>
                    <p className="text-zinc-500 dark:text-zinc-400">Cloud Student</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center text-center">
                    <CircleDollarSign size={40} className="text-amber-500 mb-2" />
                    <p className="text-3xl font-black text-amber-500">{userProfile?.points || 0}</p>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium uppercase tracking-wider">Total Points</p>
                  </div>
                  <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center text-center">
                    <CheckCircle2 size={40} className="text-brand-500 mb-2" />
                    <p className="text-3xl font-black text-zinc-900 dark:text-zinc-50">
                      {Object.values(completedChapters).reduce((acc, curr) => acc + curr.length, 0)}
                    </p>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium uppercase tracking-wider">Lessons Completed</p>
                  </div>
                  <div className="bg-white dark:bg-zinc-900 p-6 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col items-center justify-center text-center">
                    <Clock size={40} className="text-blue-500 mb-2" />
                    <p className="text-3xl font-black text-zinc-900 dark:text-zinc-50">
                      {Math.floor((userProfile?.study_time || 0) / 60)}h {((userProfile?.study_time || 0) % 60)}m
                    </p>
                    <p className="text-sm text-zinc-500 dark:text-zinc-400 font-medium uppercase tracking-wider">Study Time</p>
                  </div>
                </div>

                <div className="bg-white dark:bg-zinc-900 p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-6">
                  <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Customization</h3>
                  
                  <div className="space-y-4">
                    <h4 className="font-medium text-zinc-700 dark:text-zinc-300">Choose Avatar</h4>
                    <div className="flex flex-wrap gap-4">
                      {['👤', 'robot1', 'robot2', 'robot3', 'robot4', 'robot5', ...purchasedItems.filter(i => i.item_type === 'avatar').map(i => i.item_id)].map(avatar => (
                        <button
                          key={avatar}
                          onClick={() => handleUpdateCustomization(avatar, userProfile?.theme)}
                          className={`w-16 h-16 rounded-2xl text-3xl flex items-center justify-center transition-all relative ${userProfile?.avatar === avatar ? 'bg-brand-100 dark:bg-brand-900/30 border-2 border-brand-500 scale-110 z-10' : 'bg-zinc-100 dark:bg-zinc-800 border border-transparent hover:bg-zinc-200 dark:hover:bg-zinc-700'}`}
                        >
                          <RobotAvatar type={avatar} className="w-12 h-12" />
                          {userProfile?.avatar === avatar && (
                            <div className="absolute -top-2 -right-2 w-6 h-6 bg-brand-500 rounded-full flex items-center justify-center text-white border-2 border-white dark:border-zinc-900">
                              <CheckCircle2 size={14} />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                    <h4 className="font-medium text-zinc-700 dark:text-zinc-300">Choose Theme</h4>
                    <div className="flex flex-wrap gap-4">
                      {['brand', ...purchasedItems.filter(i => i.item_type === 'theme').map(i => i.item_id)].map(theme => (
                        <button
                          key={theme}
                          onClick={() => handleUpdateCustomization(userProfile?.avatar, theme)}
                          className={`px-4 py-2 rounded-xl text-sm font-bold capitalize transition-all relative ${userProfile?.theme === theme ? 'bg-brand-500 text-white shadow-md scale-105 z-10' : 'bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-200 dark:hover:bg-zinc-700'}`}
                        >
                          {theme}
                          {userProfile?.theme === theme && (
                            <div className="absolute -top-2 -right-2 w-5 h-5 bg-zinc-900 dark:bg-white rounded-full flex items-center justify-center text-white dark:text-zinc-900 border-2 border-white dark:border-zinc-900">
                              <CheckCircle2 size={12} />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Achievements Section */}
                <div className="bg-white dark:bg-zinc-900 p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-8">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Achievements</h3>
                      <p className="text-sm text-zinc-500 dark:text-zinc-400">Unlock medals by completing courses and milestones.</p>
                    </div>
                    <div className="px-4 py-1.5 bg-brand-500/10 text-brand-500 rounded-full text-xs font-bold">
                      {userProfile?.achievements?.length || 0} / {ACHIEVEMENTS.length} Unlocked
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-8">
                    {ACHIEVEMENTS.map(achievement => (
                      <AchievementCard 
                        key={achievement.id}
                        achievement={achievement}
                        isUnlocked={userProfile?.achievements?.includes(achievement.id) || false}
                      />
                    ))}
                  </div>
                </div>

                {/* Medals Section (Legacy - keeping for now but could be merged) */}
                {purchasedItems.filter(i => i.item_type === 'medal').length > 0 && (
                  <div className="bg-white dark:bg-zinc-900 p-8 rounded-2xl border border-zinc-200 dark:border-zinc-800 space-y-6">
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Medals</h3>
                    <div className="flex flex-wrap gap-4">
                      {purchasedItems.filter(i => i.item_type === 'medal').map(medal => {
                        const medalData = [
                          { id: 'pioneer', name: 'Cloud Pioneer', icon: '🌟' },
                          { id: 'speed', name: 'Speed Runner', icon: '⚡' },
                          { id: 'perfect', name: 'Perfect Score', icon: '🎯' },
                          { id: 'night', name: 'Night Owl', icon: '🦉' },
                          { id: 'early', name: 'Early Bird', icon: '🌅' }
                        ].find(m => m.id === medal.item_id);
                        return (
                          <div key={medal.item_id} className="flex flex-col items-center gap-2 p-4 bg-zinc-50 dark:bg-zinc-800/50 rounded-xl border border-zinc-100 dark:border-zinc-800">
                            <span className="text-4xl">{medalData?.icon}</span>
                            <span className="text-xs font-bold text-zinc-700 dark:text-zinc-300">{medalData?.name}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {currentView === 'settings' && (
              <motion.div 
                key="settings"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto space-y-8"
              >
                <div className="mb-8">
                  <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Settings</h2>
                  <p className="text-zinc-500 dark:text-zinc-400">Manage your application preferences and data.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Learning Preferences */}
                  <div className="p-6 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 space-y-6 md:col-span-2">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-brand-500/10 text-brand-500 rounded-2xl flex items-center justify-center">
                        <Target size={24} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Learning Preferences</h3>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">Customize your learning experience and difficulty level.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
                      {/* Experience Level */}
                      <div className="space-y-4">
                        <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                          <Zap size={14} className="text-amber-500" />
                          Experience Level
                        </p>
                        <div className="grid grid-cols-1 gap-2">
                          {['Beginner', 'Intermediate', 'Experienced'].map(level => (
                            <button
                              key={level}
                              onClick={() => updateUserProfile({ experience_level: level })}
                              className={`p-4 text-left rounded-xl border-2 transition-all flex items-center justify-between ${userProfile?.experience_level === level ? 'bg-brand-50 dark:bg-brand-500/10 border-brand-500 text-brand-900 dark:text-brand-400' : 'bg-zinc-50 dark:bg-zinc-800 border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 text-zinc-600 dark:text-zinc-400'}`}
                            >
                              <span className="font-bold">{level}</span>
                              {userProfile?.experience_level === level && <CheckCircle2 size={18} className="text-brand-500" />}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Learning Style */}
                      <div className="space-y-4">
                        <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-2">
                          <BookOpen size={14} className="text-emerald-500" />
                          Learning Style
                        </p>
                        <div className="grid grid-cols-1 gap-2">
                          {[
                            { style: 'Reading', icon: <BookOpen size={16} /> },
                            { style: 'Visual diagrams', icon: <ImageIcon size={16} /> },
                            { style: 'Video', icon: <PlayCircle size={16} /> },
                            { style: 'Audio', icon: <Headphones size={16} /> },
                            { style: 'Practice-focused', icon: <Code size={16} /> }
                          ].map(({ style, icon }) => (
                            <button
                              key={style}
                              onClick={() => updateUserProfile({ learning_style: style })}
                              className={`p-4 text-left rounded-xl border-2 transition-all flex items-center gap-4 ${userProfile?.learning_style === style ? 'bg-brand-50 dark:bg-brand-500/10 border-brand-500 text-brand-900 dark:text-brand-400' : 'bg-zinc-50 dark:bg-zinc-800 border-transparent hover:border-zinc-200 dark:hover:border-zinc-700 text-zinc-600 dark:text-zinc-400'}`}
                            >
                              <div className={`${userProfile?.learning_style === style ? 'text-brand-500' : 'text-zinc-400'}`}>
                                {icon}
                              </div>
                              <span className="font-bold flex-1">{style}</span>
                              {userProfile?.learning_style === style && <CheckCircle2 size={18} className="text-brand-500" />}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Progress Settings */}
                  <div className="p-6 bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-200 dark:border-zinc-800 space-y-4 md:col-span-2">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-amber-500/10 text-amber-500 rounded-2xl flex items-center justify-center shrink-0">
                        <GraduationCap size={24} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Certification Progress</h3>
                        <p className="text-sm text-zinc-500 dark:text-zinc-400">Clear all your completed chapters and quiz scores.</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setShowClearProgressConfirm(true)}
                      className="w-full py-3 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 rounded-xl font-bold transition-colors flex items-center justify-center gap-2 border border-amber-500/20"
                    >
                      <Trash2 size={18} />
                      Clear Progress
                    </button>
                  </div>

                  {/* Danger Zone */}
                  <div className="p-6 bg-red-50 dark:bg-red-500/5 rounded-3xl border border-red-100 dark:border-red-500/20 space-y-4 md:col-span-2">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-red-500 text-white rounded-2xl flex items-center justify-center shrink-0">
                        <Trash2 size={24} />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-red-900 dark:text-red-400">Danger Zone</h3>
                        <p className="text-sm text-red-700 dark:text-red-300">Reset the entire application. This will delete your profile, points, and all progress.</p>
                      </div>
                    </div>
                    <button 
                      onClick={() => setShowClearUserConfirm(true)}
                      className="w-full py-4 bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold transition-colors flex items-center justify-center gap-2 shadow-lg shadow-red-500/20"
                    >
                      <RefreshCw size={18} />
                      Reset Application
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {currentView === 'shop' && (
              <motion.div 
                key="shop"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="max-w-4xl mx-auto space-y-8"
              >
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Points Shop</h2>
                    <p className="text-zinc-500 dark:text-zinc-400">Exchange your hard-earned points for rewards!</p>
                  </div>
                  <div className="flex items-center gap-2 bg-amber-100 dark:bg-amber-900/30 px-4 py-2 rounded-2xl border border-amber-200 dark:border-amber-800/50">
                    <CircleDollarSign size={24} className="text-amber-500 dark:text-amber-400" />
                    <span className="text-xl font-black text-amber-700 dark:text-amber-400">{userProfile?.points || 0}</span>
                  </div>
                </div>

                <div className="space-y-8">
                  {/* Avatars */}
                  <section>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mb-4 flex items-center gap-2">
                      <User size={20} className="text-brand-500" />
                      Exclusive Avatars
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
                      {[
                        { id: 'axolotl', name: 'Axolotl', cost: 100 },
                        { id: 'capybara', name: 'Capybara', cost: 250 },
                        { id: 'platypus', name: 'Platypus', cost: 500 },
                        { id: 'dino', name: 'Chrome Dino', cost: 750 },
                        { id: 'android', name: 'Android', cost: 1000 }
                      ].map(item => (
                        <div key={item.id} className="bg-white dark:bg-zinc-900 p-6 rounded-[2rem] border border-zinc-200 dark:border-zinc-800 flex flex-col items-center text-center gap-4">
                          <div className="w-24 h-24 bg-zinc-100 dark:bg-zinc-800 rounded-[1.5rem] flex items-center justify-center overflow-hidden shadow-inner">
                            <RobotAvatar type={item.id} className="w-16 h-16" />
                          </div>
                          <div className="flex flex-col items-center gap-1">
                            <div className="font-bold text-zinc-900 dark:text-white text-lg">{item.name}</div>
                            <div className="text-sm text-zinc-500">Profile Icon</div>
                          </div>
                          {purchasedItems.some(p => p.item_type === 'avatar' && p.item_id === item.id) ? (
                            <span className="text-sm font-bold text-emerald-600 dark:text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 px-4 py-2 rounded-xl w-full mt-2">Owned</span>
                          ) : (
                            <button 
                              onClick={() => handlePurchase('avatar', item.id, item.cost)}
                              disabled={(userProfile?.points || 0) < item.cost}
                              className="w-full py-2.5 mt-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-sm font-bold rounded-xl transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                            >
                              <Link size={16} /> {item.cost} Points
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Themes */}
                  <section>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mb-4 flex items-center gap-2">
                      <ImageIcon size={20} className="text-brand-500" />
                      Color Themes
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                      {[
                        { id: 'ocean', name: 'Ocean Blue', cost: 1000, color: '#3b82f6' },
                        { id: 'forest', name: 'Forest Green', cost: 1000, color: '#10b981' },
                        { id: 'sunset', name: 'Sunset Orange', cost: 1000, color: '#f97316' },
                        { id: 'midnight', name: 'Midnight Purple', cost: 1000, color: '#a855f7' },
                        { id: 'cherry', name: 'Cherry Blossom', cost: 1000, color: '#f43f5e' }
                      ].map(item => (
                        <div key={item.id} className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col items-center text-center gap-3">
                          <div className="w-12 h-12 rounded-full shadow-inner" style={{ backgroundColor: item.color }} />
                          <div className="font-bold text-zinc-900 dark:text-zinc-50 text-sm">{item.name}</div>
                          {purchasedItems.some(p => p.item_type === 'theme' && p.item_id === item.id) ? (
                            <span className="text-xs font-bold text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 px-2 py-1 rounded-md w-full">Owned</span>
                          ) : (
                            <button 
                              onClick={() => handlePurchase('theme', item.id, item.cost)}
                              disabled={(userProfile?.points || 0) < item.cost}
                              className="w-full py-1.5 bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-400 text-sm font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1"
                            >
                              <CircleDollarSign size={14} /> {item.cost}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Medals */}
                  <section>
                    <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mb-4 flex items-center gap-2">
                      <Target size={20} className="text-brand-500" />
                      Digital Medals
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                      {[
                        { id: 'pioneer', name: 'Cloud Pioneer', desc: 'Show you were here early', cost: 2000, icon: '🌟' },
                        { id: 'speed', name: 'Speed Runner', desc: 'For the fast learners', cost: 2500, icon: '⚡' },
                        { id: 'perfect', name: 'Perfect Score', desc: 'Flawless execution', cost: 3000, icon: '🎯' },
                        { id: 'night', name: 'Night Owl', desc: 'Late night study sessions', cost: 1500, icon: '🦉' },
                        { id: 'early', name: 'Early Bird', desc: 'Morning productivity', cost: 1500, icon: '🌅' }
                      ].map(item => (
                        <div key={item.id} className="bg-white dark:bg-zinc-900 p-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 flex gap-4 items-center">
                          <div className="text-4xl">{item.icon}</div>
                          <div className="flex-1">
                            <div className="font-bold text-zinc-900 dark:text-zinc-50">{item.name}</div>
                            <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-2">{item.desc}</div>
                            {purchasedItems.some(p => p.item_type === 'medal' && p.item_id === item.id) ? (
                              <span className="text-xs font-bold text-emerald-500">Owned</span>
                            ) : (
                              <button 
                                onClick={() => handlePurchase('medal', item.id, item.cost)}
                                disabled={(userProfile?.points || 0) < item.cost}
                                className="py-1 px-3 bg-amber-100 hover:bg-amber-200 dark:bg-amber-900/30 dark:hover:bg-amber-900/50 text-amber-700 dark:text-amber-400 text-xs font-bold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                              >
                                <CircleDollarSign size={12} /> {item.cost}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {certToRemove && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl p-8 max-w-md w-full border border-zinc-200 dark:border-zinc-800"
            >
              <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Remove Certification</h3>
              <p className="text-zinc-600 dark:text-zinc-400 mt-2">
                Are you sure you want to remove "{certifications.find(c => c.id === certToRemove)?.title}"? All your progress and data for this certification will be permanently deleted.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setCertToRemove(null)}
                  className="px-4 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => removeCertification(certToRemove)}
                  className="px-4 py-2 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors"
                >
                  Remove
                </button>
              </div>
            </motion.div>
          </div>
        )}
        {showClearUserConfirm && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl p-8 max-w-md w-full border border-zinc-200 dark:border-zinc-800"
            >
              <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Reset Application</h3>
              <p className="text-zinc-600 dark:text-zinc-400 mt-2">
                Are you sure you want to reset the entire application? This will permanently delete your profile, points, and all progress. You will be returned to the intro page.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setShowClearUserConfirm(false)}
                  className="px-4 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={clearUser}
                  className="px-4 py-2 rounded-lg bg-red-500 text-white font-bold hover:bg-red-600 transition-colors"
                >
                  Reset All
                </button>
              </div>
            </motion.div>
          </div>
        )}
        {showClearProgressConfirm && (
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white dark:bg-zinc-900 rounded-2xl shadow-xl p-8 max-w-md w-full border border-zinc-200 dark:border-zinc-800"
            >
              <h3 className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Clear Progress</h3>
              <p className="text-zinc-600 dark:text-zinc-400 mt-2">
                Are you sure you want to clear all certification progress? This will delete all your completed chapters and quiz scores, but keep your profile and points.
              </p>
              <div className="mt-6 flex justify-end gap-3">
                <button
                  onClick={() => setShowClearProgressConfirm(false)}
                  className="px-4 py-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    clearCertificationProgress();
                    setShowClearProgressConfirm(false);
                  }}
                  className="px-4 py-2 rounded-lg bg-amber-500 text-white font-bold hover:bg-amber-600 transition-colors"
                >
                  Clear Progress
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </main>
      </div>
    </div>
  );
}

function IntroPage({ onStart, isDarkMode, setIsDarkMode }: { onStart: () => void, isDarkMode: boolean, setIsDarkMode: (dark: boolean) => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6 overflow-hidden">
      {/* Theme Toggle */}
      <div className="absolute top-8 left-8 z-50">
        <button
          onClick={() => setIsDarkMode(!isDarkMode)}
          className="p-3 bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-2xl text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-all shadow-sm"
          title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
        >
          {isDarkMode ? <Sun size={24} /> : <Moon size={24} />}
        </button>
      </div>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div 
          animate={{ 
            scale: [1, 1.2, 1],
            rotate: [0, 90, 0],
            opacity: [0.1, 0.2, 0.1]
          }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="absolute -top-1/2 -left-1/2 w-full h-full bg-brand-500/10 rounded-full blur-3xl"
        />
        <motion.div 
          animate={{ 
            scale: [1.2, 1, 1.2],
            rotate: [0, -90, 0],
            opacity: [0.1, 0.15, 0.1]
          }}
          transition={{ duration: 25, repeat: Infinity, ease: "linear" }}
          className="absolute -bottom-1/2 -right-1/2 w-full h-full bg-blue-500/10 rounded-full blur-3xl"
        />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl w-full text-center space-y-12 relative z-10"
      >
        <div className="space-y-6">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 260, damping: 20, delay: 0.2 }}
            className="w-24 h-24 bg-brand-500 text-white rounded-3xl mx-auto flex items-center justify-center shadow-2xl shadow-brand-500/20"
          >
            <BrainCircuit size={48} />
          </motion.div>
          
          <div className="space-y-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.3 }}
              className="inline-block px-4 py-1.5 bg-brand-100 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-full text-sm font-bold tracking-wider uppercase mb-2"
            >
              The Future of Learning
            </motion.div>
            <motion.h1 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="text-6xl md:text-8xl font-black tracking-tighter text-zinc-900 dark:text-zinc-50"
            >
              Cloud<span className="text-brand-500"> Certif-AI</span>
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="text-xl md:text-2xl text-zinc-600 dark:text-zinc-400 max-w-lg mx-auto leading-relaxed font-medium"
            >
              Stop studying harder. Start studying smarter. Your AI-powered path to Google Cloud Professional certification starts here.
            </motion.p>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.7 }}
          className="flex flex-col items-center gap-8"
        >
          <button 
            onClick={onStart}
            className="group relative px-10 py-5 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 rounded-2xl font-black text-2xl hover:scale-105 active:scale-95 transition-all shadow-2xl hover:shadow-brand-500/40"
          >
            <span className="relative z-10 flex items-center gap-3">
              Start Your Journey
              <ChevronRight className="group-hover:translate-x-2 transition-transform" size={28} />
            </span>
            <div className="absolute inset-0 bg-brand-500 rounded-2xl blur-xl opacity-0 group-hover:opacity-30 transition-opacity" />
          </button>
          
          <div className="flex flex-wrap justify-center items-center gap-8 text-zinc-400 dark:text-zinc-600 font-bold text-xs uppercase tracking-[0.2em]">
            <div className="flex items-center gap-2 group">
              <div className="w-2 h-2 rounded-full bg-brand-500 animate-pulse" />
              Adaptive Quizzes
            </div>
            <div className="flex items-center gap-2 group">
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              24/7 AI Tutor
            </div>
            <div className="flex items-center gap-2 group">
              <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Smart Progress
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}

function OnboardingWizard({ onComplete }: { onComplete: (profile: UserProfile) => void }) {
  const [step, setStep] = useState(1);
  const [profile, setProfile] = useState<UserProfile>({
    name: '',
    experience_level: 'Intermediate',
    learning_style: 'Reading',
    onboarded: false,
    points: 0,
    avatar: 'robot1',
    theme: 'system',
    study_time: 0,
    achievements: [],
    last_active: new Date().toISOString()
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const steps = [
    { title: "Welcome", icon: <User size={24} /> },
    { title: "Experience", icon: <Zap size={24} /> },
    { title: "Style", icon: <BookOpen size={24} /> }
  ];

  const avatars = ['robot1', 'robot2', 'robot3', 'robot4', 'robot5'];

  return (
    <div className="fixed inset-0 z-50 bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl w-full bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col"
      >
        {/* Progress Bar */}
        <div className="h-1.5 bg-zinc-100 dark:bg-zinc-800 w-full flex">
          {steps.map((_, i) => (
            <div 
              key={i} 
              className={`flex-1 transition-all duration-500 ${i < step ? 'bg-brand-500' : ''}`}
            />
          ))}
        </div>

        <div className="p-8 md:p-12 flex-1">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div 
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-brand-100 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-2xl flex items-center justify-center">
                    <User size={24} />
                  </div>
                  <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">What's your name?</h2>
                  <p className="text-zinc-500 dark:text-zinc-400 text-lg">Let's personalize your study experience.</p>
                </div>
                
                <div className="space-y-6">
                  <input 
                    autoFocus
                    type="text" 
                    value={profile.name}
                    onChange={e => setProfile({ ...profile, name: e.target.value })}
                    placeholder="Enter your name"
                    className="w-full p-4 bg-zinc-50 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 rounded-2xl text-xl focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all text-zinc-900 dark:text-zinc-50"
                  />

                  <div className="space-y-4">
                    <p className="text-sm font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">Choose Avatar</p>
                    <div className="flex flex-wrap gap-3">
                      {avatars.map(avatar => (
                        <button
                          key={avatar}
                          onClick={() => setProfile({ ...profile, avatar })}
                          className={`relative w-16 h-16 rounded-2xl p-2 transition-all ${profile.avatar === avatar ? 'bg-brand-50 dark:bg-brand-500/20 ring-2 ring-brand-500' : 'bg-zinc-50 dark:bg-zinc-800 hover:bg-zinc-100 dark:hover:bg-zinc-700'}`}
                        >
                          <RobotAvatar type={avatar} className="w-full h-full" />
                          {profile.avatar === avatar && (
                            <div className="absolute -top-2 -right-2 w-6 h-6 bg-brand-500 text-white rounded-full flex items-center justify-center shadow-lg">
                              <CheckCircle2 size={14} />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button 
                  disabled={!profile.name.trim()}
                  onClick={nextStep}
                  className="w-full py-4 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 rounded-2xl font-bold text-lg hover:bg-black dark:hover:bg-white transition-all disabled:opacity-50"
                >
                  Continue
                </button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div 
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-amber-100 dark:bg-amber-500/10 text-amber-600 dark:text-amber-400 rounded-2xl flex items-center justify-center">
                    <Zap size={24} />
                  </div>
                  <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Experience level</h2>
                  <p className="text-zinc-500 dark:text-zinc-400 text-lg">How familiar are you with Google Cloud?</p>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {['Beginner', 'Intermediate', 'Experienced'].map(level => (
                    <button
                      key={level}
                      onClick={() => setProfile({ ...profile, experience_level: level })}
                      className={`p-4 text-left rounded-2xl border-2 transition-all ${profile.experience_level === level ? 'bg-brand-50 dark:bg-brand-500/10 border-brand-500 text-brand-900 dark:text-brand-400' : 'bg-white dark:bg-zinc-800 border-zinc-100 dark:border-zinc-700 hover:border-zinc-200 dark:hover:border-zinc-600'}`}
                    >
                      <p className="font-bold">{level}</p>
                    </button>
                  ))}
                </div>
                <div className="flex gap-4">
                  <button onClick={prevStep} className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 rounded-2xl font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all">Back</button>
                  <button onClick={nextStep} className="flex-1 py-4 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 rounded-2xl font-bold hover:bg-black dark:hover:bg-white transition-all">Continue</button>
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div 
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center">
                    <BookOpen size={24} />
                  </div>
                  <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Learning style</h2>
                  <p className="text-zinc-500 dark:text-zinc-400 text-lg">How do you learn best?</p>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {[
                    { style: 'Reading', icon: <BookOpen size={18} /> },
                    { style: 'Visual diagrams', icon: <ImageIcon size={18} /> },
                    { style: 'Video', icon: <PlayCircle size={18} /> },
                    { style: 'Audio', icon: <Headphones size={18} /> },
                    { style: 'Practice-focused', icon: <Code size={18} /> }
                  ].map(({ style, icon }) => (
                    <button
                      key={style}
                      onClick={() => setProfile({ ...profile, learning_style: style })}
                      className={`p-4 text-left rounded-2xl border-2 transition-all flex items-center gap-4 ${profile.learning_style === style ? 'bg-brand-50 dark:bg-brand-500/10 border-brand-500 text-brand-900 dark:text-brand-400' : 'bg-white dark:bg-zinc-800 border-zinc-100 dark:border-zinc-700 hover:border-zinc-200 dark:hover:border-zinc-600'}`}
                    >
                      <div className={`${profile.learning_style === style ? 'text-brand-500' : 'text-zinc-400'}`}>
                        {icon}
                      </div>
                      <p className="font-bold">{style}</p>
                    </button>
                  ))}
                </div>
                <div className="flex gap-4">
                  <button onClick={prevStep} className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 rounded-2xl font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all">Back</button>
                  <button onClick={() => onComplete(profile)} className="flex-1 py-4 bg-brand-500 text-white rounded-2xl font-bold hover:bg-brand-600 transition-all">Next</button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}

function AddCertWizard({ onComplete, onCancel, pursuedCertIds, isInitialSetup }: { onComplete: (certId: string, settings: CertificationSettings) => void, onCancel: () => void, pursuedCertIds: string[], isInitialSetup?: boolean }) {
  const [step, setStep] = useState(1);
  const availableCerts = certifications.filter(c => !pursuedCertIds.includes(c.id));
  const [certId, setCertId] = useState<string>(availableCerts.length > 0 ? availableCerts[0].id : '');
  const [settings, setSettings] = useState<CertificationSettings>({
    exam_timeline: '3 months',
    weekly_hours: 10
  });

  const nextStep = () => setStep(s => s + 1);
  const prevStep = () => setStep(s => s - 1);

  const steps = [
    { title: "Certification", icon: <Target size={24} /> },
    { title: "Timeline", icon: <Clock size={24} /> }
  ];

  if (availableCerts.length === 0) {
    return (
      <div className="fixed inset-0 z-50 bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6 overflow-y-auto">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-xl w-full bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col p-8 text-center"
        >
          <div className="w-16 h-16 bg-emerald-100 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 size={32} />
          </div>
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-2">All Certifications Added!</h2>
          <p className="text-zinc-500 dark:text-zinc-400 mb-8">You are currently pursuing all available certifications.</p>
          <button onClick={onCancel} className="w-full py-4 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 rounded-2xl font-bold hover:bg-black dark:hover:bg-white transition-all">Close</button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-zinc-50 dark:bg-zinc-950 flex items-center justify-center p-6 overflow-y-auto">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-xl w-full bg-white dark:bg-zinc-900 rounded-3xl shadow-2xl border border-zinc-200 dark:border-zinc-800 overflow-hidden flex flex-col"
      >
        <div className="absolute top-4 right-4 z-10">
          <button onClick={onCancel} className="p-2 bg-zinc-100 dark:bg-zinc-800 text-zinc-500 dark:text-zinc-400 rounded-full hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-colors">
            <X size={20} />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 bg-zinc-100 dark:bg-zinc-800 w-full flex">
          {steps.map((_, i) => (
            <div 
              key={i} 
              className={`flex-1 transition-all duration-500 ${i < step ? 'bg-brand-500' : ''}`}
            />
          ))}
        </div>

        <div className="p-8 md:p-12 flex-1">
          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div 
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-blue-100 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-2xl flex items-center justify-center">
                    <Target size={24} />
                  </div>
                  <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Choose your goal</h2>
                  <p className="text-zinc-500 dark:text-zinc-400 text-lg">Which certification are you aiming for?</p>
                </div>
                <div className="grid grid-cols-1 gap-3 max-h-[40vh] overflow-y-auto pr-2 custom-scrollbar">
                  {availableCerts.map(cert => (
                    <button
                      key={cert.id}
                      onClick={() => setCertId(cert.id)}
                      className={`p-4 text-left rounded-2xl border-2 transition-all ${certId === cert.id ? 'bg-brand-50 dark:bg-brand-500/10 border-brand-500 text-brand-900 dark:text-brand-400' : 'bg-white dark:bg-zinc-800 border-zinc-100 dark:border-zinc-700 hover:border-zinc-200 dark:hover:border-zinc-600'}`}
                    >
                      <p className="font-bold">{cert.title}</p>
                    </button>
                  ))}
                </div>
                <div className="flex gap-4">
                  {isInitialSetup && (
                    <button onClick={onCancel} className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 rounded-2xl font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all">Back</button>
                  )}
                  <button onClick={nextStep} className="flex-1 py-4 bg-zinc-900 dark:bg-zinc-50 text-white dark:text-zinc-900 rounded-2xl font-bold hover:bg-black dark:hover:bg-white transition-all">Continue</button>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div 
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-8"
              >
                <div className="space-y-2">
                  <div className="w-12 h-12 bg-indigo-100 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-2xl flex items-center justify-center">
                    <Clock size={24} />
                  </div>
                  <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Timeline & Commitment</h2>
                  <p className="text-zinc-500 dark:text-zinc-400 text-lg">When is your exam and how much time can you commit?</p>
                </div>
                
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-sm font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Exam Timeline</label>
                    <div className="grid grid-cols-2 gap-2">
                      {['1 month', '3 months', '6 months', 'flexible'].map(time => (
                        <button
                          key={time}
                          onClick={() => setSettings({ ...settings, exam_timeline: time })}
                          className={`p-3 text-center rounded-xl border-2 transition-all ${settings.exam_timeline === time ? 'bg-brand-50 dark:bg-brand-500/10 border-brand-500 text-brand-900 dark:text-brand-400' : 'bg-white dark:bg-zinc-800 border-zinc-100 dark:border-zinc-700 hover:border-zinc-200 dark:hover:border-zinc-600'}`}
                        >
                          <p className="text-sm font-bold">{time}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-zinc-400 dark:text-zinc-500 uppercase tracking-wider">Weekly Study Hours: {settings.weekly_hours}h</label>
                    <input 
                      type="range" 
                      min="1" 
                      max="40" 
                      value={settings.weekly_hours}
                      onChange={e => setSettings({ ...settings, weekly_hours: parseInt(e.target.value) })}
                      className="w-full h-2 bg-zinc-100 dark:bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-brand-500"
                    />
                    <div className="flex justify-between text-[10px] text-zinc-400 dark:text-zinc-500 font-bold">
                      <span>1H</span>
                      <span>20H</span>
                      <span>40H</span>
                    </div>
                  </div>
                </div>

                <div className="flex gap-4 pt-4">
                  <button onClick={prevStep} className="flex-1 py-4 bg-zinc-100 dark:bg-zinc-800 text-zinc-900 dark:text-zinc-50 rounded-2xl font-bold hover:bg-zinc-200 dark:hover:bg-zinc-700 transition-all">Back</button>
                  <button onClick={() => onComplete(certId, settings)} className="flex-1 py-4 bg-brand-500 text-white rounded-2xl font-bold hover:bg-brand-600 transition-all">
                    {isInitialSetup ? 'Finish Setup' : 'Add Certification'}
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </div>
  );
}
