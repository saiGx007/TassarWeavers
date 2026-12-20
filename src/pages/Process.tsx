import { useState } from 'react';
import { FiArrowRight } from 'react-icons/fi';
import CraftVideoCard from '../components/CraftVideoCard';
import step1Img from '../assets/CocoonStory.jpeg';
import step2Img from '../assets/download (1).jpeg';
import step3Img from '../assets/weavingonpitloom.jpeg';
import step4Img from '../assets/dyingcolors.jpeg';
import step5Img from '../assets/spinningthread.jpeg';

const STAGES = [
  {
    id: 0,
    phase: 'Stage 01',
    title: "The Cocoon's Story",
    summary: 'How natural gold cocoons grow wild in the forest.',
    description:
      'Our silk starts in the wild forest. Unlike mulberry silkworms farmed indoors, wild Tassar silkworms thrive on Asan and Arjun trees, feeding on fresh leaves in open air. Local tribal families carefully gather these mature golden cocoons by hand.',
    imageUrl: step1Img,
  },
  {
    id: 1,
    phase: 'Stage 02',
    title: 'Spinning the Thread',
    summary: 'Softening cocoons and drawing out long raw yarn.',
    description:
      'First, the firm cocoons are boiled in clean hot water over fire to soften the natural sericin binder. Village artisans then locate the continuous filament and twist threads from multiple cocoons by hand into clean, resilient yarn.',
    imageUrl: step5Img,
  },
  {
    id: 2,
    phase: 'Stage 03',
    title: 'Dyeing with Forest Colors',
    summary: 'Simmering yarn in 100% natural, plant-derived dye baths.',
    description:
      'Instead of harsh synthetic chemicals, raw yarn is dyed with indigo leaves for deep blues, madder root for rich reds, pomegranate rinds for warm earth tones, and turmeric for golden yellows—locking lasting color deep inside the silk fiber.',
    imageUrl: step4Img,
  },
  {
    id: 3,
    phase: 'Stage 04',
    title: 'Preparing the Horizontal Run',
    summary: 'Spooling and aligning weft threads for smooth shuttle passage.',
    description:
      'Before weaving begins, dyed yarn is spun onto small wooden bobbins and pirns for the horizontal weft. Careful tension alignment ensures the silk glides through the loom cleanly without tangling or snapping.',
    imageUrl: step2Img,
  },
  {
    id: 4,
    phase: 'Stage 05',
    title: 'Weaving on the Pit Loom',
    summary: 'Hand-thrown shuttles interlacing up to two meters a day.',
    description:
      'Long warp bundles are stretched taut over a traditional wooden pit loom set into the earth. Seated over the pit, the master weaver operates foot treadles in rhythm while passing the wooden shuttle by hand, weaving roughly two meters a day.',
    imageUrl: step3Img,
  },
];

export default function Process() {
  const [activeStage, setActiveStage] = useState(0);

  const scrollToStage = (stageId: number) => {
    setActiveStage(stageId);
    const targetElement = document.getElementById(`process-stage-${stageId}`);
    if (targetElement) {
      targetElement.scrollIntoView({ behavior: 'auto', block: 'start' });
    }
  };

  return (
    <div className="pt-20 lg:pt-28 bg-tassar-cream min-h-screen pb-24 text-tassar-earth font-sans">
      <header className="max-w-7xl mx-auto px-4 sm:px-6 mb-10 lg:mb-14 text-left grid grid-cols-1 md:grid-cols-12 gap-6 items-end border-b border-tassar-earth/25 pb-8">
        <div className="md:col-span-8 space-y-2">
          <span className="text-xs uppercase tracking-[0.25em] text-tassar-madderRed font-bold block">
            Traditional Craft Steps
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-6xl font-display font-bold text-neutral-900 tracking-tight">
            How We Make It
          </h1>
          <p className="text-sm md:text-base text-neutral-700 leading-relaxed max-w-xl pt-1">
            See how our artisan families create pure wild silk textiles entirely by hand—no power looms, no toxic shortcuts.
          </p>
        </div>

        <div className="md:col-span-4 flex flex-wrap gap-2 md:justify-end">
          {STAGES.map((stg) => (
            <button
              key={stg.id}
              type="button"
              onClick={() => scrollToStage(stg.id)}
              className={`min-w-[44px] min-h-[44px] px-3 py-2 text-xs font-bold font-mono tracking-wider border transition-colors ${
                activeStage === stg.id
                  ? 'bg-tassar-earth text-tassar-cream border-tassar-earth'
                  : 'bg-white text-neutral-900 border-tassar-raw/50 hover:border-tassar-earth'
              }`}
            >
              0{stg.id + 1}
            </button>
          ))}
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        <aside className="lg:col-span-4 space-y-4 hidden lg:block sticky top-28 text-left bg-white border border-tassar-raw/50 p-6">
          <span className="text-xs font-mono tracking-widest text-tassar-madderRed uppercase font-bold block border-b border-tassar-raw/30 pb-2 mb-4">
            Workshop Stages
          </span>
          <div className="space-y-1">
            {STAGES.map((stg) => (
              <button
                key={stg.id}
                type="button"
                onClick={() => scrollToStage(stg.id)}
                className={`w-full text-left p-3 flex items-center justify-between text-xs font-bold uppercase tracking-wider transition-colors border ${
                  activeStage === stg.id
                    ? 'bg-tassar-cream text-neutral-900 border-tassar-earth'
                    : 'text-neutral-600 border-transparent hover:text-neutral-900 hover:bg-tassar-cream/40'
                }`}
              >
                <span>
                  0{stg.id + 1}. {stg.title}
                </span>
                <FiArrowRight
                  className={`transition-opacity ${
                    activeStage === stg.id ? 'opacity-100 text-tassar-earth' : 'opacity-0'
                  }`}
                />
              </button>
            ))}
          </div>
          <div className="pt-5 border-t border-tassar-raw/30 text-xs text-neutral-600 leading-relaxed italic">
            "Every step relies on human hands, natural forest elements, and generational skill."
          </div>
        </aside>

        <section className="lg:col-span-8 space-y-8 sm:space-y-14">
          {/* Featured Process Video Spotlight */}
          <div className="bg-tassar-earth text-tassar-cream border border-tassar-raw/45 p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center text-left">
            <div className="md:col-span-6 space-y-4">
              <div className="flex items-center gap-3">
                <span className="font-mono text-xs px-2.5 py-0.5 bg-tassar-deepGold text-tassar-earth font-bold uppercase tracking-wider">
                  Film
                </span>
                <div className="h-[1px] flex-grow bg-white/15" />
              </div>

              <h2 className="text-2xl sm:text-3xl font-display font-bold text-white leading-tight [text-wrap:balance]">
                Watch the Craft Unfold
              </h2>

              <p className="text-sm text-tassar-cream/85 leading-relaxed">
                Before stepping through the five stages below, watch the full journey from wild forest cocoons, boiling, spinning, and natural plant dyeing to pure handwoven Tassar and Ahimsa silk on the pit loom.
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => scrollToStage(4)}
                  className="inline-flex min-h-[44px] items-center gap-2 border border-tassar-deepGold/70 px-4 py-2.5 text-xs font-bold font-mono uppercase tracking-wider text-tassar-deepGold hover:bg-tassar-deepGold hover:text-tassar-earth transition-colors"
                >
                  <span>Jump to Stage 05: Pit Loom</span>
                  <FiArrowRight aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="md:col-span-6 max-w-[340px] mx-auto w-full">
              <CraftVideoCard
                src="/videos/craft-process.mp4"
                poster={step3Img}
                indexLabel="01"
                eyebrow="Full Process"
                title="From Wild Cocoon to Woven Saree"
                caption="Filmed directly at the weaving cluster in Mahadevpur."
                tone="dark"
              />
            </div>
          </div>

          {STAGES.map((stage, idx) => (
            <div
              id={`process-stage-${stage.id}`}
              key={stage.id}
              className="grid grid-cols-1 md:grid-cols-12 gap-6 sm:gap-8 items-center bg-white border border-tassar-raw/40 md:border-none md:bg-transparent p-4 sm:p-5 md:p-0 scroll-mt-24"
            >
              <div
                className={`md:col-span-5 w-full bg-neutral-100 border border-tassar-raw/50 overflow-hidden group ${
                  idx % 2 === 0 ? 'md:order-1' : 'md:order-2'
                } aspect-[4/3]`}
              >
                <img
                  src={stage.imageUrl}
                  alt={stage.title}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-103 transition-transform duration-500"
                />
              </div>

              <div
                className={`md:col-span-7 text-left space-y-3 ${
                  idx % 2 === 0 ? 'md:order-2 md:pl-4' : 'md:order-1 md:pr-4'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs px-2.5 py-0.5 bg-tassar-earth text-tassar-cream font-bold">
                    {stage.phase}
                  </span>
                  <div className="h-[1px] flex-grow bg-tassar-raw/30" />
                </div>

                <h2 className="text-xl sm:text-2xl md:text-3xl font-display font-bold text-neutral-900 tracking-tight pt-1">
                  {stage.title}
                </h2>

                <p className="text-sm md:text-base text-neutral-800 leading-relaxed">
                  {stage.description}
                </p>

                <p className="text-xs font-mono tracking-wide text-tassar-madderRed font-semibold bg-white border border-tassar-raw/40 px-3 py-2 inline-block mt-1">
                  Key Goal · {stage.summary}
                </p>
              </div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
