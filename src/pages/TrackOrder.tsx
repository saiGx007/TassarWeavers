import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { FiCheckCircle, FiPackage, FiSearch, FiTruck } from 'react-icons/fi';
import { lookupOrderTracking } from '../services/firestoreService';
import { ORDER_STATUSES, type OrderTracking } from '../types/domain';

export default function TrackOrder() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || '';

  const [orderCode, setOrderCode] = useState(initialCode);
  const [phoneLast4, setPhoneLast4] = useState('');
  const [tracking, setTracking] = useState<OrderTracking | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runLookup = useCallback(async (codeInput: string, last4Input: string) => {
    const cleanCode = codeInput.trim().toUpperCase().replace(/^#/, '');
    const cleanDigits = last4Input.replace(/\D/g, '');

    if (!/^TW-[0-9]{6}$/.test(cleanCode)) {
      setErrorMsg('Please enter a valid Order ID in the format TW-123456.');
      setTracking(null);
      return;
    }
    if (cleanDigits.length !== 4) {
      setErrorMsg('Please enter the last 4 digits of the phone number used at checkout.');
      setTracking(null);
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await lookupOrderTracking(cleanCode, cleanDigits);
      if (!result) {
        setTracking(null);
        setErrorMsg('No matching order found. Check your Order ID and last 4 phone digits.');
      } else {
        setTracking(result);
      }
    } catch {
      setTracking(null);
      setErrorMsg('Unable to look up order status right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      setOrderCode(initialCode);
    }
  }, [initialCode]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void runLookup(orderCode, phoneLast4);
  };

  const activeStepIdx = tracking ? ORDER_STATUSES.indexOf(tracking.status) : -1;

  return (
    <div className="pt-20 lg:pt-28 px-4 sm:px-6 max-w-4xl mx-auto min-h-screen bg-tassar-cream pb-24 text-tassar-earth">
      <div className="mb-8 lg:mb-10 text-left border-b border-tassar-earth/25 pb-6">
        <span className="text-xs uppercase tracking-[0.2em] text-tassar-madderRed font-bold block">
          Live Weaving & Dispatch Progress
        </span>
        <h1 className="text-3xl md:text-5xl font-display font-bold mt-1 text-neutral-900">
          Track Your Order
        </h1>
        <p className="text-sm text-neutral-700 mt-2 max-w-xl">
          Enter your Order ID (e.g. TW-482910) and the last 4 digits of your checkout phone number to verify loom and shipping progress.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-tassar-raw/50 p-5 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-4 items-end text-left mb-8"
      >
        <div className="md:col-span-5">
          <label className="block text-xs font-bold uppercase tracking-wider text-tassar-earth mb-2">
            Order ID
          </label>
          <input
            type="text"
            value={orderCode}
            onChange={(e) => setOrderCode(e.target.value)}
            placeholder="TW-123456"
            className="w-full min-h-[44px] bg-tassar-cream/30 border border-tassar-raw/60 p-3 text-sm font-mono uppercase text-neutral-900 outline-none focus:bg-white focus:border-tassar-earth"
            required
          />
        </div>

        <div className="md:col-span-4">
          <label className="block text-xs font-bold uppercase tracking-wider text-tassar-earth mb-2">
            Phone Last 4 Digits
          </label>
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={phoneLast4}
            onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, '').slice(0, 4))}
            placeholder="0080"
            className="w-full min-h-[44px] bg-tassar-cream/30 border border-tassar-raw/60 p-3 text-sm font-mono text-neutral-900 outline-none focus:bg-white focus:border-tassar-earth"
            required
          />
        </div>

        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] bg-tassar-earth text-tassar-cream py-3.5 px-4 text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors flex items-center justify-center gap-2 disabled:bg-neutral-400"
          >
            <FiSearch />
            <span>{loading ? 'Checking...' : 'Check Status'}</span>
          </button>
        </div>

        {errorMsg && (
          <p className="md:col-span-12 text-xs font-semibold text-tassar-madderRed pt-1">
            {errorMsg}
          </p>
        )}
      </form>

      {tracking && (
        <div className="bg-white border border-tassar-raw/50 p-5 sm:p-8 text-left space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-tassar-raw/30 pb-5">
            <div>
              <span className="text-xs uppercase tracking-wider text-neutral-500 block">
                Verified Order
              </span>
              <h2 className="font-display text-2xl font-bold text-neutral-900 font-mono">
                #{tracking.orderCode}
              </h2>
            </div>

            <div className="flex items-center gap-6 text-sm">
              <div>
                <span className="text-[11px] uppercase tracking-wider text-neutral-500 block">
                  Pieces
                </span>
                <span className="font-mono tabular-nums font-bold text-neutral-900">
                  {tracking.itemCount}
                </span>
              </div>
              <div>
                <span className="text-[11px] uppercase tracking-wider text-neutral-500 block">
                  Order Total
                </span>
                <span className="font-mono tabular-nums font-bold text-neutral-900">
                  ₹{tracking.totalAmount.toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-tassar-earth flex items-center gap-2">
              <FiTruck className="text-tassar-deepGold" /> Fulfillment Progress
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
              {ORDER_STATUSES.map((step, idx) => {
                const isCompleted = idx <= activeStepIdx;
                const isCurrent = idx === activeStepIdx;
                return (
                  <div
                    key={step}
                    className={`p-3.5 border transition-colors ${
                      isCurrent
                        ? 'bg-tassar-earth text-tassar-cream border-tassar-earth'
                        : isCompleted
                          ? 'bg-tassar-cream/60 text-neutral-900 border-tassar-deepGold'
                          : 'bg-neutral-50 text-neutral-400 border-neutral-200'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-mono text-[11px] font-bold">0{idx + 1}</span>
                      {isCompleted ? <FiCheckCircle className="text-sm" /> : <FiPackage className="text-sm" />}
                    </div>
                    <p className="text-xs font-bold uppercase tracking-wider">{step}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-4 border-t border-tassar-raw/25 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-neutral-600">
              Need an update from our loom coordinator?
            </span>
            <Link
              to="/shop"
              className="font-bold uppercase tracking-wider text-tassar-madderRed hover:text-tassar-earth py-1"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
