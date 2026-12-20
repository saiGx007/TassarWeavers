import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-tassar-cream text-tassar-earth flex items-center justify-center px-6 pt-20">
      <div className="max-w-lg w-full bg-white border border-tassar-raw/50 p-10 text-center space-y-5">
        <span className="text-xs font-mono uppercase tracking-widest text-tassar-madderRed font-bold block">
          404 · Page Not Found
        </span>
        <h1 className="font-display text-3xl font-bold text-neutral-900">
          This Loom Path Does Not Exist
        </h1>
        <p className="text-sm text-neutral-600 leading-relaxed">
          The page you requested may have moved or is no longer available. Return to our marketplace to explore handwoven Tassar silk pieces.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-6 py-3 bg-tassar-earth text-tassar-cream text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors"
          >
            Go Home
          </Link>
          <Link
            to="/shop"
            className="px-6 py-3 border border-tassar-raw text-tassar-earth text-xs font-bold uppercase tracking-widest hover:border-tassar-earth transition-colors"
          >
            Browse Shop
          </Link>
        </div>
      </div>
    </div>
  );
}
