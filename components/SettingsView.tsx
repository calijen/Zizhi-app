
import React, { useCallback } from 'react';
import { Stack, Text, Group, Slider, SimpleGrid } from '@mantine/core';
import type { Theme, ThemeFont, QuizFrequency, QuizQuestionCount, QuizSettings, EngagementPreference } from '../types';

interface SettingsViewProps {
  currentTheme: Theme;
  onThemeChange: (theme: Theme) => void;
  themes: { [key: string]: Theme };
  fonts: ThemeFont[];
  textures: { [key: string]: { name: string; style: string } };
  quizSettings: QuizSettings;
  onQuizSettingsChange: (settings: QuizSettings) => void;
}

const QUESTION_COUNT_OPTIONS: { value: QuizQuestionCount; label: string; desc: string }[] = [
  { value: 1, label: 'Up to 1', desc: 'A single thoughtful prompt before reading.' },
  { value: 3, label: 'Up to 3', desc: 'Room to explore a few angles at your pace.' },
  { value: 5, label: 'Up to 5', desc: 'A longer reflective conversation session.' },
];

const FREQUENCY_OPTIONS: { value: QuizFrequency; label: string; desc: string }[] = [
  { value: 'always', label: 'Every Open', desc: 'Show each time you reopen a book.' },
  { value: 'daily', label: 'Once a Day', desc: 'At most once every 24 hours per book.' },
  { value: 'weekly', label: 'Once a Week', desc: 'At most once every 7 days per book.' },
  { value: 'monthly', label: 'Once a Month', desc: 'At most once every 30 days per book.' },
];

const ENGAGEMENT_OPTIONS: { value: EngagementPreference; label: string; desc: string }[] = [
  { value: 'auto', label: 'Adaptive', desc: 'Adjusts naturally as you talk through ideas.' },
  { value: 'exploration', label: 'Exploration', desc: 'Accessible prompts for clarity and reflection.' },
  { value: 'deeper_thinking', label: 'Deeper Thinking', desc: 'Interpretation, assumptions, and connections.' },
  { value: 'intellectual_challenge', label: 'Challenge', desc: 'Counterarguments, edge cases, and synthesis.' },
];

export default function SettingsView({
  currentTheme,
  onThemeChange,
  themes,
  fonts,
  quizSettings,
  onQuizSettingsChange,
}: SettingsViewProps) {
  const updateTheme = useCallback((updates: Partial<Theme>) => {
    onThemeChange({ ...currentTheme, ...updates });
  }, [currentTheme, onThemeChange]);

  const updateQuiz = useCallback((updates: Partial<QuizSettings>) => {
    onQuizSettingsChange({ ...quizSettings, ...updates });
  }, [quizSettings, onQuizSettingsChange]);

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-16 pb-56 animate-fade-in relative text-[var(--color-primary-text)]">
        <header className="border-b-8 border-[var(--color-border-color)] pb-8">
            <h2 className="text-4xl font-black uppercase tracking-tighter italic">Library Settings</h2>
            <p className="text-[11px] font-black uppercase tracking-[0.2em] text-[var(--color-secondary-text)] mt-2">Personalize your reading experience</p>
        </header>

        <section>
            <h3 className="text-[12px] font-black uppercase tracking-widest text-[var(--color-secondary-text)] mb-8 flex items-center gap-4">
                <span className="w-8 h-1 bg-current" /> Reading Presets
            </h3>
            <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="xl">
                {(Object.values(themes) as Theme[]).map((t: Theme) => (
                    <button 
                        key={t.id} 
                        onClick={() => onThemeChange(t)} 
                        className={`p-6 text-left transition-all border-4 ${currentTheme.id === t.id ? 'border-black bg-[var(--color-surface)] shadow-[8px_8px_0_black] -translate-y-1' : 'border-[var(--color-border-color)] opacity-60 hover:opacity-100 hover:border-black'}`} 
                        style={{ borderRadius: '0px' }}
                    >
                        <div className="w-full h-16 mb-4 border-4 border-black" style={{ backgroundColor: t.colors.background }} />
                        <Text className="text-[15px] font-black uppercase tracking-tight mb-2">{t.name}</Text>
                        <Text className="text-[11px] font-bold text-[var(--color-secondary-text)] leading-relaxed line-clamp-2">
                            {t.id === 'warm' && 'Soft tones for extended daylight reading sessions.'}
                            {t.id === 'quiet' && 'Stark, minimal layout for deep focus and study.'}
                            {t.id === 'nocturne' && 'Reduced contrast palette for nighttime comfort.'}
                        </Text>
                    </button>
                ))}
            </SimpleGrid>
        </section>

        <section className="space-y-10">
            <h3 className="text-[12px] font-black uppercase tracking-widest text-[var(--color-secondary-text)] mb-8 flex items-center gap-4">
                <span className="w-8 h-1 bg-current" /> Typography & Layout
            </h3>
            <div className="space-y-10">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                    {fonts.map(f => (
                        <button 
                            key={f.name} 
                            onClick={() => updateTheme({font: f})} 
                            className={`p-6 border-4 text-left transition-all ${currentTheme.font.name === f.name ? 'border-black bg-[var(--color-surface)] shadow-[6px_6px_0_black] -translate-y-1' : 'border-[var(--color-border-color)] hover:border-black'}`} 
                            style={{ borderRadius: '0px' }}
                        >
                            <p className="text-[12px] font-black mb-3 uppercase tracking-tighter">{f.name}</p>
                            <p className="text-xl italic leading-tight" style={{ fontFamily: f.serif }}>Aa</p>
                        </button>
                    ))}
                </div>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-16 pt-4">
                    <Stack gap="xl">
                        <Group justify="space-between">
                            <label className="text-[11px] font-black uppercase text-[var(--color-secondary-text)] tracking-widest">Text Size</label>
                            <span className="text-[11px] font-black bg-black text-white px-2 py-0.5">{Math.round(currentTheme.fontSize * 100)}%</span>
                        </Group>
                        <Slider 
                            value={currentTheme.fontSize} 
                            onChange={(v) => updateTheme({fontSize: v})} 
                            min={0.8} max={2.0} step={0.05} 
                            label={null} color="black" size="xl" radius={0}
                            styles={{ track: { border: '2px solid var(--color-border-color)' }, thumb: { borderRadius: 0, border: '2px solid black' } }}
                        />
                    </Stack>
                    <Stack gap="xl">
                        <Group justify="space-between">
                            <label className="text-[11px] font-black uppercase text-[var(--color-secondary-text)] tracking-widest">Line Spacing</label>
                            <span className="text-[11px] font-black bg-black text-white px-2 py-0.5">{currentTheme.lineHeight}</span>
                        </Group>
                        <Slider 
                            value={currentTheme.lineHeight} 
                            onChange={(v) => updateTheme({lineHeight: v})} 
                            min={1.4} max={2.8} step={0.1} 
                            label={null} color="black" size="xl" radius={0}
                            styles={{ track: { border: '2px solid var(--color-border-color)' }, thumb: { borderRadius: 0, border: '2px solid black' } }}
                        />
                    </Stack>
                </div>
            </div>
        </section>

        <section className="space-y-8">
            <h3 className="text-[12px] font-black uppercase tracking-widest text-[var(--color-secondary-text)] flex items-center gap-4">
                <span className="w-8 h-1 bg-current" /> Reading Companion &amp; Check-Ins
            </h3>

            <div className="p-6 border-4 border-[var(--color-border-color)] bg-[var(--color-surface)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1 max-w-lg">
                    <p className="text-[15px] font-black uppercase tracking-tight">
                        Guided Reading Conversations
                    </p>
                    <p className="text-[12px] font-bold text-[var(--color-secondary-text)] leading-relaxed">
                        Appears when you reopen a book after reading past chapter 1 (or 8% progress). Adapts automatically to any book—using your highlights, notes, notebooks, and related ideas across your library to spark thoughtful discussion instead of exam-style recall.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => updateQuiz({ enabled: !quizSettings.enabled })}
                    aria-pressed={quizSettings.enabled}
                    className={`shrink-0 px-5 py-2.5 border-4 border-black font-sans text-xs font-black uppercase tracking-wider transition-all whitespace-nowrap ${
                        quizSettings.enabled
                            ? 'bg-cyan-400 text-black shadow-[4px_4px_0_black]'
                            : 'bg-[var(--color-background)] text-[var(--color-secondary-text)] opacity-80 hover:opacity-100'
                    }`}
                >
                    {quizSettings.enabled ? 'Enabled' : 'Disabled'}
                </button>
            </div>

            <div className={`space-y-8 transition-opacity ${quizSettings.enabled ? 'opacity-100' : 'opacity-45 pointer-events-none'}`}>
                <div className="space-y-4">
                    <p className="text-[11px] font-black uppercase text-[var(--color-secondary-text)] tracking-widest">
                        Conversation Depth
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {ENGAGEMENT_OPTIONS.map((opt) => {
                            const active = quizSettings.engagementPreference === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => updateQuiz({ engagementPreference: opt.value })}
                                    className={`p-5 border-4 text-left transition-all ${
                                        active
                                            ? 'border-black bg-cyan-400 text-black shadow-[6px_6px_0_black] -translate-y-0.5'
                                            : 'border-[var(--color-border-color)] hover:border-black'
                                    }`}
                                >
                                    <p className="text-[13px] font-black uppercase tracking-tight mb-1">
                                        {opt.label}
                                    </p>
                                    <p className={`text-[11px] font-bold leading-snug ${active ? 'text-black/80' : 'text-[var(--color-secondary-text)]'}`}>
                                        {opt.desc}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="space-y-4">
                    <p className="text-[11px] font-black uppercase text-[var(--color-secondary-text)] tracking-widest">
                        Suggested Prompts Per Session
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        {QUESTION_COUNT_OPTIONS.map((opt) => {
                            const active = quizSettings.questionCount === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => updateQuiz({ questionCount: opt.value })}
                                    className={`p-5 border-4 text-left transition-all ${
                                        active
                                            ? 'border-black bg-[var(--color-surface)] shadow-[6px_6px_0_black] -translate-y-0.5'
                                            : 'border-[var(--color-border-color)] hover:border-black'
                                    }`}
                                >
                                    <p className="text-[14px] font-black uppercase tracking-tight mb-1">
                                        {opt.label}
                                    </p>
                                    <p className="text-[11px] font-bold text-[var(--color-secondary-text)] leading-snug">
                                        {opt.desc}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="space-y-4">
                    <p className="text-[11px] font-black uppercase text-[var(--color-secondary-text)] tracking-widest">
                        How Often It Appears
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        {FREQUENCY_OPTIONS.map((opt) => {
                            const active = quizSettings.frequency === opt.value;
                            return (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => updateQuiz({ frequency: opt.value })}
                                    className={`p-5 border-4 text-left transition-all ${
                                        active
                                            ? 'border-black bg-yellow-300 text-black shadow-[6px_6px_0_black] -translate-y-0.5'
                                            : 'border-[var(--color-border-color)] hover:border-black'
                                    }`}
                                >
                                    <p className="text-[13px] font-black uppercase tracking-tight mb-1">
                                        {opt.label}
                                    </p>
                                    <p className={`text-[11px] font-bold leading-snug ${active ? 'text-black/80' : 'text-[var(--color-secondary-text)]'}`}>
                                        {opt.desc}
                                    </p>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>

    </div>
  );
}
