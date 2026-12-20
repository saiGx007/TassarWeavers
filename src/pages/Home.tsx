import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FiArrowRight,
  FiAward,
  FiCheckCircle,
  FiChevronDown,
  FiCompass,
  FiImage,
  FiShield,
  FiStar,
  FiTruck,
} from 'react-icons/fi';
import CraftVideoCard from '../components/CraftVideoCard';
import { DEFAULT_HOME_LAYOUT } from '../data/defaultCatalog';
import { fetchHomeLayout } from '../services/firestoreService';
import type { HomeLayout } from '../types/domain';
import pitLoomImg from '../assets/therawpitloom.jpeg';
import heritageImg from '../assets/PreservingHeritage.jpeg';
import cocoonImg from '../assets/CocoonStory.jpeg';
import weavingImg from '../assets/weavingonpitloom.jpeg';
import dyeingImg from '../assets/dyingcolors.jpeg';
import madderSareeImg from '../assets/sarees/saree_11.jpg';
import rawClothImg from '../assets/clothes/cloth_01.jpg';
import heritageShawlImg from '../assets/clothes/cloth_04.jpg';
import dhotiPanchaImg from '../assets/clothes/cloth_02.jpg';

const HOME_CRAFT_VIDEOS = [
  {
    src: '/videos/weaver-story.mp4',
    poster: heritageImg,
    indexLabel: '01',
    eyebrow: 'Weaver Story',
    title: 'The Weaver Stories',
    caption:
      'Hear from our master weaver on gathering natural forest dyes, weaving 2–2.5 meters a day, and why pure Tassar grows finer over the years.',
  },
  {
    src: '/videos/pit-loom-rhythm.mp4',
    poster: weavingImg,
    indexLabel: '02',
    eyebrow: 'Pit Loom',
    title: 'Rhythm of the Handloom',
    caption:
      'From boiling golden cocoons and winding raw fiber to gliding wooden shuttles through indigo warp threads.',
  },
];

const HERITAGE_PILLARS = [
  {
    id: 0,
    metric: '100%',
    label: 'Zero-Power Pit Loom',
    title: 'Handmade Pit-Loomed Precision',
    shortDesc: 'Woven on earth-dug wooden looms with absolute human rhythm.',
    longDesc:
      'Every centimeter of cloth is woven using zero electricity. The master weaver hand-guides the wooden shuttle through thousands of individual warp threads, yielding supple drape and living texture no power loom can imitate.',
    image: weavingImg,
    originNote: 'Mahadevpur Cluster · ~2 meters woven daily',
  },
  {
    id: 1,
    metric: 'Gen-5',
    label: 'Lineage Craft',
    title: 'Five-Generation Artisan Families',
    shortDesc: 'Ancestral warp-counting mastery carried forward intact.',
    longDesc:
      'Our artisans carry the living counting memory of Telangana pit-loom lineages. Complex geometric temple borders and double-interlock patterns are drafted by hand directly on the loom.',
    image: heritageImg,
    originNote: 'Fewer than 10 heritage families remaining',
  },
  {
    id: 2,
    metric: 'Wild',
    label: 'Forest-Grown Silk',
    title: 'Cruelty-Conscious Wild Tassar',
    shortDesc: 'Spun from cocoons gathered cleanly on Asan and Arjun trees.',
    longDesc:
      'Unlike indoor farm silk, wild Tassar silkworms feed openly in forest canopies. Their organic filaments carry an unmistakable copper-amber luster and breathe naturally in warm climates.',
    image: cocoonImg,
    originNote: 'Natural botanical & mineral mordant dyes',
  },
  {
    id: 3,
    metric: 'Bespoke',
    label: 'Made to Commission',
    title: 'Custom Design Loom Canvas',
    shortDesc: 'Work directly with weavers on border tones, motifs, and length.',
    longDesc:
      'Share inspiration sketches, dye palettes, target dates, and budget baselines through our Custom Design studio. Our coordinator locks warp dimensions with you before yarn dyeing begins.',
    image: dyeingImg,
    originNote: 'Direct phone consultation prior to warping',
  },
  {
    id: 4,
    metric: 'Direct',
    label: 'Zero Middlemen',
    title: 'Fair Loom-to-Home Fulfillment',
    shortDesc: 'Wholesale brokerage eliminated so full earnings reach weavers.',
    longDesc:
      'Traditional textile supply chains absorb most of a saree’s value in brokers and showroom markups. Ordering directly from our cluster sustains fair artisan wages and transparent provenance.',
    image: pitLoomImg,
    originNote: 'Signed artisan verification card in every parcel',
  },
];

const FAQS = [
  {
    q: 'How do I place and track an order?',
    a: 'Add your selected pieces to the bag and complete your delivery details in Cart. Your order is logged immediately with an Order ID (TW-XXXXXX) that you can track anytime on our Track Order page or inside your Google Account.',
  },
  {
    q: 'Are these silks certified authentic?',
    a: 'Yes. Every shipment includes an artisan verification card signed by our Mahadevpur cluster head, confirming 100% genuine handloom weaving and wild Tassar origin.',
  },
  {
    q: 'Can I request custom colors or bespoke border motifs?',
    a: 'Yes. Visit the Custom Design page to share your preferred colors, target date, budget, and an optional sketch. Our coordinator logs your request and confirms specifications with you before warping.',
  },
];

const OCCASION_LOOKBOOK = [
  {
    id: 'wedding',
    eyebrow: 'Bridal & Heirloom',
    title: 'Wedding & Muhurtham',
    subtitle: 'Botanical madder reds and antique temple borders woven for lifelong vows.',
    category: 'Sarees',
    image: madderSareeImg,
  },
  {
    id: 'festive',
    eyebrow: 'Ritual & Auspicious',
    title: 'Festive Ceremonies',
    subtitle: 'Hand-spun ivory & gold-bordered dhotis and temple panchas with crisp fall.',
    category: 'Dhoti & Pancha',
    image: dhotiPanchaImg,
  },
  {
    id: 'tailored',
    eyebrow: 'Atelier Yardage',
    title: 'Bespoke Tailoring',
    subtitle: 'Unbleached raw ghicha yardage cut for sherwanis, bandis, and kurtas.',
    category: 'Plain Cloth',
    image: rawClothImg,
  },
  {
    id: 'gifting',
    eyebrow: 'Warmth & Heritage',
    title: 'Evening Drapes & Gifts',
    subtitle: 'Loom-finished tussar stoles and shawls for winter soirées and milestone gifts.',
    category: 'Shawls',
    image: heritageShawlImg,
  },
];

export default function Home() {
  const [layout, setLayout] = useState<HomeLayout>(DEFAULT_HOME_LAYOUT);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const syncLayout = async () => {
      const result = await fetchHomeLayout();
      if (active && result.layout) {
        setLayout(result.layout);
      }
    };
    void syncLayout();
    return () => {
      active = false;
    };
  }, []);

  const navigateToShopProduct = (productId: string) => {
    if (!productId) {
      navigate('/shop');
    } else {
      navigate(`/product/${productId}`);
    }
  };

  const navigateToShopCategory = (categoryName: string, occasionTitle?: string) => {
    if (!categoryName || categoryName === 'All') {
      navigate('/shop');
    } else {
      navigate('/shop', {
        state: {
          autoFilterCategory: categoryName,
          occasionTitle,
        },
      });
    }
  };

  return (
    <div className="bg-tassar-cream relative">
      {/* 1. HERO SECTION */}
      <section className="relative flex items-center justify-center px-4 sm:px-6 lg:px-12 pt-20 pb-12 lg:pt-28 lg:pb-16">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-stretch relative z-10 w-full">
          <div className="lg:col-span-7 flex flex-col justify-center text-left">
            <span className="text-[11px] sm:text-xs uppercase tracking-[0.22em] text-tassar-madderRed font-bold mb-3 block">
              Authentic Rural Indian Craftsmanship
            </span>

            <h1 className="text-4xl sm:text-5xl lg:text-7xl font-display text-tassar-earth font-medium tracking-tight leading-[1.08] [text-wrap:balance]">
              Woven by Hand. <br />
              <span className="italic text-tassar-deepGold font-normal">Perfected by</span> <br />
              Generations.
            </h1>

            <p className="mt-5 text-sm sm:text-base md:text-lg text-tassar-earth/90 font-normal leading-relaxed max-w-xl">
              Every thread of wild Tassar silk is harvested from forest canopies, hand-reeled, and interlaced on heritage wooden pit looms into heirloom pieces.
            </p>

            <div className="mt-7 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              <Link
                to="/shop"
                className="min-h-[48px] px-6 py-3.5 bg-tassar-earth text-tassar-cream font-semibold tracking-widest text-xs uppercase flex items-center justify-center gap-3 hover:bg-tassar-madderRed transition-colors whitespace-nowrap"
              >
                <span>Discover Collection</span>
                <FiArrowRight className="text-sm" />
              </Link>

              <Link
                to="/process"
                className="group min-h-[48px] flex items-center justify-center gap-3 text-xs tracking-widest uppercase font-bold text-tassar-earth py-3.5 px-5 border border-tassar-raw/70 bg-white/80 hover:bg-white transition-colors whitespace-nowrap"
              >
                <span>Our Cocoon Story</span>
                <FiArrowRight className="text-sm group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 relative flex items-stretch justify-center w-full mx-auto">
            <div className="w-full min-h-[290px] sm:min-h-[360px] lg:h-full bg-tassar-earth p-6 sm:p-8 flex flex-col justify-between text-tassar-cream relative shadow-md overflow-hidden border border-tassar-raw/30 group">
              <img
                src={pitLoomImg}
                alt="Traditional wooden pit loom in Telangana weaving cluster"
                referrerPolicy="no-referrer"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover opacity-85 group-hover:scale-103 transition-transform duration-500 z-0"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20 z-10" />

              <div className="relative z-20 flex justify-between items-start gap-2">
                <span className="font-display italic text-base text-tassar-raw">Est. Tradition</span>
                <span className="text-[11px] font-mono uppercase tracking-wider text-tassar-raw">
                  Mahadevpur Cluster
                </span>
              </div>

              <div className="relative z-20 mt-auto text-left">
                <h2 className="font-display text-2xl md:text-3xl font-medium tracking-wide mb-1 text-white">
                  The Raw Pit Loom
                </h2>
                <p className="text-xs text-tassar-raw tracking-wide font-light">
                  Zero-electricity handloom weaving, two meters per day
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PROVENANCE TRUST BAR */}
      <section className="bg-white border-y border-tassar-raw/35 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 text-left">
          <div className="flex items-center gap-2.5 text-xs font-semibold text-tassar-earth">
            <FiAward className="text-tassar-deepGold text-base shrink-0" />
            <span>100% Wild Tassar Silk</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-semibold text-tassar-earth">
            <FiCompass className="text-tassar-madderRed text-base shrink-0" />
            <span>Zero-Power Pit Loom</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-semibold text-tassar-earth">
            <FiShield className="text-tassar-deepGold text-base shrink-0" />
            <span>Direct Weaver Pricing</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-semibold text-tassar-earth">
            <FiTruck className="text-tassar-madderRed text-base shrink-0" />
            <span>Free Insured Dispatch</span>
          </div>
        </div>
      </section>

      {/* 2. DYNAMIC CURATED COLLECTIONS */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-white border-b border-tassar-raw/30 text-left">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
            <div>
              <span className="text-xs uppercase tracking-widest text-tassar-deepGold font-bold">
                {layout.curatedTitle}
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-display text-tassar-earth mt-1 [text-wrap:balance]">
                {layout.curatedSubtitle}
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs font-bold tracking-widest uppercase border-b border-tassar-earth pb-0.5 text-tassar-earth hover:text-tassar-madderRed hover:border-tassar-madderRed transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Browse All Categories
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            {layout.curatedSlots.map((slot) => (
              <div
                key={slot.id}
                onClick={() => navigateToShopCategory(slot.targetCategory)}
                className="aspect-[16/10] sm:aspect-video border border-tassar-raw/40 bg-tassar-cream/30 relative overflow-hidden group cursor-pointer flex flex-col justify-between p-5 sm:p-8"
              >
                {slot.image ? (
                  <img
                    src={slot.image}
                    alt={slot.name}
                    referrerPolicy="no-referrer"
                    decoding="async"
                    loading="lazy"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-103 transition-transform duration-500 z-0"
                  />
                ) : (
                  <div className="absolute inset-0 bg-tassar-earth/5 flex items-center justify-center">
                    <FiAward className="text-3xl text-tassar-raw/40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/15 z-10" />

                <div className="relative z-20 flex justify-between items-start">
                  <span className="text-[11px] uppercase font-semibold tracking-widest text-tassar-raw">
                    Heritage Segment · {slot.targetCategory || 'All'}
                  </span>
                </div>

                <div className="relative z-20">
                  <h3 className="font-display text-xl sm:text-2xl font-bold text-white mb-1.5">
                    {slot.name}
                  </h3>
                  <div className="flex items-center gap-2 text-xs font-bold text-tassar-deepGold uppercase tracking-wider">
                    <span>Explore Collection</span>
                    <FiArrowRight />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SHOPPABLE OCCASION LOOKBOOK */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-tassar-cream/70 border-b border-tassar-raw/30 text-left">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-3">
            <div>
              <span className="text-xs uppercase tracking-widest text-tassar-madderRed font-bold">
                Dressed For The Moment
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-display text-tassar-earth mt-1 [text-wrap:balance]">
                Shoppable Occasion Lookbook
              </h2>
            </div>
            <Link
              to="/custom-design"
              className="text-xs font-bold tracking-widest uppercase border-b border-tassar-earth pb-0.5 text-tassar-earth hover:text-tassar-madderRed hover:border-tassar-madderRed transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              Commission Bespoke Drape
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
            {OCCASION_LOOKBOOK.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToShopCategory(item.category, item.title)}
                className="group relative aspect-[3/4] w-full overflow-hidden border border-tassar-raw/50 bg-tassar-earth text-left flex flex-col justify-between p-5"
              >
                <img
                  src={item.image}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 z-0"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/20 z-10" />

                <span className="relative z-20 text-[10px] font-mono uppercase tracking-[0.2em] text-tassar-raw">
                  {item.eyebrow}
                </span>

                <div className="relative z-20 mt-auto space-y-2">
                  <h3 className="font-display text-xl font-bold text-white leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-xs text-tassar-raw/95 leading-relaxed line-clamp-2">
                    {item.subtitle}
                  </p>
                  <div className="pt-1 flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-tassar-deepGold group-hover:text-white transition-colors">
                    <span>Shop {item.category}</span>
                    <FiArrowRight className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 3. DYNAMIC NEW ARRIVALS (Mobile Horizontal Snap Carousel -> Desktop 3-Col Grid) */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-tassar-earth text-tassar-cream border-b border-tassar-raw/20 text-left">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-7 gap-3">
            <div>
              <span className="text-xs uppercase tracking-widest text-tassar-raw font-bold">
                {layout.newArrivalsTitle}
              </span>
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-display text-tassar-cream mt-1 [text-wrap:balance]">
                {layout.newArrivalsSubtitle}
              </h2>
            </div>
            <Link
              to="/shop"
              className="text-xs font-bold tracking-widest uppercase border-b border-tassar-raw pb-0.5 text-tassar-raw hover:text-white hover:border-white transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              View All Arrivals
            </Link>
          </div>

          <div className="flex overflow-x-auto snap-x snap-mandatory gap-4 pb-2 no-scrollbar lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible">
            {layout.newArrivalSlots.map((item) => (
              <div
                key={item.id}
                onClick={() => navigateToShopProduct(item.targetProductId)}
                className="w-[78vw] sm:w-[46vw] lg:w-auto shrink-0 snap-start group cursor-pointer bg-white/5 border border-white/15 p-3.5 sm:p-4 flex flex-col justify-between transition-colors hover:bg-white/10"
              >
                <div className="w-full aspect-[4/3] bg-tassar-cream/10 relative overflow-hidden flex flex-col justify-between p-3 border border-white/10 mb-3.5">
                  {item.image ? (
                    <img
                      src={item.image}
                      alt={item.name}
                      referrerPolicy="no-referrer"
                      decoding="async"
                      loading="lazy"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-103 transition-transform duration-300 z-0"
                    />
                  ) : (
                    <div className="absolute inset-0 flex items-center justify-center">
                      <FiImage className="text-2xl text-white/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent z-10" />
                  <span className="relative z-20 text-[10px] font-mono tracking-widest uppercase text-tassar-raw">
                    Loom Fresh Run
                  </span>
                  <div className="relative z-20 mt-auto flex items-center gap-2 text-xs font-bold text-white uppercase tracking-wider">
                    <span>View Piece</span>
                    <FiArrowRight />
                  </div>
                </div>

                <div className="flex justify-between items-start gap-3">
                  <div>
                    <h3 className="font-display text-base sm:text-lg font-bold text-tassar-cream group-hover:text-tassar-deepGold transition-colors">
                      {item.name}
                    </h3>
                    <p className="text-xs text-tassar-raw/80 mt-0.5">Direct from cluster loom</p>
                  </div>
                  <FiStar className="text-tassar-deepGold text-sm shrink-0 mt-1" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. PRESERVING HERITAGE */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-center">
        <div className="border border-tassar-raw/40 p-2.5 sm:p-3 bg-white w-full">
          <div className="aspect-video bg-neutral-100 flex flex-col items-center justify-center p-5 sm:p-6 text-center relative overflow-hidden group">
            <img
              src={heritageImg}
              alt="Master weaver cluster preserving wild Tassar silk heritage"
              referrerPolicy="no-referrer"
              decoding="async"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-103 transition-transform duration-500 z-0"
            />
            <div className="absolute inset-0 bg-black/50 z-10" />

            <div className="relative z-20 w-full max-w-md">
              <p className="font-display italic text-base md:text-lg text-white leading-relaxed font-medium">
                "Our hands weave the legacy of wild forests into heirloom drapes."
              </p>
              <span className="text-xs uppercase tracking-widest text-tassar-deepGold mt-3 font-mono block font-semibold">
                Master Weaver Cluster · Mahadevpur
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-center text-left space-y-4">
          <span className="text-xs uppercase tracking-widest text-tassar-madderRed font-bold block">
            Preserving Heritage
          </span>
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-display text-tassar-earth leading-tight [text-wrap:balance]">
            No middle channels. True weavers connecting directly with your home.
          </h2>
          <p className="text-sm md:text-base text-tassar-earth/90 font-normal leading-relaxed">
            Traditional village artisans often lose major revenue shares to wholesale brokers and retail intermediaries. TassarWeavers establishes a direct loom-to-home bridge, sustaining fair family livelihoods and transparent craft provenance.
          </p>
          <div className="pt-1">
            <Link
              to="/story"
              className="inline-flex min-h-[44px] items-center gap-2 text-xs font-bold uppercase tracking-widest text-tassar-madderRed hover:text-tassar-earth transition-colors"
            >
              <span>Read Our Community Story</span>
              <FiArrowRight />
            </Link>
          </div>
        </div>
      </section>

      {/* 4B. LIVE FROM THE LOOM — 2 LOCAL VERTICAL VIDEOS */}
      <section
        aria-labelledby="loom-videos-heading"
        className="py-14 sm:py-20 px-4 sm:px-6 bg-tassar-earth text-tassar-cream border-y border-tassar-raw/25 text-left"
      >
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* Editorial Intro Column */}
          <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-5">
            <div>
              <span className="text-xs uppercase tracking-[0.25em] text-tassar-deepGold font-bold font-mono block">
                Live From Mahadevpur
              </span>
              <h2
                id="loom-videos-heading"
                className="text-3xl md:text-4xl font-display font-bold text-white mt-2 leading-tight [text-wrap:balance]"
              >
                Hands at the Loom
              </h2>
            </div>

            <p className="text-sm md:text-base text-tassar-cream/85 leading-relaxed">
              Watch two unedited moments filmed straight inside our family weaving rooms—real wooden pit looms, natural forest silk, and generations of steady rhythm.
            </p>

            <div className="pt-2">
              <Link
                to="/process"
                className="inline-flex min-h-[44px] items-center gap-2 px-5 py-3 bg-tassar-deepGold text-tassar-earth text-xs font-bold uppercase tracking-widest hover:bg-white transition-colors"
              >
                <span>See Our Weaving Process</span>
                <FiArrowRight aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Balanced Pair of Vertical Video Cards */}
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-6 max-w-md sm:max-w-none mx-auto w-full">
            {HOME_CRAFT_VIDEOS.map((video) => (
              <CraftVideoCard
                key={video.src}
                src={video.src}
                poster={video.poster}
                indexLabel={video.indexLabel}
                eyebrow={video.eyebrow}
                title={video.title}
                caption={video.caption}
                tone="dark"
              />
            ))}
          </div>
        </div>
      </section>

      {/* 5. REDESIGNED "WHY TASSARWEAVERS" — FULL-BLEED HORIZONTAL CRAFT STORY CARDS */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 bg-white border-y border-tassar-raw/35 text-left">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8">
            <div>
              <span className="text-xs uppercase tracking-[0.25em] text-tassar-madderRed font-bold block">
                Uncompromising Standards
              </span>
              <h2 className="text-3xl md:text-4xl font-display font-bold text-neutral-900 mt-1">
                Why TassarWeavers
              </h2>
            </div>

            <p className="text-xs sm:text-sm text-neutral-600 max-w-sm leading-relaxed">
              Swipe across five craft guarantees verified on every handloom weave.
            </p>
          </div>

          <div
            className="flex overflow-x-auto snap-x snap-mandatory gap-4 sm:gap-5 pb-3 no-scrollbar scroll-smooth"
          >
            {HERITAGE_PILLARS.map((pillar) => (
              <article
                key={pillar.id}
                className="w-[84vw] sm:w-[58vw] md:w-[420px] shrink-0 snap-start min-h-[430px] sm:min-h-[470px] relative overflow-hidden bg-tassar-earth border border-tassar-raw/45 group flex flex-col justify-between p-6 sm:p-7"
              >
                <img
                  src={pillar.image}
                  alt={pillar.title}
                  referrerPolicy="no-referrer"
                  decoding="async"
                  loading="lazy"
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 z-0"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/48 to-black/30 z-10" />

                {/* Card Top Provenance Bar */}
                <div className="relative z-20 flex items-center justify-between gap-3 text-white">
                  <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-[0.2em] text-tassar-raw">
                    <span className="tabular-nums font-bold text-tassar-deepGold">
                      0{pillar.id + 1}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{pillar.label}</span>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-bold uppercase tracking-widest text-white/90">
                    {pillar.metric}
                  </span>
                </div>

                {/* Card Bottom Craft Narrative */}
                <div className="relative z-20 mt-auto space-y-3 text-white">
                  <h3 className="font-display text-2xl sm:text-[26px] font-bold leading-snug text-white">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-tassar-cream/90 leading-relaxed">
                    {pillar.longDesc}
                  </p>
                  <div className="pt-3 border-t border-white/20 flex items-center justify-between gap-2 text-[11px] font-semibold text-tassar-raw">
                    <span className="truncate">{pillar.originNote}</span>
                    <span className="inline-flex items-center gap-1 text-tassar-deepGold shrink-0 uppercase tracking-wider">
                      Verified <FiCheckCircle />
                    </span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 6. FAQ ACCORDION */}
      <section className="py-12 sm:py-16 px-4 sm:px-6 bg-tassar-cream/50 text-left">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8 sm:mb-10">
            <span className="text-xs uppercase tracking-widest text-tassar-madderRed font-bold">
              Common Queries
            </span>
            <h2 className="text-2xl sm:text-3xl font-display text-tassar-earth mt-1">
              Inquiries Clarified
            </h2>
          </div>

          <div className="space-y-3">
            {FAQS.map((faq, index) => {
              const isOpen = activeFaq === index;
              const panelId = `faq-panel-${index}`;
              const triggerId = `faq-trigger-${index}`;
              return (
                <div key={faq.q} className="bg-white border border-tassar-raw/50 overflow-hidden">
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setActiveFaq(isOpen ? null : index)}
                    className="w-full min-h-[52px] p-4 sm:p-5 flex items-center justify-between gap-3 font-display text-sm sm:text-base font-bold text-neutral-900 text-left hover:bg-tassar-cream/25 transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-tassar-earth focus-visible:outline-none"
                  >
                    <span>{faq.q}</span>
                    <FiChevronDown
                      aria-hidden="true"
                      className={`text-tassar-earth transition-transform duration-200 shrink-0 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                      isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 text-xs sm:text-sm text-neutral-700 leading-relaxed border-t border-tassar-raw/20 bg-tassar-cream/20">
                        {faq.a}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
