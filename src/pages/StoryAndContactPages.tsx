import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { SoleraImage } from '../components/SoleraUI.tsx';
import { CountUp, ScrollReveal, SuccessTick } from '../components/Motion.tsx';
import { AmbientAura, BlurRevealText, MagneticLink } from '../components/CreativeUI.tsx';

export function AboutPage() {
  useEffect(() => {
    document.title = 'Our Story — SOLÉRA';
  }, []);

  return (
    <div className="bg-[#F4ECE4]">
      {/* Opening Full-Width Editorial Header */}
      <section className="relative overflow-hidden max-w-[1360px] mx-auto px-5 md:px-10 pt-14 md:pt-20 pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
          <div className="lg:col-span-8">
            <p className="font-serif italic text-2xl text-[#85701C] mb-2 animate-fade-up">
              The House of SOLÉRA
            </p>
            <h1 className="font-serif text-[clamp(3rem,6vw,5.4rem)] leading-[0.98] text-[#5C1D2E]">
              <BlurRevealText text="The art of" immediate wordDelay={70} />{' '}
              <span className="italic text-[#7B2D41]">
                <BlurRevealText text="slowing down." immediate wordDelay={110} />
              </span>
            </h1>
          </div>
          <div className="lg:col-span-4 animate-fade-up delay-200">
            <p className="text-sm md:text-base text-[#7F6759] leading-relaxed">
              SOLÉRA began with an evening pause: vintage burgundy glass catching the last warm light, soft musk linen, and a ribbon of lemon peel opening the room after dusk.
            </p>
          </div>
        </div>

        <ScrollReveal className="mt-12 relative">
          <div className="rounded-3xl overflow-hidden border border-[#DFCFC1] shadow-[0_18px_46px_rgba(92,29,46,0.1)]">
            <SoleraImage
              src="/src/assets/images/solera_arch_hero_1797890811033.jpg"
              alt="SOLÉRA burgundy fluted candle and musk ceramic vessel inside a sunlit plaster arch with heirloom lemons"
              aspect="aspect-[16/9]"
            />
          </div>
          <div
            aria-hidden="true"
            className="hidden sm:flex wax-seal-disk absolute -bottom-6 right-10 h-20 w-20 rounded-full bg-[#5C1D2E] text-[#FBF5DA] border border-[#E8D47C]/55 flex-col items-center justify-center font-serif italic text-xs leading-tight -rotate-6"
          >
            <span>Small</span>
            <span>Batch</span>
          </div>
        </ScrollReveal>
      </section>

      {/* Editorial Stat Strip */}
      <section className="bg-[#E8D47C] text-[#3E121F] border-y border-[#85701C]/20 py-12 px-5 md:px-10">
        <div className="max-w-[1160px] mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          <div>
            <p className="font-serif text-4xl md:text-5xl">
              <CountUp end={24} />
            </p>
            <p className="text-xs uppercase tracking-[0.12em] mt-1">Signature Formulas</p>
          </div>
          <div>
            <p className="font-serif text-4xl md:text-5xl">
              <CountUp end={55} suffix=" hrs" />
            </p>
            <p className="text-xs uppercase tracking-[0.12em] mt-1">Slow Even Burn</p>
          </div>
          <div>
            <p className="font-serif text-4xl md:text-5xl">
              <CountUp end={100} suffix="%" />
            </p>
            <p className="text-xs uppercase tracking-[0.12em] mt-1">Plant Wax Blend</p>
          </div>
          <div>
            <p className="font-serif text-4xl md:text-5xl">
              <CountUp end={48} suffix=" hrs" />
            </p>
            <p className="text-xs uppercase tracking-[0.12em] mt-1">Studio Curing Cycle</p>
          </div>
        </div>
      </section>

      {/* Chapter 01 — The Art of Slowing Down */}
      <section className="max-w-[1260px] mx-auto px-5 md:px-10 py-20 md:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <ScrollReveal className="lg:col-span-6 relative">
            <span
              aria-hidden="true"
              className="mood-tape absolute -top-3 left-10 w-20 h-5 z-20 -rotate-3 rounded-[2px]"
            />
            <div className="bg-[#FFFDF9] p-3 pb-7 rounded-lg border border-[#DFCFC1] shadow-[0_16px_38px_rgba(92,29,46,0.1)] -rotate-1 hover:rotate-0 transition-transform duration-500">
              <SoleraImage
                src="/src/assets/images/solera_citrus_linen_table_1797890811290.jpg"
                alt="Sun-drenched morning table with amber candle, whole lemons, and open linen sketchbook"
                aspect="aspect-[4/3]"
                className="rounded-xs"
              />
              <p className="mt-2 font-serif italic text-sm text-[#7F6759]">
                Morning light, open windows &amp; unhurried quiet
              </p>
            </div>
          </ScrollReveal>
          <ScrollReveal delay={100} className="lg:col-span-6 space-y-5">
            <p className="font-serif italic text-xl text-[#85701C]">
              Chapter 01
            </p>
            <h2 className="font-serif text-4xl md:text-5xl leading-[1.06] text-[#5C1D2E]">
              The Art of Slowing Down
            </h2>
            <p className="text-base text-[#7F6759] leading-relaxed">
              We believe scent shapes how time feels inside a room. Lighting a wick before reading, brewing morning coffee beside heirloom citrus, or gathering around a table draped in soft linen transforms ordinary minutes into rituals worth remembering.
            </p>
            <p className="text-sm text-[#7F6759] leading-relaxed">
              Our compositions are balanced for intimate stillness—present enough to shift the mood, delicate enough to linger effortlessly alongside conversation.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Chapter 02 — Made With Intention */}
      <section className="bg-[#FAF5F0] border-y border-[#DFCFC1] py-20 md:py-28">
        <div className="max-w-[1260px] mx-auto px-5 md:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <ScrollReveal delay={60} className="lg:col-span-6 order-2 lg:order-1 space-y-5">
            <p className="font-serif italic text-xl text-[#85701C]">
              Chapter 02
            </p>
            <h2 className="font-serif text-4xl md:text-5xl leading-[1.06] text-[#5C1D2E]">
              Made With Intention
            </h2>
            <p className="text-base text-[#7F6759] leading-relaxed">
              Every jar is poured in small studio batches using creamy soy and coconut wax at controlled low temperatures, paired with unbleached braided cotton wicks and phthalate-free botanical accords.
            </p>
            <p className="text-sm text-[#7F6759] leading-relaxed">
              Rather than rushing production, each batch rests quietly before packing so the fragrance binds seamlessly to the wax—delivering a rich cold throw unlit and a clean, soot-free glow from first spark to final hour.
            </p>
          </ScrollReveal>
          <ScrollReveal className="lg:col-span-6 order-1 lg:order-2">
            <div className="grid grid-cols-2 gap-4 items-center">
              <div className="rounded-2xl overflow-hidden border border-[#DFCFC1] shadow-[0_12px_28px_rgba(92,29,46,0.08)]">
                <SoleraImage
                  src="/src/assets/images/solera_wax_texture_macro_1797890412938.jpg"
                  alt="Macro study of swirled natural soy wax, antique brass pouring pitcher, chamomile buds, and lemon zest"
                  aspect="aspect-[4/3]"
                />
              </div>
              <div className="rounded-2xl overflow-hidden border border-[#DFCFC1] shadow-[0_12px_28px_rgba(92,29,46,0.08)] mt-8">
                <SoleraImage
                  src="/src/assets/images/solera_flatlay_ingredients_1797890412971.jpg"
                  alt="Overhead flat-lay of burgundy roses, dried lemon slices, vanilla pods, soy wax flakes, and brass wick trimmer"
                  aspect="aspect-square"
                />
              </div>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* Chapter 03 — Little Rituals, Lasting Memories */}
      <section className="max-w-[1260px] mx-auto px-5 md:px-10 py-20 md:py-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          <ScrollReveal className="lg:col-span-6 relative">
            <div className="grid grid-cols-12 gap-4 items-end">
              <div className="col-span-7 bg-[#FFFDF9] p-2.5 pb-5 rounded-md border border-[#DFCFC1] shadow-[0_14px_34px_rgba(92,29,46,0.1)] -rotate-2 hover:rotate-0 transition-transform duration-500">
                <SoleraImage
                  src="/src/assets/images/solera_matchsticks_ritual_1797890812754.jpg"
                  alt="Wooden matchsticks apothecary jar and antique brass snuffer beside burgundy candle"
                  aspect="aspect-[4/3]"
                  className="rounded-xs"
                />
                <p className="mt-1.5 font-serif italic text-xs text-[#7F6759]">Strike, pause &amp; breathe</p>
              </div>
              <div className="col-span-5 postage-frame rounded-[4px] rotate-3 hover:rotate-0 transition-transform duration-500 mb-4">
                <SoleraImage
                  src="/src/assets/images/solera_ribbon_gift_flatlay_1797890812144.jpg"
                  alt="Linen gift box wrapped in burgundy silk ribbon with wax seal"
                  aspect="aspect-square"
                  className="rounded-xs"
                />
              </div>
            </div>
          </ScrollReveal>
          <ScrollReveal delay={100} className="lg:col-span-6 space-y-5">
            <p className="font-serif italic text-xl text-[#85701C]">
              Chapter 03
            </p>
            <h2 className="font-serif text-4xl md:text-5xl leading-[1.06] text-[#5C1D2E]">
              Little Rituals, Lasting Memories
            </h2>
            <p className="text-base text-[#7F6759] leading-relaxed">
              Our palette draws from old wine cellars, unbleached linen, and morning citrus groves—uniting deep burgundy glass, warm musk stoneware, and buttery lemon accents meant to live gracefully on your bedside or dining table.
            </p>
            <p className="text-sm text-[#7F6759] leading-relaxed">
              When the final pool of wax cools, rinse your vessel with warm water to hold single garden stems, studio brushes, or wooden matches for years to come.
            </p>
          </ScrollReveal>
        </div>
      </section>

      {/* Chapter 04 — The SOLÉRA Philosophy (Dark Burgundy Band) */}
      <section className="relative overflow-hidden bg-[#3E121F] text-[#FBF5DA] py-24 px-5 md:px-10 paper-grain-dark">
        <AmbientAura tone="dark" />
        <ScrollReveal className="relative z-10 max-w-4xl mx-auto text-center">
          <p className="font-serif italic text-xl text-[#E8D47C] mb-4">
            Chapter 04 · The SOLÉRA Philosophy
          </p>
          <blockquote className="font-serif text-3xl md:text-5xl lg:text-[3.4rem] italic leading-[1.16]">
            “A well-chosen fragrance does not overpower a room—it remembers the people who gather in it.”
          </blockquote>
        </ScrollReveal>

        <div className="relative z-10 max-w-[1220px] mx-auto mt-16 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              num: '01',
              title: 'Pure Plant Wax',
              body: '100% natural soy and coconut wax without paraffin, parabens, or harsh dyes—clean-burning and gentle indoors.',
            },
            {
              num: '02',
              title: 'Layered Accords',
              body: 'Balanced top, heart, and base notes pairing Damask rose, Atlas cedar, roasted vanilla, and bright lemon zest.',
            },
            {
              num: '03',
              title: 'Keepsake Gifting',
              body: 'Textured linen boxes, silk ribbons, wax seals, and braided cotton wicks crafted for unhurried everyday gifting.',
            },
          ].map((pillar) => (
            <ScrollReveal key={pillar.title}>
              <div className="h-full p-7 rounded-2xl bg-[#5C1D2E]/65 border border-[#E8D47C]/25 backdrop-blur-xs">
                <span className="font-serif italic text-2xl text-[#E8D47C]">{pillar.num}</span>
                <h3 className="font-serif text-2xl text-[#FBF5DA] mt-2 mb-2.5">{pillar.title}</h3>
                <p className="text-sm text-[#F4ECE4]/82 leading-relaxed">{pillar.body}</p>
              </div>
            </ScrollReveal>
          ))}
        </div>

        <div className="relative z-10 mt-14 text-center flex flex-wrap justify-center gap-4">
          <MagneticLink
            to="/shop"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full bg-[#E8D47C] text-[#3E121F] text-xs font-semibold tracking-[0.12em] uppercase hover:bg-[#FBF5DA] btn-squeeze"
          >
            <span>Explore Candles</span>
            <ArrowRight size={14} />
          </MagneticLink>
          <MagneticLink
            to="/#mood-board"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-full border border-[#FBF5DA]/55 text-[#FBF5DA] text-xs font-medium tracking-[0.12em] uppercase hover:bg-[#FBF5DA]/12 btn-squeeze"
          >
            <span>A Mood You Can Feel</span>
          </MagneticLink>
        </div>
      </section>
    </div>
  );
}

export function ContactPage() {
  const { notify } = useStore();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    document.title = 'Contact Studio — SOLÉRA';
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/contact', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      notify(res.message, 'success');
      setSent(true);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err: any) {
      notify(err?.message || 'Unable to send message.', 'error');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="max-w-[1100px] mx-auto px-5 md:px-8 py-14 md:py-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        <div className="lg:col-span-5">
          <p className="font-serif italic text-xl text-[#85701C] mb-1">
            Studio Concierge
          </p>
          <h1 className="font-serif text-4xl md:text-5xl text-[#5C1D2E]">
            Get in Touch
          </h1>
          <p className="mt-4 text-sm text-[#7F6759] leading-relaxed">
            Whether you are selecting a wedding gift set, inquiring about wholesale collaborations, or seeking scent advice, our concierge team is here to assist.
          </p>
          <div className="mt-8 space-y-4 text-sm text-[#5C1D2E] border-t border-[#DFCFC1] pt-6">
            <div>
              <p className="text-xs text-[#8B7263] uppercase tracking-wider">Concierge Email</p>
              <p>studio@solerafragrance.example</p>
            </div>
            <div>
              <p className="text-xs text-[#8B7263] uppercase tracking-wider">Studio Hours</p>
              <p>Monday – Saturday, 10:00 AM – 6:30 PM IST</p>
            </div>
            <div>
              <p className="text-xs text-[#8B7263] uppercase tracking-wider">Corporate &amp; Bespoke Gifting</p>
              <p>Custom linen monograms available on orders of 25+ vessels.</p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-3xl bg-[#FAF5F0] border border-[#DFCFC1] p-6 md:p-9 shadow-[0_12px_34px_rgba(92,29,46,0.06)]">
          {sent ? (
            <div className="py-10 text-center flex flex-col items-center">
              <SuccessTick size={52} className="mb-4" />
              <h2 className="font-serif text-3xl text-[#5C1D2E]">Thank you for reaching out</h2>
              <p className="mt-2 text-sm text-[#7F6759] max-w-sm">
                Our concierge team has received your note and will respond shortly.
              </p>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="mt-6 px-6 py-2.5 rounded-full border border-[#DFCFC1] text-xs uppercase tracking-wider text-[#5C1D2E] hover:bg-[#EDE0E1] btn-squeeze cursor-pointer"
              >
                Send Another Note
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#7F6759] mb-1">Full Name</label>
                  <input
                    required
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DFCFC1] px-4 py-2.5 text-sm text-[#5C1D2E] focus:border-[#5C1D2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#7F6759] mb-1">Email Address</label>
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full rounded-xl bg-[#FFFFFF] border border-[#DFCFC1] px-4 py-2.5 text-sm text-[#5C1D2E] focus:border-[#5C1D2E] focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Subject</label>
                <input
                  required
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  className="w-full rounded-xl bg-[#FFFFFF] border border-[#DFCFC1] px-4 py-2.5 text-sm text-[#5C1D2E] focus:border-[#5C1D2E] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs text-[#7F6759] mb-1">Message</label>
                <textarea
                  required
                  minLength={10}
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  className="w-full rounded-xl bg-[#FFFFFF] border border-[#DFCFC1] px-4 py-2.5 text-sm text-[#5C1D2E] focus:border-[#5C1D2E] focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={sending}
                className="px-8 py-3.5 rounded-full bg-[#5C1D2E] text-[#FBF5DA] text-xs font-semibold uppercase tracking-[0.12em] hover:bg-[#3E121F] btn-squeeze cursor-pointer"
              >
                {sending ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
