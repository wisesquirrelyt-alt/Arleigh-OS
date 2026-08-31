import React, { useState } from 'react';
import { Sparkles, User, GraduationCap, DollarSign, Bot, ArrowRight, Check } from 'lucide-react';
import type { UserProfile, SquirrelPersonality, SquirrelSlangLevel } from '../types';

interface FirstRunSetupModalProps {
  initialProfile?: UserProfile | null;
  isOpen?: boolean;
  onSave?: (updatedProfile: Partial<UserProfile>) => Promise<void>;
  onClose: () => void;
  onComplete?: () => void;
}

export const FirstRunSetupModal: React.FC<FirstRunSetupModalProps> = ({
  initialProfile,
  isOpen = true,
  onSave,
  onClose,
  onComplete,
}) => {
  if (!isOpen) return null;

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [studentName, setStudentName] = useState(initialProfile?.studentName || 'Arleigh');
  const [gradeLevel, setGradeLevel] = useState(initialProfile?.gradeLevel || 'High School');
  const [school, setSchool] = useState(initialProfile?.school || 'Academic Institute');
  const [preferredCurrency, setPreferredCurrency] = useState(initialProfile?.preferredCurrency || '₱');
  const [monthlyAllowance, setMonthlyAllowance] = useState(initialProfile?.monthlyAllowance || 2000);
  const [dailyBudget, setDailyBudget] = useState(initialProfile?.dailyBudget || 250);
  const [squirrelPersonality, setSquirrelPersonality] = useState<SquirrelPersonality>(
    initialProfile?.squirrelPersonality || 'casual'
  );
  const [squirrelSlangLevel, setSquirrelSlangLevel] = useState<SquirrelSlangLevel>(
    initialProfile?.squirrelSlangLevel || 'normal'
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleFinish = async () => {
    setIsSubmitting(true);
    try {
      const payload: Partial<UserProfile> = {
        studentName: studentName.trim() || 'Arleigh',
        gradeLevel: gradeLevel.trim(),
        school: school.trim(),
        preferredCurrency,
        monthlyAllowance: Number(monthlyAllowance) || 0,
        dailyBudget: Number(dailyBudget) || 0,
        squirrelPersonality,
        squirrelSlangLevel,
        hasCompletedOnboarding: true,
      };
      if (onSave) {
        await onSave(payload);
      }
      onComplete?.();
      onClose();
    } catch (e) {
      console.error('Failed to complete onboarding:', e);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-[#FAF9F6] rounded-3xl border border-[#E5E1DA] shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-[#E5E1DA] bg-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-2xl bg-[#630D16] text-[#FAF9F6] flex items-center justify-center shadow-xs">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-[#2D2424]">Welcome to Arleigh OS</h3>
              <p className="text-xs text-[#8C8279]">Personal student workspace & companion setup</p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`w-2 h-2 rounded-full transition-all ${
                  step === s ? 'w-5 bg-[#630D16]' : step > s ? 'bg-[#630D16]/40' : 'bg-[#E5E1DA]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Wizard Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {step === 1 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="bg-white p-4 rounded-2xl border border-[#E5E1DA] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#630D16]">
                  <User className="w-4 h-4" />
                  <span>Student Identity</span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2D2424] mb-1">What should Squirrel & Arleigh OS call you?</label>
                  <input
                    type="text"
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="e.g. Arleigh, Alex, Sam..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-sm text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/30"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2D2424] mb-1">Grade / Academic Level</label>
                  <input
                    type="text"
                    value={gradeLevel}
                    onChange={(e) => setGradeLevel(e.target.value)}
                    placeholder="e.g. Grade 11 STEM, College Freshman, Sophomore..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-sm text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2D2424] mb-1">School / Institute (Optional)</label>
                  <input
                    type="text"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="e.g. Science High School, University..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-sm text-[#2D2424] focus:outline-none focus:ring-2 focus:ring-[#630D16]/30"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="bg-white p-4 rounded-2xl border border-[#E5E1DA] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#630D16]">
                  <DollarSign className="w-4 h-4" />
                  <span>Student Finances (Save Arleigh)</span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2D2424] mb-1">Preferred Currency Symbol</label>
                  <div className="grid grid-cols-5 gap-2">
                    {['₱', '$', '€', '£', '¥'].map((curr) => (
                      <button
                        key={curr}
                        type="button"
                        onClick={() => setPreferredCurrency(curr)}
                        className={`py-2 rounded-xl text-sm font-bold border transition-all cursor-pointer ${
                          preferredCurrency === curr
                            ? 'bg-[#630D16] text-white border-[#630D16]'
                            : 'bg-[#FAF9F6] text-[#2D2424] border-[#E5E1DA] hover:border-[#630D16]/40'
                        }`}
                      >
                        {curr}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="block text-xs font-semibold text-[#2D2424] mb-1">Monthly Allowance</label>
                    <input
                      type="number"
                      value={monthlyAllowance}
                      onChange={(e) => setMonthlyAllowance(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-sm text-[#2D2424]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2D2424] mb-1">Daily Target Budget</label>
                    <input
                      type="number"
                      value={dailyBudget}
                      onChange={(e) => setDailyBudget(Number(e.target.value))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E1DA] bg-[#FAF9F6] text-sm text-[#2D2424]"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 animate-in fade-in">
              <div className="bg-white p-4 rounded-2xl border border-[#E5E1DA] space-y-3">
                <div className="flex items-center gap-2 text-xs font-bold text-[#630D16]">
                  <Bot className="w-4 h-4" />
                  <span>Squirrel Companion Personality</span>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#2D2424] mb-1.5">Voice & Persona</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'casual', label: 'Casual Buddy', desc: 'Warm, fun peer' },
                      { id: 'balanced', label: 'Balanced', desc: 'Direct & sharp' },
                      { id: 'calm', label: 'Calm', desc: 'Serene & concise' },
                    ].map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSquirrelPersonality(p.id as any)}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          squirrelPersonality === p.id
                            ? 'bg-[#630D16]/10 border-[#630D16] text-[#630D16]'
                            : 'bg-[#FAF9F6] border-[#E5E1DA] text-[#2D2424] hover:border-[#630D16]/30'
                        }`}
                      >
                        <div className="text-xs font-bold">{p.label}</div>
                        <div className="text-[10px] text-[#8C8279] mt-0.5">{p.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <label className="block text-xs font-semibold text-[#2D2424] mb-1.5">Slang & Casualness</label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'low', label: 'Low', desc: 'Polite & clean' },
                      { id: 'normal', label: 'Normal', desc: 'Natural "bro/man"' },
                      { id: 'high', label: 'High', desc: 'Full student slang' },
                    ].map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSquirrelSlangLevel(s.id as any)}
                        className={`p-2.5 rounded-xl text-left border transition-all cursor-pointer ${
                          squirrelSlangLevel === s.id
                            ? 'bg-[#630D16]/10 border-[#630D16] text-[#630D16]'
                            : 'bg-[#FAF9F6] border-[#E5E1DA] text-[#2D2424] hover:border-[#630D16]/30'
                        }`}
                      >
                        <div className="text-xs font-bold">{s.label}</div>
                        <div className="text-[10px] text-[#8C8279] mt-0.5">{s.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-[#E5E1DA] bg-white flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-semibold text-[#8C8279] hover:text-[#2D2424] px-3 py-2 rounded-xl transition-colors cursor-pointer"
          >
            Skip for now
          </button>
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep((s) => (s - 1) as any)}
                className="px-4 py-2 text-xs font-semibold rounded-xl text-[#8C8279] hover:bg-[#FAF9F6] border border-[#E5E1DA] transition-colors cursor-pointer"
              >
                Back
              </button>
            )}
            {step < 3 ? (
              <button
                type="button"
                onClick={() => setStep((s) => (s + 1) as any)}
                className="flex items-center gap-1.5 px-5 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer"
              >
                <span>Continue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                disabled={isSubmitting}
                className="flex items-center gap-1.5 px-6 py-2 text-xs font-semibold rounded-xl bg-[#630D16] text-white hover:bg-[#4D0A11] active:scale-95 transition-all shadow-xs cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSubmitting ? 'Saving...' : 'Enter Arleigh OS'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
