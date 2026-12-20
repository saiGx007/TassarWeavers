import { Link } from 'react-router-dom';
import { FiArrowRight, FiAward } from 'react-icons/fi';
import storyImg from '../assets/ourstory.jpeg';

export default function OurStory() {
  return (
    <div className="pt-20 lg:pt-28 bg-tassar-cream min-h-screen text-tassar-earth pb-24">
      <header className="max-w-6xl mx-auto px-4 sm:px-6 mb-10 text-left border-b border-tassar-earth/25 pb-6">
        <span className="text-xs uppercase tracking-[0.2em] text-tassar-madderRed font-bold block">
          The Human Legacy
        </span>
        <h1 className="text-3xl sm:text-4xl md:text-6xl font-display font-medium mt-1 text-neutral-900">
          Our Story
        </h1>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center border-b border-tassar-raw/40 pb-12 lg:pb-16">
        <div className="lg:col-span-7 space-y-5 text-left">
          <h2 className="font-display text-2xl md:text-3xl font-bold tracking-tight leading-tight text-neutral-900">
            A Living Thread of Handloom History
          </h2>

          <div className="space-y-4 text-sm md:text-base font-normal leading-relaxed text-tassar-earth">
            <p>
              We inherited this sacred pit-loom tradition directly from our ancestors in Mahadevpur, Telangana. For generations, the rhythm of intersecting threads was the heartbeat of our community, transforming wild forest silk filaments into enduring tapestries.
            </p>
            <p className="font-medium text-tassar-madderRed border border-tassar-madderRed/30 bg-white px-4 py-3 italic">
              Today, that heritage faces rapid decline. As industrial power looms flood markets, fewer young hands are able to sustain the slow discipline of traditional handloom craft.
            </p>
            <p>
              Our workshop remains 100% unhurried and handmade—zero electricity, zero power looms. Today,{' '}
              <strong className="font-bold underline decoration-tassar-deepGold">
                fewer than 10 families in our cluster
              </strong>{' '}
              carry this knowledge forward. TassarWeavers exists to protect their craft, ensure fair direct wages, and bring true wild silk luxury straight from the village loom to your home.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to="/shop"
              className="min-h-[44px] px-6 py-3 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors inline-flex items-center justify-center gap-2"
            >
              <span>Shop Handloom Pieces</span>
              <FiArrowRight />
            </Link>
            <Link
              to="/custom-design"
              className="min-h-[44px] px-6 py-3 bg-white border border-tassar-raw text-tassar-earth text-xs font-bold uppercase tracking-widest hover:border-tassar-earth transition-colors inline-flex items-center justify-center"
            >
              Commission Custom Weave
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 w-full aspect-[4/3] sm:aspect-square bg-neutral-100 border border-tassar-raw/50 relative overflow-hidden group">
          <img
            src={storyImg}
            alt="Telangana pit-loom master weaver workshop archive"
            referrerPolicy="no-referrer"
            decoding="async"
            className="absolute inset-0 w-full h-full object-cover group-hover:scale-103 transition-transform duration-500 z-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent z-10" />

          <div className="absolute top-4 left-4 right-4 z-20 flex justify-between items-start text-white/90">
            <span className="font-mono text-[11px] tracking-widest uppercase bg-black/45 px-2.5 py-1 border border-white/15">
              Workshop Archive
            </span>
            <FiAward className="text-xl text-tassar-deepGold" />
          </div>

          <div className="absolute bottom-4 left-4 right-4 z-20 bg-black/55 p-4 border border-white/15">
            <h3 className="font-display text-base font-bold text-white">
              The Last Remaining Pit Looms
            </h3>
            <p className="text-xs text-tassar-cream/90 mt-1 leading-normal">
              Preserving authentic, unhurried handloom craftsmanship directly out of our Telangana cluster.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
