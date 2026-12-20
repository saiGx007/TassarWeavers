import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiExternalLink,
  FiMail,
  FiMapPin,
  FiMessageSquare,
  FiPhone,
} from 'react-icons/fi';

const MAP_EMBED_SRC =
  'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3778.453616693124!2d79.97577757492245!3d18.733264562643207!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3a32f1002b930375%3A0xcdf79576689beb3e!2sManikanta%20Tasser%20sarees!5e0!3m2!1sen!2sin!4v1782622715701!5m2!1sen!2sin';

const MAP_DIRECTIONS_URL =
  'https://www.google.com/maps/search/?api=1&query=Manikanta+Tassar+Sarees+Mahadevpur+Telangana+505504';

export default function Footer() {
  const [showMap, setShowMap] = useState(false);

  return (
    <footer className="bg-tassar-earth text-tassar-cream pt-12 sm:pt-16 pb-8 px-4 sm:px-6 border-t border-tassar-raw/20">
      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-16 pb-10 border-b border-white/10">
        <div className="lg:col-span-5 flex flex-col justify-between space-y-6 text-left">
          <div>
            <span className="text-[11px] uppercase font-mono tracking-widest text-tassar-raw block mb-1">
              TassarWeavers
            </span>
            <h2 className="font-display text-2xl md:text-3xl font-medium tracking-wide text-white">
              Get in Touch
            </h2>
            <div className="h-[2px] w-12 bg-tassar-deepGold mt-2" />
          </div>

          <div className="space-y-3 text-sm font-light">
            <a
              href="tel:+919505610080"
              className="flex items-center gap-3 hover:text-tassar-deepGold transition-colors group py-1"
            >
              <FiPhone className="text-tassar-raw group-hover:text-tassar-deepGold shrink-0" />
              <span>+91 95056 10080</span>
            </a>

            <a
              href="https://wa.me/919505610080?text=Hello%20TassarWeavers,%20I'd%20like%20to%20inquire%20about%20your%20handloom%20masterpieces."
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 hover:text-tassar-deepGold transition-colors group py-1 text-tassar-deepGold font-medium tracking-wide underline underline-offset-4 decoration-tassar-deepGold/40"
            >
              <FiMessageSquare className="shrink-0" />
              <span>WhatsApp Us Directly</span>
            </a>

            <a
              href="mailto:saiganeshmanyam18@gmail.com"
              className="flex items-center gap-3 hover:text-tassar-deepGold transition-colors group py-1 break-all"
            >
              <FiMail className="text-tassar-raw group-hover:text-tassar-deepGold shrink-0" />
              <span>saiganeshmanyam18@gmail.com</span>
            </a>

            <div className="flex items-start gap-3 py-1 leading-relaxed text-tassar-cream/85">
              <FiMapPin className="text-tassar-raw mt-1 shrink-0" />
              <span>
                Manikanta Tassar Sarees, Tassar Colony, Mahadevpur, Jayashankar Bhupalpally,
                Telangana - 505504
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs font-semibold uppercase tracking-wider text-tassar-raw">
            <Link to="/shop" className="hover:text-white transition-colors py-1">
              Shop
            </Link>
            <Link to="/custom-design" className="hover:text-white transition-colors py-1">
              Custom Design
            </Link>
            <Link to="/track-order" className="hover:text-white transition-colors py-1">
              Track Order
            </Link>
            <Link to="/wishlist" className="hover:text-white transition-colors py-1">
              Wishlist
            </Link>
            <Link to="/account" className="hover:text-white transition-colors py-1">
              Account
            </Link>
          </div>
        </div>

        {/* Click-to-load interactive map avoids heavy third-party map rendering on initial page load */}
        <div className="lg:col-span-7 w-full h-[200px] sm:h-[260px] bg-white/5 border border-white/10 relative overflow-hidden">
          {showMap ? (
            <iframe
              title="Manikanta Handloom Tassar Sarees Location Map"
              src={MAP_EMBED_SRC}
              className="w-full h-full border-0 opacity-90 invert-[0.92] hue-rotate-[185deg] brightness-[0.88] contrast-[1.12]"
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-white/[0.06] to-black/20">
              <FiMapPin aria-hidden="true" className="text-2xl text-tassar-deepGold mb-2.5" />
              <p className="font-display text-lg text-white">Manikanta Tassar Sarees</p>
              <p className="text-xs text-tassar-raw/90 mt-1 max-w-sm">
                Tassar Colony, Mahadevpur, Jayashankar Bhupalpally, Telangana 505504
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setShowMap(true)}
                  className="min-h-[44px] px-4 py-2 bg-tassar-deepGold text-tassar-earth text-xs font-bold font-mono uppercase tracking-wider hover:bg-white transition-colors"
                >
                  Load Interactive Map
                </button>
                <a
                  href={MAP_DIRECTIONS_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 border border-white/25 text-tassar-cream text-xs font-bold font-mono uppercase tracking-wider hover:border-tassar-deepGold hover:text-tassar-deepGold transition-colors"
                >
                  <span>Directions</span>
                  <FiExternalLink aria-hidden="true" className="text-xs" />
                </a>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 flex items-center justify-center sm:justify-start text-xs font-mono tracking-wider text-tassar-raw text-center sm:text-left">
        <p>© 2026 TassarWeavers — Handcrafted by Telangana pit-loom clusters.</p>
      </div>
    </footer>
  );
}
