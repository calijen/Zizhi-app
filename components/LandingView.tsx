import React, { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { 
  BookOpen, 
  Search, 
  CheckCircle2, 
  ChevronDown, 
  ArrowRight, 
  Brain, 
  Lock, 
  Star, 
  Zap, 
  Feather, 
  Layers 
} from 'lucide-react';
import { Logo } from './icons';
import AuthView from './AuthView';
import { auth } from '../firebase';
import {
  HeroAppInterfaceSvg,
  ReaderNotebookUiSvg,
  FlashcardsUiSvg,
  AiLibrarianUiSvg,
} from './LandingIllustrations';

interface LandingViewProps {
  onEnter: () => void;
  onLogin: (user: any) => void;
}

const FAQ_ITEMS = [
  {
    question: "Is Zizhi local-first and private?",
    answer: "Yes. Your uploaded EPUBs, PDFs, highlights, side notes, and notebooks are stored locally in your browser's IndexedDB engine. Signing in syncs your quotes and notes to Firebase securely."
  },
  {
    question: "What book formats are supported?",
    answer: "Zizhi supports native EPUB and PDF file uploads with custom serif and sans-serif fonts, adjustable line spacing, and multiple reading themes."
  },
  {
    question: "How does the Zizhi AI Librarian work?",
    answer: "Zizhi connects via a secure server-side API proxy to read your saved highlights, answer cross-book questions, filter quotes semantically, and generate audio summaries."
  },
  {
    question: "Can I export my highlights and quote cards?",
    answer: "Yes. You can generate custom visual quote cards in multiple presets and download them as high-resolution PNGs, or export your notebook pages to PDF."
  },
  {
    question: "Do I need an account to start reading?",
    answer: "Yes—simply sign in or create a free account to start reading, taking notes, and saving your library."
  }
];

const TESTIMONIALS = [
  {
    quote: "Zizhi changed how I prepare lecture notes. Having my side notes, quote collections, and AI library chat in one local-first tool is essential.",
    author: "Dr. Aris Thorne",
    role: "Professor of Literature & History",
    tag: "Verified Scholar",
    bg: "bg-[#FFF9C4]"
  },
  {
    quote: "The 3D flashcard recall system and quote export feature make sharing insights effortless. Finally, an app that values deep reading over streaks.",
    author: "Maya Lin",
    role: "Independent Essayist & Researcher",
    tag: "Active Reader",
    bg: "bg-[#E0F7FA]"
  },
  {
    quote: "Most reading trackers just want me to finish 50 books a year. Zizhi helps me synthesize concepts across Nietzsche, McLuhan, and Harari.",
    author: "Samuel Vance",
    role: "Philosophy Student & Writer",
    tag: "Power User",
    bg: "bg-[#F5E6D3]"
  }
];

const LandingView: React.FC<LandingViewProps> = ({ onEnter, onLogin }) => {
  const [showAuth, setShowAuth] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleStart = () => {
    if (auth.currentUser) {
      onEnter();
    } else {
      setShowAuth(true);
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF7F0] text-[#1A1A1A] selection:bg-[#FFCC00] selection:text-black overflow-x-hidden relative font-sans">
      <AnimatePresence>
        {showAuth && (
          <AuthView 
            onClose={() => setShowAuth(false)} 
            onLogin={(user) => {
              onLogin(user);
              onEnter();
            }} 
          />
        )}
      </AnimatePresence>

      {/* Navigation Header */}
      <header className="sticky top-0 z-50 bg-[#FAF7F0]/95 backdrop-blur-md w-full border-b-3 sm:border-b-4 border-black px-4 sm:px-8 py-3 sm:py-4">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-8">
          <Logo />

          <nav className="hidden md:flex items-center gap-6 text-xs font-black uppercase tracking-wider">
            <button onClick={() => scrollToSection('features')} className="hover:text-[#D97706] transition-colors whitespace-nowrap shrink-0">Features</button>
            <button onClick={() => scrollToSection('about')} className="hover:text-[#D97706] transition-colors whitespace-nowrap shrink-0">About</button>
            <button onClick={() => scrollToSection('testimonials')} className="hover:text-[#D97706] transition-colors whitespace-nowrap shrink-0">Reviews</button>
            <button onClick={() => scrollToSection('faq')} className="hover:text-[#D97706] transition-colors whitespace-nowrap shrink-0">FAQ</button>
          </nav>
          
          <div className="flex items-center shrink-0">
            <button 
              onClick={handleStart}
              className="bg-[#FFCC00] text-black border-2 border-black shadow-[3px_3px_0_black] hover:bg-[#FFE055] active:translate-x-[1px] active:translate-y-[1px] px-5 sm:px-6 py-2.5 text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap shrink-0"
            >
              Start Reading
            </button>
          </div>
        </div>
      </header>

      {/* HERO SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-8 sm:pt-12 md:pt-16 pb-12 sm:pb-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
          
          {/* Hero Left Column */}
          <div className="lg:col-span-6 flex flex-col items-start gap-5 sm:gap-6">
            <div className="inline-block bg-[#1A1A1A] text-[#FFCC00] font-black text-xs uppercase tracking-[0.2em] px-3.5 py-1.5 border-2 border-black shadow-[2px_2px_0_black]">
              THE ANTIFLEX READING APP
            </div>

            <h1 className="text-3xl sm:text-5xl lg:text-6xl max-w-xl font-black uppercase tracking-tight leading-[1.05] text-black italic">
              MOST READING APPS COUNT BOOKS.
            </h1>

            <div className="border-t-3 sm:border-t-4 border-black w-20 sm:w-24 my-0.5" />

            <h2 className="text-2xl sm:text-4xl lg:text-4xl font-serif font-black italic text-[#8B4513] leading-snug">
              ZIZHI HELPS YOU LEARN FROM THEM.
            </h2>

            {/* Feature Indicator Strip (Non-clickable) */}
            <div className="w-full grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2">
              <div className="p-2.5 sm:p-3 border-2 border-black bg-white shadow-[2px_2px_0_black] flex items-center gap-2">
                <div className="w-6 h-6 sm:w-7 sm:h-7 bg-[#FFCC00] border border-black flex items-center justify-center shrink-0">
                  <BookOpen className="w-3.5 h-3.5 text-black" />
                </div>
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-black">READ</span>
              </div>

              <div className="p-2.5 sm:p-3 border-2 border-black bg-white shadow-[2px_2px_0_black] flex items-center gap-2">
                <div className="w-6 h-6 sm:w-7 sm:h-7 bg-[#00E5FF] border border-black flex items-center justify-center shrink-0">
                  <Feather className="w-3.5 h-3.5 text-black" />
                </div>
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-black">TAKE NOTES</span>
              </div>

              <div className="p-2.5 sm:p-3 border-2 border-black bg-white shadow-[2px_2px_0_black] flex items-center gap-2">
                <div className="w-6 h-6 sm:w-7 sm:h-7 bg-[#FFCC00] border border-black flex items-center justify-center shrink-0">
                  <Layers className="w-3.5 h-3.5 text-black" />
                </div>
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-black">REMEMBER</span>
              </div>

              <div className="p-2.5 sm:p-3 border-2 border-black bg-white shadow-[2px_2px_0_black] flex items-center gap-2">
                <div className="w-6 h-6 sm:w-7 sm:h-7 bg-[#00E5FF] border border-black flex items-center justify-center shrink-0">
                  <Search className="w-3.5 h-3.5 text-black" />
                </div>
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-black">ASK ZIZHI</span>
              </div>
            </div>

            {/* Single Action Button */}
            <div className="w-full pt-2 sm:pt-4">
              <button 
                onClick={handleStart}
                className="w-full sm:w-auto bg-[#FFCC00] text-black border-3 sm:border-4 border-black shadow-[4px_4px_0_black] sm:shadow-[6px_6px_0_black] hover:bg-[#FFE055] active:translate-x-[2px] active:translate-y-[2px] py-4 px-8 sm:px-10 font-black uppercase tracking-widest text-xs sm:text-base flex items-center justify-center gap-3 transition-all min-h-[52px]"
              >
                <span>Start Reading</span>
                <ArrowRight className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Hero Right Column: Actual App Interface Vector Schematic */}
          <div className="lg:col-span-6 relative flex justify-center items-center py-2 sm:py-4">
            <div className="w-full max-w-xl">
              <HeroAppInterfaceSvg />
            </div>
          </div>

        </div>
      </section>

      {/* SECTION BREAK STRIP */}
      <div className="bg-black text-white py-3 sm:py-4 border-y-3 sm:border-y-4 border-black overflow-hidden select-none">
        <div className="flex whitespace-nowrap animate-marquee gap-8 text-[11px] sm:text-xs font-black uppercase tracking-[0.2em]">
          <span>★ LOCAL-FIRST E-READER</span>
          <span>★ SPIRAL NOTEBOOK & SIDE NOTES</span>
          <span>★ 3D FLASHCARD RECALL</span>
          <span>★ ZIZHI AI LIBRARIAN</span>
          <span>★ LOCAL-FIRST E-READER</span>
          <span>★ SPIRAL NOTEBOOK & SIDE NOTES</span>
          <span>★ 3D FLASHCARD RECALL</span>
          <span>★ ZIZHI AI LIBRARIAN</span>
        </div>
      </div>

      {/* PRODUCT FEATURES SECTION (3 Core Engines) */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-20">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4">
          <div className="inline-block bg-[#00E5FF] text-black font-black text-xs uppercase tracking-[0.2em] px-3 py-1 border-2 border-black shadow-[2px_2px_0_black]">
            THREE CORE ENGINES
          </div>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight italic">
            BUILT FOR ACTIVE LEARNERS
          </h2>
          <p className="font-serif text-base sm:text-lg text-black/80">
            Turn everyday reading into an organized, searchable second brain.
          </p>
        </div>

        <div className="space-y-12 sm:space-y-16">
          {/* Feature 1 */}
          <div className="bg-white border-3 sm:border-4 border-black p-5 sm:p-8 lg:p-10 shadow-[6px_6px_0_black] sm:shadow-[10px_10px_0_black] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 bg-[#FFCC00] border-2 border-black px-3 py-1 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_black]">
                <BookOpen className="w-4 h-4 text-black" />
                <span>01. E-Reader & Notebook</span>
              </div>
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight">
                Read Without Passive Skimming
              </h3>
              <p className="font-serif text-sm sm:text-base text-black/80 leading-relaxed">
                Upload EPUBs and PDFs into a crisp reader paired with a spiral-bound notebook for side notes, sticky bookmarks, sketches, and embedded images.
              </p>
              <ul className="space-y-2 text-xs font-black uppercase tracking-wider text-black/80 pt-1">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#8B4513] shrink-0" /> Chapters & highlights sidebar
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#8B4513] shrink-0" /> Freehand ink, sticky notes & image clips
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#8B4513] shrink-0" /> 800-word audio summaries per book
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <ReaderNotebookUiSvg />
            </div>
          </div>

          {/* Feature 2 */}
          <div className="bg-white border-3 sm:border-4 border-black p-5 sm:p-8 lg:p-10 shadow-[6px_6px_0_black] sm:shadow-[10px_10px_0_black] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 order-2 lg:order-1">
              <FlashcardsUiSvg />
            </div>

            <div className="lg:col-span-5 order-1 lg:order-2 space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 bg-[#00E5FF] border-2 border-black px-3 py-1 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_black]">
                <Layers className="w-4 h-4 text-black" />
                <span>02. Active Recall & Cards</span>
              </div>
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight">
                Retain Key Insights Forever
              </h3>
              <p className="font-serif text-sm sm:text-base text-black/80 leading-relaxed">
                Flip through saved highlights on 3D index cards, filter passages semantically by topic or author, and export crisp quote cards.
              </p>
              <ul className="space-y-2 text-xs font-black uppercase tracking-wider text-black/80 pt-1">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D97706] shrink-0" /> Interactive 3D flashcard review
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D97706] shrink-0" /> One-click jump back to exact book page
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#D97706] shrink-0" /> High-resolution PNG quote sharing
                </li>
              </ul>
            </div>
          </div>

          {/* Feature 3 */}
          <div className="bg-white border-3 sm:border-4 border-black p-5 sm:p-8 lg:p-10 shadow-[6px_6px_0_black] sm:shadow-[10px_10px_0_black] grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-4 sm:space-y-5">
              <div className="inline-flex items-center gap-2 bg-[#FFCC00] border-2 border-black px-3 py-1 text-xs font-black uppercase tracking-wider shadow-[2px_2px_0_black]">
                <Search className="w-4 h-4 text-black" />
                <span>03. AI Librarian</span>
              </div>
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-black uppercase tracking-tight">
                Conversational Library Intelligence
              </h3>
              <p className="font-serif text-sm sm:text-base text-black/80 leading-relaxed">
                Ask Zizhi across all your saved highlights to connect ideas between different authors and receive curated reading recommendations.
              </p>
              <ul className="space-y-2 text-xs font-black uppercase tracking-wider text-black/80 pt-1">
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#8B4513] shrink-0" /> Cross-book concept synthesis
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#8B4513] shrink-0" /> Saved chat session history
                </li>
                <li className="flex items-center gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#8B4513] shrink-0" /> Personalized scholarly recommendations
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <AiLibrarianUiSvg />
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT SECTION */}
      <section id="about" className="bg-[#FFF9C4]/60 py-16 sm:py-20 border-y-3 sm:border-y-4 border-black">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 space-y-10 sm:space-y-12">
          
          <div className="text-center space-y-3 sm:space-y-4 max-w-3xl mx-auto">
            <div className="inline-block bg-[#1A1A1A] text-[#FFCC00] font-black text-xs uppercase tracking-[0.2em] px-3.5 py-1.5 border-2 border-black shadow-[2px_2px_0_black]">
              OUR MANIFESTO
            </div>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight text-black italic">
              AGAINST THE READING FLEX
            </h2>
          </div>

          <div className="bg-white border-3 sm:border-4 border-black p-6 sm:p-10 shadow-[8px_8px_0_black] sm:shadow-[10px_10px_0_black] font-serif space-y-5 text-sm sm:text-lg text-black/90 leading-relaxed">
            <p>
              Modern reading culture often treats books like a vanity score—how many titles you rushed through this year or how tall your shelf looks.
            </p>
            <p className="font-bold italic text-[#8B4513]">
              Skimming 50 books without retaining a single concept is an illusion of learning.
            </p>
            <p>
              Zizhi is built for active thinkers, researchers, and lifelong learners who care about <strong className="text-black underline">retention, side notes, and synthesis</strong>.
            </p>
          </div>

          {/* Three Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
            <div className="bg-white border-2 sm:border-3 border-black p-5 sm:p-6 shadow-[4px_4px_0_black]">
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#FFCC00] text-black border-2 border-black flex items-center justify-center font-black mb-3">
                <Lock className="w-5 h-5" />
              </div>
              <h4 className="font-black uppercase text-xs sm:text-sm mb-2 text-black">Local-First Engine</h4>
              <p className="font-serif text-xs text-black/75 leading-relaxed">
                Your books and notes live inside your browser's IndexedDB storage. You own your knowledge.
              </p>
            </div>

            <div className="bg-white border-2 sm:border-3 border-black p-5 sm:p-6 shadow-[4px_4px_0_black]">
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#00E5FF] text-black border-2 border-black flex items-center justify-center font-black mb-3">
                <Brain className="w-5 h-5" />
              </div>
              <h4 className="font-black uppercase text-xs sm:text-sm mb-2 text-black">Active Recall</h4>
              <p className="font-serif text-xs text-black/75 leading-relaxed">
                Turn passive highlights into interactive 3D flashcard decks and structured notebook pages.
              </p>
            </div>

            <div className="bg-white border-2 sm:border-3 border-black p-5 sm:p-6 shadow-[4px_4px_0_black]">
              <div className="w-9 h-9 sm:w-10 sm:h-10 bg-[#FFCC00] text-black border-2 border-black flex items-center justify-center font-black mb-3">
                <Zap className="w-5 h-5" />
              </div>
              <h4 className="font-black uppercase text-xs sm:text-sm mb-2 text-black">Zero Exposure AI</h4>
              <p className="font-serif text-xs text-black/75 leading-relaxed">
                Server-side proxied AI analyzes your library without exposing API keys or tracking data.
              </p>
            </div>
          </div>

        </div>
      </section>

      {/* TESTIMONIALS SECTION */}
      <section id="testimonials" className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-20">
        <div className="text-center max-w-3xl mx-auto mb-12 sm:mb-16 space-y-3 sm:space-y-4">
          <div className="inline-block bg-[#FFCC00] text-black font-black text-xs uppercase tracking-[0.2em] px-3 py-1 border-2 border-black shadow-[2px_2px_0_black]">
            COMMUNITY FEEDBACK
          </div>
          <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight italic">
            WHAT READERS ARE SAYING
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {TESTIMONIALS.map((t, index) => (
            <div 
              key={index}
              className={`p-6 sm:p-8 border-3 sm:border-4 border-black shadow-[6px_6px_0_black] sm:shadow-[8px_8px_0_black] flex flex-col justify-between ${t.bg}`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current text-black" />
                    ))}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-black/70">
                    {t.tag}
                  </span>
                </div>
                <p className="font-serif text-xs sm:text-sm leading-relaxed text-black/90 italic">
                  “{t.quote}”
                </p>
              </div>

              <div className="mt-6 sm:mt-8 pt-3 border-t-2 border-black/20">
                <div className="font-black uppercase text-xs text-black">{t.author}</div>
                <div className="text-[11px] font-serif font-bold text-black/60">{t.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ SECTION */}
      <section id="faq" className="bg-[#FAF7F0] py-16 sm:py-20 border-t-3 sm:border-t-4 border-black">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 space-y-10 sm:space-y-12">
          
          <div className="text-center space-y-3 sm:space-y-4">
            <div className="inline-block bg-[#00E5FF] text-black font-black text-xs uppercase tracking-[0.2em] px-3 py-1 border-2 border-black shadow-[2px_2px_0_black]">
              QUESTIONS & ANSWERS
            </div>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black uppercase tracking-tight italic">
              FREQUENTLY ASKED QUESTIONS
            </h2>
          </div>

          <div className="space-y-3 sm:space-y-4">
            {FAQ_ITEMS.map((item, index) => {
              const isOpen = openFaq === index;
              return (
                <div 
                  key={index}
                  className="bg-white border-2 sm:border-3 border-black shadow-[3px_3px_0_black] sm:shadow-[4px_4px_0_black] overflow-hidden transition-all"
                >
                  <button 
                    onClick={() => setOpenFaq(isOpen ? null : index)}
                    className="w-full p-4 sm:p-5 text-left flex justify-between items-center gap-3 hover:bg-amber-50 transition-colors"
                  >
                    <span className="font-black uppercase text-xs sm:text-base text-black">
                      {item.question}
                    </span>
                    <ChevronDown className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform duration-200 text-black shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {isOpen && (
                    <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-1 border-t-2 border-black/10 font-serif text-xs sm:text-sm text-black/80 leading-relaxed">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

        </div>
      </section>

      {/* FINAL CALL TO ACTION (CTA) */}
      <section className="bg-[#FFCC00] border-t-3 sm:border-t-4 border-black py-16 sm:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 text-center space-y-6 sm:space-y-8">
          <h2 className="text-3xl sm:text-5xl lg:text-6xl font-black uppercase tracking-tight leading-none italic text-black">
            READY TO TURN READING INTO LASTING KNOWLEDGE?
          </h2>

          <p className="font-serif text-base sm:text-xl font-bold text-black/85 max-w-2xl mx-auto">
            No paywalls, no tracking, no reading streak pressure. Start building your second brain today.
          </p>

          <div className="flex justify-center items-center pt-2 sm:pt-4">
            <button 
              onClick={handleStart}
              className="bg-[#1A1A1A] text-[#FFCC00] border-3 sm:border-4 border-black shadow-[4px_4px_0_black] sm:shadow-[6px_6px_0_black] hover:bg-black active:translate-x-[2px] active:translate-y-[2px] py-4 px-10 font-black uppercase tracking-widest text-xs sm:text-base transition-all min-h-[52px]"
            >
              Start Reading
            </button>
          </div>
        </div>
      </section>

      {/* SIMPLE FOOTER */}
      <footer className="bg-[#1A1A1A] text-white border-t-3 sm:border-t-4 border-black py-10 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col md:flex-row justify-between items-center gap-6 sm:gap-8">
          <div className="flex flex-col items-center md:items-start gap-2">
            <Logo />
            <span className="text-xs font-serif text-white/60">Active reading & note-taking engine for deep thinkers.</span>
          </div>

          <div className="flex flex-wrap justify-center gap-4 sm:gap-6 text-xs font-black uppercase tracking-wider text-white/80">
            <button onClick={() => scrollToSection('features')} className="hover:text-[#FFCC00] transition-colors">Features</button>
            <button onClick={() => scrollToSection('about')} className="hover:text-[#FFCC00] transition-colors">About</button>
            <button onClick={() => scrollToSection('testimonials')} className="hover:text-[#FFCC00] transition-colors">Reviews</button>
            <button onClick={() => scrollToSection('faq')} className="hover:text-[#FFCC00] transition-colors">FAQ</button>
            <button onClick={handleStart} className="hover:text-[#FFCC00] transition-colors">Start Reading</button>
          </div>

          <div className="text-[11px] font-mono text-white/50">
            © {new Date().getFullYear()} Zizhi Engine. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingView;
