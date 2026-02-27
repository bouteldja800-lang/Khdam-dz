/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Hammer, 
  MapPin, 
  Shield, 
  User, 
  MessageSquare, 
  LayoutGrid, 
  Bell, 
  Search,
  ChevronRight,
  Camera,
  Phone,
  CheckCircle2,
  AlertCircle,
  Menu,
  X,
  Plus,
  Send,
  Mic,
  Navigation
} from 'lucide-react';
import { io, Socket } from 'socket.io-client';
import { Role, Language, User as UserType, Message, FeedPost, Job } from './types';
import { PROFESSIONS, LANGUAGES, THEME } from './constants';
import { scanIDCard, estimateQuote } from './services/geminiService';
import { translations } from './translations';
import { useDropzone } from 'react-dropzone';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const Button = ({ 
  children, 
  className, 
  variant = 'primary', 
  ...props 
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'outline' | 'ghost' }) => {
  const variants = {
    primary: "bg-accent text-white hover:bg-accent/90 shadow-[0_0_20px_rgba(242,125,38,0.3)]",
    secondary: "bg-industrial-card text-white hover:bg-white/5 border border-white/10",
    outline: "border border-accent text-accent hover:bg-accent/10",
    ghost: "text-white/60 hover:text-white hover:bg-white/5"
  };

  return (
    <button 
      className={cn(
        "px-6 py-3 rounded-xl font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
};

const Card = ({ children, className }: { children: React.ReactNode, className?: string }) => (
  <div className={cn("glass rounded-2xl p-6", className)}>
    {children}
  </div>
);

// --- Main App ---

export default function App() {
  const [step, setStep] = useState<'splash' | 'language' | 'onboarding' | 'main'>('splash');
  const [user, setUser] = useState<UserType | null>(null);
  const [language, setLanguage] = useState<Language>('fr');
  const [role, setRole] = useState<Role>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'feed' | 'messages' | 'profile'>('home');

  useEffect(() => {
    const timer = setTimeout(() => {
      if (step === 'splash') setStep('language');
    }, 3000);
    return () => clearTimeout(timer);
  }, [step]);

  useEffect(() => {
    if (user && !socket) {
      const newSocket = io();
      newSocket.emit('join', user.id);
      setSocket(newSocket);
      return () => { newSocket.close(); };
    }
  }, [user]);

  const handleLanguageSelect = (lang: Language) => {
    setLanguage(lang);
    setStep('onboarding');
  };

  const handleOnboardingComplete = (userData: UserType) => {
    setUser(userData);
    setStep('main');
  };

  const t = translations[language];

  return (
    <div 
      className={cn(
        "min-h-screen bg-industrial-bg text-white selection:bg-accent/30 industrial-grid",
        language === 'ar' ? "font-sans rtl" : "font-sans ltr"
      )}
      dir={language === 'ar' ? 'rtl' : 'ltr'}
    >
      <AnimatePresence mode="wait">
        {step === 'splash' && <SplashScreen key="splash" />}
        {step === 'language' && (
          <LanguageSelector 
            key="language" 
            onSelect={handleLanguageSelect} 
          />
        )}
        {step === 'onboarding' && (
          <Onboarding 
            key="onboarding" 
            language={language} 
            t={t}
            onComplete={handleOnboardingComplete} 
          />
        )}
        {step === 'main' && user && (
          <MainInterface 
            key="main" 
            user={user} 
            socket={socket} 
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            t={t}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Sub-Screens ---

const SplashScreen = () => (
  <motion.div 
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    exit={{ opacity: 0 }}
    className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-industrial-bg overflow-hidden"
  >
    <div className="absolute inset-0 opacity-20">
      <img 
        src="https://picsum.photos/seed/craftsman/1920/1080?blur=2" 
        className="w-full h-full object-cover"
        alt="Background"
        referrerPolicy="no-referrer"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-industrial-bg via-transparent to-industrial-bg" />
    </div>

    <motion.div
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ delay: 0.5, duration: 1, type: "spring" }}
      className="relative z-10 flex flex-col items-center"
    >
      <div className="w-32 h-32 bg-accent rounded-3xl flex items-center justify-center shadow-[0_0_50px_rgba(242,125,38,0.5)] mb-8 rotate-12">
        <Hammer className="w-16 h-16 text-white -rotate-12" />
      </div>
      <h1 className="font-display text-7xl tracking-tighter text-glow mb-2">KHDAM DZ</h1>
      <p className="font-mono text-accent tracking-[0.5em] uppercase text-sm">Modern Titan of Industry</p>
    </motion.div>

    <motion.div 
      initial={{ width: 0 }}
      animate={{ width: 200 }}
      transition={{ delay: 1, duration: 1.5 }}
      className="h-1 bg-accent/30 mt-12 rounded-full overflow-hidden"
    >
      <motion.div 
        animate={{ x: [-200, 200] }}
        transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
        className="w-full h-full bg-accent"
      />
    </motion.div>
  </motion.div>
);

const LanguageSelector = ({ onSelect }: { onSelect: (lang: Language) => void }) => (
  <motion.div 
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className="min-h-screen flex flex-col items-center justify-center p-6"
  >
    <div className="max-w-md w-full space-y-8 text-center">
      <div className="space-y-2">
        <h2 className="text-4xl font-bold tracking-tight">Bienvenue / مرحباً / Welcome</h2>
        <p className="text-white/60">Choose your preferred language to continue</p>
      </div>
      
      <div className="grid gap-4">
        {LANGUAGES.map((lang) => (
          <Button 
            key={lang.code}
            variant="secondary"
            className="h-20 text-xl justify-between px-8 group"
            onClick={() => onSelect(lang.code as Language)}
          >
            <span>{lang.label}</span>
            <ChevronRight className="w-6 h-6 text-accent group-hover:translate-x-1 transition-transform" />
          </Button>
        ))}
      </div>
    </div>
  </motion.div>
);

const Onboarding = ({ language, t, onComplete }: { language: Language, t: any, onComplete: (user: UserType) => void }) => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<Partial<UserType>>({
    language,
    verified: false,
    role: null
  });
  const [isScanning, setIsScanning] = useState(false);

  const nextStep = () => setStep(s => s + 1);

  const onDrop = async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    setIsScanning(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      const data = await scanIDCard(base64);
      if (data) {
        setFormData(prev => ({
          ...prev,
          name: `${data.firstName} ${data.lastName}`,
          dob: data.dob,
          verified: true
        }));
        nextStep();
      }
      setIsScanning(false);
    };
    reader.readAsDataURL(file);
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop, 
    accept: { 'image/*': [] },
    multiple: false 
  });

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6">
      <div className="max-w-md w-full">
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div 
              key="step1"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <div className="w-16 h-16 bg-accent/10 rounded-2xl flex items-center justify-center mx-auto mb-4">
                  <Phone className="w-8 h-8 text-accent" />
                </div>
                <h2 className="text-3xl font-bold">{t.secureAuth}</h2>
                <p className="text-white/60">{t.enterPhone}</p>
              </div>

              <div className="space-y-4">
                <div className="flex gap-2" dir="ltr">
                  <div className="w-24 h-14 glass rounded-xl flex items-center justify-center gap-2">
                    <img src="https://flagcdn.com/dz.svg" className="w-6 rounded-sm" alt="DZ" />
                    <span className="font-mono">+213</span>
                  </div>
                  <input 
                    type="tel" 
                    placeholder="5xx xxx xxx"
                    className="flex-1 h-14 glass rounded-xl px-4 focus:ring-2 ring-accent outline-none font-mono text-lg"
                    onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                  />
                </div>
                <Button className="w-full h-14" onClick={nextStep}>{t.sendOtp}</Button>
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
              <div className="text-center space-y-2">
                <Shield className="w-16 h-16 text-accent mx-auto mb-4" />
                <h2 className="text-3xl font-bold">{t.identityVerification}</h2>
                <p className="text-white/60">{t.scanId}</p>
              </div>

              <div 
                {...getRootProps()} 
                className={cn(
                  "border-2 border-dashed rounded-3xl p-12 text-center transition-all cursor-pointer",
                  isDragActive ? "border-accent bg-accent/5" : "border-white/10 hover:border-white/20",
                  isScanning && "opacity-50 pointer-events-none"
                )}
              >
                <input {...getInputProps()} />
                {isScanning ? (
                  <div className="space-y-4">
                    <div className="w-12 h-12 border-4 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="font-mono text-accent animate-pulse uppercase">{t.aiScanning}</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <Camera className="w-12 h-12 text-white/40 mx-auto" />
                    <p className="text-white/60">{t.tapToCapture}</p>
                  </div>
                )}
              </div>

              <Button variant="ghost" className="w-full" onClick={nextStep}>{t.skipForNow}</Button>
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
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-bold">{t.choosePath}</h2>
                <p className="text-white/60">{t.howToUse}</p>
              </div>

              <div className="grid gap-4">
                <button 
                  onClick={() => setFormData(prev => ({ ...prev, role: 'pro' }))}
                  className={cn(
                    "p-8 rounded-3xl text-left transition-all border-2",
                    formData.role === 'pro' ? "border-accent bg-accent/5" : "border-white/5 bg-white/5 hover:bg-white/10"
                  )}
                >
                  <Hammer className={cn("w-12 h-12 mb-4", formData.role === 'pro' ? "text-accent" : "text-white/40")} />
                  <h3 className="text-2xl font-bold">{t.proPortal}</h3>
                  <p className="text-white/60">{t.proDesc}</p>
                </button>

                <button 
                  onClick={() => setFormData(prev => ({ ...prev, role: 'client' }))}
                  className={cn(
                    "p-8 rounded-3xl text-left transition-all border-2",
                    formData.role === 'client' ? "border-accent bg-accent/5" : "border-white/5 bg-white/5 hover:bg-white/10"
                  )}
                >
                  <Navigation className={cn("w-12 h-12 mb-4", formData.role === 'client' ? "text-accent" : "text-white/40")} />
                  <h3 className="text-2xl font-bold">{t.needBeacon}</h3>
                  <p className="text-white/60">{t.needDesc}</p>
                </button>
              </div>

              <Button 
                className="w-full h-14" 
                disabled={!formData.role}
                onClick={() => {
                  if (formData.role === 'pro') nextStep();
                  else {
                    const finalUser = {
                      id: Math.random().toString(36).substr(2, 9),
                      ...formData
                    } as UserType;
                    onComplete(finalUser);
                  }
                }}
              >
                {t.continue}
              </Button>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div 
              key="step4"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-bold">{t.selectCraft}</h2>
                <p className="text-white/60">{t.expertiseArea}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 max-h-[400px] overflow-y-auto p-2">
                {PROFESSIONS.map(prof => (
                  <button 
                    key={prof}
                    onClick={() => setFormData(prev => ({ ...prev, profession: prof }))}
                    className={cn(
                      "p-4 rounded-2xl text-center transition-all border-2 text-sm font-bold",
                      formData.profession === prof ? "border-accent bg-accent/5 text-accent" : "border-white/5 bg-white/5 hover:bg-white/10 text-white/60"
                    )}
                  >
                    {prof}
                  </button>
                ))}
              </div>

              <Button 
                className="w-full h-14" 
                disabled={!formData.profession}
                onClick={() => {
                  const finalUser = {
                    id: Math.random().toString(36).substr(2, 9),
                    ...formData
                  } as UserType;
                  onComplete(finalUser);
                }}
              >
                {t.finishRegistration}
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

const MainInterface = ({ 
  user, 
  socket, 
  activeTab, 
  setActiveTab,
  t
}: { 
  user: UserType, 
  socket: Socket | null, 
  activeTab: string, 
  setActiveTab: (t: any) => void,
  t: any
}) => {
  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <header className="h-16 glass-dark border-b border-white/5 flex items-center justify-between px-6 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center">
            <Hammer className="w-6 h-6 text-white" />
          </div>
          <span className="font-display text-2xl tracking-tight">KHDAM DZ</span>
        </div>
        <div className="flex items-center gap-4">
          <button className="w-10 h-10 glass rounded-full flex items-center justify-center text-white/60 hover:text-white">
            <Bell className="w-5 h-5" />
          </button>
          <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-accent/20">
            <img 
              src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name}`} 
              alt="Avatar" 
            />
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="flex-1 overflow-y-auto pb-24">
        <AnimatePresence mode="wait">
          {activeTab === 'home' && (
            <motion.div 
              key="home"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="p-6 space-y-8"
            >
              {user.role === 'client' ? <ClientHome t={t} /> : <ProHome user={user} t={t} />}
            </motion.div>
          )}
          {activeTab === 'feed' && <Feed key="feed" t={t} />}
          {activeTab === 'messages' && <Messenger key="messages" user={user} socket={socket} t={t} />}
          {activeTab === 'profile' && <Profile key="profile" user={user} t={t} />}
        </AnimatePresence>
      </main>

      {/* Bottom Nav */}
      <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[calc(100%-3rem)] max-w-lg glass-dark rounded-3xl p-2 flex items-center justify-between shadow-2xl border border-white/10">
        {[
          { id: 'home', icon: LayoutGrid, label: t.home },
          { id: 'feed', icon: Camera, label: t.feed },
          { id: 'messages', icon: MessageSquare, label: t.chat },
          { id: 'profile', icon: User, label: t.profile }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "flex flex-col items-center gap-1 px-6 py-2 rounded-2xl transition-all",
              activeTab === tab.id ? "bg-accent text-white" : "text-white/40 hover:text-white/60"
            )}
          >
            <tab.icon className="w-6 h-6" />
            <span className="text-[10px] font-bold uppercase tracking-wider">{tab.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

// --- Dashboard Components ---

const ClientHome = ({ t }: { t: any }) => {
  const [search, setSearch] = useState('');
  const [pros, setPros] = useState<UserType[]>([]);

  useEffect(() => {
    fetch('/api/pros').then(res => res.json()).then(setPros);
  }, []);

  return (
    <div className="space-y-8">
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40 w-5 h-5" />
        <input 
          type="text" 
          placeholder={t.searchPro}
          className="w-full h-14 glass rounded-2xl pl-12 pr-4 focus:ring-2 ring-accent outline-none"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold">{t.verifiedPros}</h3>
          <button className="text-accent text-sm font-bold uppercase tracking-wider">{t.viewMap}</button>
        </div>
        <div className="grid gap-4">
          {pros.filter(p => p.profession?.toLowerCase().includes(search.toLowerCase())).map(pro => (
            <Card key={pro.id} className="flex items-center gap-4 hover:bg-white/10 transition-colors cursor-pointer">
              <div className="w-16 h-16 rounded-2xl overflow-hidden shrink-0">
                <img src={pro.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${pro.name}`} alt={pro.name} />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h4 className="font-bold">{pro.name}</h4>
                  {pro.verified && <CheckCircle2 className="w-4 h-4 text-accent" />}
                </div>
                <p className="text-white/60 text-sm">{pro.profession}</p>
                <div className="flex items-center gap-4 mt-2">
                  <span className="text-xs font-mono text-accent">★ 4.9 (24 reviews)</span>
                  <span className="text-xs font-mono text-white/40">2.4 km away</span>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white/20" />
            </Card>
          ))}
        </div>
      </div>

      <Card className="bg-accent/10 border-accent/20">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-accent rounded-xl flex items-center justify-center shrink-0">
            <AlertCircle className="w-6 h-6 text-white" />
          </div>
          <div>
            <h4 className="font-bold">{t.emergencyFix}</h4>
            <p className="text-sm text-white/60">{t.emergencyDesc}</p>
          </div>
          <Button className="ml-auto bg-white text-accent hover:bg-white/90 shadow-none">{t.sos}</Button>
        </div>
      </Card>
    </div>
  );
};

const ProHome = ({ user, t }: { user: UserType, t: any }) => {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4">
        <Card className="text-center space-y-2">
          <p className="text-white/40 text-xs font-bold uppercase tracking-wider">{t.earnings}</p>
          <p className="text-3xl font-display text-accent">45,200 <span className="text-sm">{t.da}</span></p>
        </Card>
        <Card className="text-center space-y-2">
          <p className="text-white/40 text-xs font-bold uppercase tracking-wider">{t.jobsDone}</p>
          <p className="text-3xl font-display">12</p>
        </Card>
      </div>

      <div className="space-y-4">
        <h3 className="text-xl font-bold">{t.activeRequests}</h3>
        <div className="space-y-4">
          {[1, 2].map(i => (
            <Card key={i} className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden">
                    <img src={`https://api.dicebear.com/7.x/avataaars/svg?seed=Client${i}`} alt="Client" />
                  </div>
                  <div>
                    <p className="font-bold">Ahmed B.</p>
                    <p className="text-xs text-white/40">Kouba, Algiers</p>
                  </div>
                </div>
                <span className="px-3 py-1 bg-accent/10 text-accent rounded-full text-xs font-bold">{t.new}</span>
              </div>
              <div>
                <h4 className="font-bold">Burst Pipe in Kitchen</h4>
                <p className="text-sm text-white/60 mt-1">Water is leaking everywhere, need someone ASAP.</p>
              </div>
              <div className="flex gap-2">
                <Button className="flex-1">{t.accept}</Button>
                <Button variant="secondary" className="flex-1">{t.decline}</Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
};

const Feed = ({ t }: { t: any }) => {
  const [posts, setPosts] = useState<FeedPost[]>([]);

  useEffect(() => {
    fetch('/api/feed').then(res => res.json()).then(setPosts);
  }, []);

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold">{t.khdamFeed}</h2>
        <Button variant="secondary" className="w-12 h-12 p-0 rounded-full">
          <Plus className="w-6 h-6" />
        </Button>
      </div>
      
      <div className="space-y-8">
        {posts.length > 0 ? posts.map(post => (
          <div key={post.id} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full overflow-hidden">
                <img src={post.pro_avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${post.pro_name}`} alt={post.pro_name} />
              </div>
              <div>
                <p className="font-bold">{post.pro_name}</p>
                <p className="text-xs text-white/40">{new Date(post.created_at).toLocaleDateString()}</p>
              </div>
            </div>
            <div className="rounded-3xl overflow-hidden aspect-video relative">
              <img src={post.image_url} className="w-full h-full object-cover" alt="Post" />
            </div>
            <p className="text-white/80">{post.description}</p>
          </div>
        )) : (
          <div className="text-center py-20 space-y-4">
            <Camera className="w-16 h-16 text-white/10 mx-auto" />
            <p className="text-white/40">{t.noPosts}</p>
          </div>
        )}
      </div>
    </div>
  );
};

const Messenger = ({ user, socket, t }: { user: UserType, socket: Socket | null, t: any }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');

  useEffect(() => {
    if (socket) {
      socket.on('receive_message', (msg: Message) => {
        setMessages(prev => [...prev, msg]);
      });
    }
  }, [socket]);

  const sendMessage = () => {
    if (!input.trim() || !socket) return;
    const msg: Message = {
      id: Math.random().toString(36).substr(2, 9),
      sender_id: user.id,
      receiver_id: 'other-user', // Mock for demo
      content: input,
      type: 'text',
      timestamp: new Date().toISOString()
    };
    socket.emit('send_message', msg);
    setMessages(prev => [...prev, msg]);
    setInput('');
  };

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {messages.map(msg => (
          <div key={msg.id} className={cn(
            "max-w-[80%] p-4 rounded-2xl",
            msg.sender_id === user.id ? "bg-accent ml-auto rounded-tr-none" : "glass mr-auto rounded-tl-none"
          )}>
            <p>{msg.content}</p>
            <p className="text-[10px] opacity-50 mt-1">{new Date(msg.timestamp).toLocaleTimeString()}</p>
          </div>
        ))}
      </div>
      <div className="p-4 glass-dark border-t border-white/5 flex items-center gap-2">
        <button className="w-10 h-10 glass rounded-full flex items-center justify-center text-white/60">
          <Mic className="w-5 h-5" />
        </button>
        <input 
          type="text" 
          placeholder={t.typeMessage}
          className="flex-1 h-12 glass rounded-2xl px-4 outline-none"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
        />
        <button 
          onClick={sendMessage}
          className="w-12 h-12 bg-accent rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
        >
          <Send className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

const Profile = ({ user, t }: { user: UserType, t: any }) => (
  <div className="p-6 space-y-8">
    <div className="text-center space-y-4">
      <div className="w-32 h-32 rounded-3xl overflow-hidden mx-auto border-4 border-accent/20">
        <img src={user.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.name}`} alt="Profile" />
      </div>
      <div>
        <h2 className="text-3xl font-bold">{user.name}</h2>
        <p className="text-accent font-mono uppercase tracking-widest text-sm">{user.role}</p>
      </div>
    </div>

    <div className="grid gap-4">
      <Card className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="w-5 h-5 text-accent" />
          <span>{t.identityVerified}</span>
        </div>
        {user.verified ? <CheckCircle2 className="w-5 h-5 text-accent" /> : <AlertCircle className="w-5 h-5 text-white/20" />}
      </Card>
      <Card className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Phone className="w-5 h-5 text-accent" />
          <span>{user.phone}</span>
        </div>
      </Card>
      <Card className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <MapPin className="w-5 h-5 text-accent" />
          <span>Algiers, Algeria</span>
        </div>
      </Card>
    </div>

    <Button variant="secondary" className="w-full text-red-500 hover:bg-red-500/10 border-red-500/20">{t.signOut}</Button>
  </div>
);
