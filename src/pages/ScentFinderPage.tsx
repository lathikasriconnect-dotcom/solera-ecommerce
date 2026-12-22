import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import type { Product } from '../types.ts';
import { ProductCard, SoleraImage } from '../components/SoleraUI.tsx';
import { SuccessTick } from '../components/Motion.tsx';
import { AmbientAura, BlurRevealText, MagneticLink } from '../components/CreativeUI.tsx';
import { cn } from '../lib/format.ts';

interface StepOption {
  value: string;
  label: string;
  note: string;
  swatch?: string;
  image?: string;
}

interface QuizAnswers {
  atmosphere: string;
  family: string;
  time: string;
  room: string;
  intensity: string;
  vessel: string;
  budget: string;
}

const STEPS: { key: keyof QuizAnswers; question: string; subtitle: string; options: StepOption[] }[] = [
  {
    key: 'atmosphere',
    question: 'Which atmosphere do you wish to create?',
    subtitle: 'Set the emotional tone for your space.',
    options: [
      { value: 'calm', label: 'Calm', note: 'Soft, restorative stillness', swatch: '#EDE0E1', image: '/src/assets/images/solera_cozy_corner_1797890413244.jpg' },
      { value: 'energetic', label: 'Energetic', note: 'Bright daylight clarity', swatch: '#E8D47C', image: '/src/assets/images/solera_citrus_linen_table_1797890811290.jpg' },
      { value: 'romantic', label: 'Romantic', note: 'Warm velvet evening glow', swatch: '#5C1D2E', image: '/src/assets/images/solera_matchsticks_ritual_1797890812754.jpg' },
      { value: 'refreshing', label: 'Refreshing', note: 'Crisp, airy botanicals', swatch: '#A5A88F', image: '/src/assets/images/solera_fresh_botanical_1797888537589.jpg' },
    ],
  },
  {
    key: 'family',
    question: 'Which fragrance family draws you in most?',
    subtitle: 'Choose the accords you return to again and again.',
    options: [
      { value: 'Floral', label: 'Floral', note: 'Damask rose & jasmine', swatch: '#EDE0E1', image: '/src/assets/images/solera_floral_candle_1797888536832.jpg' },
      { value: 'Woody', label: 'Woody', note: 'Atlas cedar & sandalwood', swatch: '#4B2E26', image: '/src/assets/images/solera_woody_candle_1797888535756.jpg' },
      { value: 'Fresh', label: 'Fresh', note: 'Eucalyptus & white tea', swatch: '#9A9F88', image: '/src/assets/images/solera_fresh_botanical_1797888537589.jpg' },
      { value: 'Citrus', label: 'Citrus', note: 'Heirloom lemon & orange', swatch: '#E8D47C', image: '/src/assets/images/solera_gourmand_citrus_1797888537401.jpg' },
      { value: 'Gourmand', label: 'Gourmand', note: 'Vanilla bean & roasted fig', swatch: '#CBB5A4', image: '/src/assets/images/solera_flatlay_ingredients_1797890412971.jpg' },
    ],
  },
  {
    key: 'time',
    question: 'When will you light your candle most often?',
    subtitle: 'Fragrance notes bloom differently across the day.',
    options: [
      { value: 'Morning', label: 'Morning', note: 'Beside coffee & open window light', swatch: '#FBF5DA' },
      { value: 'Afternoon', label: 'Afternoon', note: 'Quiet study, reading, or work', swatch: '#F4ECE4' },
      { value: 'Evening', label: 'Evening', note: 'Dinners, hosting & unwinding at dusk', swatch: '#7B2D41' },
      { value: 'Bedtime', label: 'Bedtime', note: 'Part of a gentle wind-down ritual', swatch: '#3E121F' },
    ],
  },
  {
    key: 'room',
    question: 'Where will this candle live?',
    subtitle: 'Helps match scent projection to your room scale.',
    options: [
      { value: 'Reading Nook', label: 'Reading Nook', note: 'Intimate corner or desk sanctuary', swatch: '#DFCFC1' },
      { value: 'Bedroom', label: 'Bedroom', note: 'Soft calm beside warm linen', swatch: '#EDE0E1' },
      { value: 'Living Room', label: 'Living Room', note: 'Open space with natural light', swatch: '#FBF5DA' },
      { value: 'Dining & Hosting', label: 'Dining & Hosting', note: 'Memorable warmth for evening tables', swatch: '#5C1D2E' },
    ],
  },
  {
    key: 'intensity',
    question: 'Which scent intensity do you prefer?',
    subtitle: 'Balance delicacy and room-filling presence.',
    options: [
      { value: 'Subtle', label: 'Subtle', note: 'Delicate aura close to the vessel', swatch: '#F4ECE4' },
      { value: 'Balanced', label: 'Balanced', note: 'Present throughout without overwhelming', swatch: '#E8D47C' },
      { value: 'Strong', label: 'Strong', note: 'Rich throw suited to open spaces', swatch: '#5C1D2E' },
    ],
  },
  {
    key: 'vessel',
    question: 'Which vessel aesthetic speaks to your home?',
    subtitle: 'Our jars are designed to stay long after the last burn.',
    options: [
      { value: 'Burgundy Smoked Glass', label: 'Burgundy Glass', note: 'Moody wine-tinted glow', swatch: '#5C1D2E', image: '/src/assets/images/solera_floating_flame_1797889396073.jpg' },
      { value: 'Warm Musk Ceramic', label: 'Musk Ceramic', note: 'Matte neutral stoneware', swatch: '#E8DDD2', image: '/src/assets/images/solera_hero_editorial_1797888536382.jpg' },
      { value: 'Frosted Botanical', label: 'Frosted Glass', note: 'Soft diffused daylight silhouette', swatch: '#A5A88F', image: '/src/assets/images/solera_fresh_botanical_1797888537589.jpg' },
      { value: 'Keepsake Gift Trio', label: 'Linen Gift Trio', note: 'Miniature vessels tied in ribbon', swatch: '#EDE0E1', image: '/src/assets/images/solera_ribbon_gift_flatlay_1797890812144.jpg' },
    ],
  },
  {
    key: 'budget',
    question: 'What is your preferred candle budget?',
    subtitle: 'Final step—let us compose your tailored scent identity.',
    options: [
      { value: 'under-1600', label: 'Under ₹1,600', note: 'Everyday botanical essentials', swatch: '#FBF5DA' },
      { value: '1600-2200', label: '₹1,600 – ₹2,200', note: 'Signature 200 g studio compositions', swatch: '#E8D47C' },
      { value: 'any', label: 'No preference', note: 'Show my strongest fragrance matches', swatch: '#5C1D2E' },
    ],
  },
];

interface Recommendation {
  product: Product;
  score: number;
  explanation: string;
}

export function ScentFinderPage() {
  const { notify } = useStore();
  const [stepIdx, setStepIdx] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({
    atmosphere: '',
    family: '',
    time: '',
    room: '',
    intensity: '',
    vessel: '',
    budget: '',
  });
  const [recommendations, setRecommendations] = useState<Recommendation[] | null>(null);
  const [savedToAccount, setSavedToAccount] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    document.title = 'Scent Finder (7 Steps) — SOLÉRA';
  }, []);

  const currentStep = STEPS[stepIdx];

  async function submitQuiz(finalAnswers: QuizAnswers) {
    setSubmitting(true);
    try {
      // Preserve exact backend API payload contract
      const [res] = await Promise.all([
        apiRequest<{ recommendations: Recommendation[]; saved: boolean }>('/api/scent-finder', {
          method: 'POST',
          body: JSON.stringify({
            atmosphere: finalAnswers.atmosphere,
            family: finalAnswers.family,
            time: finalAnswers.time,
            intensity: finalAnswers.intensity,
            budget: finalAnswers.budget,
          }),
        }),
        new Promise((resolve) => window.setTimeout(resolve, 680)),
      ]);
      const enriched = res.recommendations.map((rec) => ({
        ...rec,
        explanation: `${rec.explanation} Ideal for your ${finalAnswers.room.toLowerCase()} in ${finalAnswers.vessel.toLowerCase()}.`,
      }));
      setRecommendations(enriched);
      setSavedToAccount(res.saved);
    } catch (err: any) {
      notify(err?.message || 'Unable to generate recommendations.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  function handleSelect(val: string) {
    const next = { ...answers, [currentStep.key]: val };
    setAnswers(next);
    if (stepIdx < STEPS.length - 1) {
      window.setTimeout(() => setStepIdx((i) => i + 1), 190);
    } else {
      void submitQuiz(next);
    }
  }

  function resetQuiz() {
    setStepIdx(0);
    setAnswers({
      atmosphere: '',
      family: '',
      time: '',
      room: '',
      intensity: '',
      vessel: '',
      budget: '',
    });
    setRecommendations(null);
  }

  return (
    <div className="relative overflow-hidden min-h-[82vh] paper-grain">
      <AmbientAura tone="light" />
      <div className="relative z-10 max-w-[1160px] mx-auto px-5 md:px-8 py-14 md:py-20">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="font-serif italic text-2xl text-[#85701C] mb-1">
            A 7-Step Fragrance Consultation
          </p>
          <h1 className="font-serif text-4xl md:text-6xl leading-[1.03] text-[#5C1D2E]">
            <BlurRevealText text="Find Your Signature Scent" immediate wordDelay={70} />
          </h1>
        </div>

        {submitting ? (
          <div className="max-w-lg mx-auto rounded-3xl bg-[#FAF5F0] border border-[#DFCFC1] p-14 text-center shadow-[0_18px_46px_rgba(92,29,46,0.09)] animate-fade-in">
            <svg
              width="52"
              height="68"
              viewBox="0 0 36 48"
              fill="none"
              aria-hidden="true"
              className="mx-auto mb-5"
            >
              <path
                d="M18 3C18 3 27 12.5 27 19.8C27 25 23 29 18 29C13 29 9 25 9 19.8C9 12.5 18 3 18 3Z"
                fill="#E8D47C"
                stroke="#85701C"
                strokeWidth="1.5"
                className="flame-sway"
              />
              <rect x="9" y="31" width="18" height="14" rx="2" fill="#5C1D2E" />
            </svg>
            <h2 className="font-serif text-3xl text-[#5C1D2E]">Composing your scent edit…</h2>
            <p className="mt-2 font-serif italic text-lg text-[#7F6759]">
              Blending {answers.family || 'botanical'} notes for {answers.room.toLowerCase() || 'your space'}
            </p>
          </div>
        ) : recommendations ? (
          <div className="animate-fade-up">
            <div className="p-7 md:p-9 rounded-3xl bg-[#3E121F] text-[#FBF5DA] mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5 shadow-[0_18px_42px_rgba(62,18,31,0.22)]">
              <div className="flex items-start gap-4">
                <SuccessTick size={46} className="mt-0.5" />
                <div>
                  <p className="font-serif italic text-lg text-[#E8D47C]">Your Fragrance Identity</p>
                  <h2 className="font-serif text-3xl md:text-4xl">Your Personalised Edit</h2>
                  <p className="text-xs text-[#F4ECE4]/82 mt-1.5 leading-relaxed">
                    {answers.atmosphere} mood · {answers.family} notes · {answers.room} · {answers.vessel} · {answers.intensity} throw
                    {savedToAccount ? ' · Saved to your account' : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetQuiz}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-[#E8D47C]/55 text-xs font-medium text-[#FBF5DA] hover:bg-[#FBF5DA]/12 btn-squeeze cursor-pointer self-start shrink-0"
              >
                <RotateCcw size={13} />
                <span>Retake Quiz</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {recommendations.map((rec) => (
                <div key={rec.product.id} className="flex flex-col">
                  <ProductCard product={rec.product} />
                  <p className="mt-3 text-xs text-[#7F6759] leading-relaxed">
                    {rec.explanation}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-14 text-center">
              <MagneticLink
                to="/shop"
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#5C1D2E] text-[#FBF5DA] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#3E121F] btn-squeeze"
              >
                <span>Browse Full Collection</span>
                <ArrowRight size={13} />
              </MagneticLink>
            </div>
          </div>
        ) : (
          <div className="max-w-3xl mx-auto rounded-3xl bg-[#FFFDF9] border border-[#DFCFC1] p-6 sm:p-10 md:p-12 shadow-[0_18px_46px_rgba(92,29,46,0.08)] relative">
            <span
              aria-hidden="true"
              className="mood-tape absolute -top-2.5 left-12 w-20 h-4 -rotate-2 rounded-[2px]"
            />

            {/* Progress header */}
            <div className="flex items-center justify-between text-xs text-[#7F6759] mb-3 tabular-nums">
              <span className="font-serif italic text-base text-[#85701C]">
                Step {stepIdx + 1} of {STEPS.length}
              </span>
              <span className="font-semibold text-[#5C1D2E]">
                {Math.round(((stepIdx + 1) / STEPS.length) * 100)}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-[#EDE0E1] overflow-hidden mb-8">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#5C1D2E] via-[#7B2D41] to-[#E8D47C] transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{ width: `${((stepIdx + 1) / STEPS.length) * 100}%` }}
              />
            </div>

            <div key={currentStep.key} className="step-slide-in">
              <h2 className="font-serif text-3xl md:text-4xl text-[#5C1D2E] mb-2">
                {currentStep.question}
              </h2>
              <p className="text-sm text-[#7F6759] mb-8">{currentStep.subtitle}</p>

              <div
                className={cn(
                  'grid grid-cols-1 gap-4',
                  currentStep.options.length === 5
                    ? 'sm:grid-cols-2 lg:grid-cols-3'
                    : 'sm:grid-cols-2'
                )}
              >
                {currentStep.options.map((opt) => {
                  const selected = answers[currentStep.key] === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      disabled={submitting}
                      onClick={() => handleSelect(opt.value)}
                      className={cn(
                        'group rounded-2xl border overflow-hidden text-left transition-all duration-250 btn-squeeze cursor-pointer flex flex-col',
                        selected
                          ? 'bg-[#5C1D2E] border-[#5C1D2E] text-[#FBF5DA] shadow-[0_12px_28px_rgba(92,29,46,0.22)] scale-[0.99]'
                          : 'bg-[#FAF5F0] border-[#DFCFC1] text-[#5C1D2E] hover:border-[#5C1D2E] hover:-translate-y-0.5 hover:shadow-[0_10px_24px_rgba(92,29,46,0.08)]'
                      )}
                    >
                      {opt.image && (
                        <div className="w-full overflow-hidden">
                          <SoleraImage
                            src={opt.image}
                            alt={opt.label}
                            aspect="aspect-[16/10]"
                            className="group-hover:scale-105"
                          />
                        </div>
                      )}
                      <div className="p-5 flex items-start justify-between gap-3 w-full">
                        <div>
                          <p className="font-serif text-2xl leading-tight">{opt.label}</p>
                          <p
                            className={cn(
                              'mt-1 text-xs leading-snug',
                              selected ? 'text-[#E8D47C]' : 'text-[#7F6759]'
                            )}
                          >
                            {opt.note}
                          </p>
                        </div>
                        {opt.swatch && !opt.image && (
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: opt.swatch }}
                            className="h-7 w-7 rounded-full border border-[#5C1D2E]/20 shrink-0 mt-0.5"
                          />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-9 pt-5 border-t border-[#EAE0D6] flex items-center justify-between">
              {stepIdx > 0 ? (
                <button
                  type="button"
                  onClick={() => setStepIdx(stepIdx - 1)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#7F6759] hover:text-[#5C1D2E] cursor-pointer"
                >
                  <ArrowLeft size={13} />
                  <span>Previous question</span>
                </button>
              ) : (
                <Link to="/shop" className="text-xs text-[#7F6759] hover:text-[#5C1D2E]">
                  Skip to all candles
                </Link>
              )}
              <span className="font-serif italic text-sm text-[#85701C]">
                {STEPS.length - stepIdx - 1 === 0
                  ? 'Final question'
                  : `${STEPS.length - stepIdx - 1} left`}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
