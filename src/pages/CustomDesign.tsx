import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  FiActivity,
  FiCalendar,
  FiCheck,
  FiCompass,
  FiCopy,
  FiInfo,
  FiLayers,
  FiLogIn,
  FiMessageSquare,
  FiSliders,
  FiUploadCloud,
  FiUser,
  FiX,
} from 'react-icons/fi';
import { useFirebase } from '../context/FirebaseContext';
import { useToast } from '../context/ToastContext';
import { createCustomDesignRequest } from '../services/firestoreService';
import type { CustomDesignRequest } from '../types/domain';
import { compressImageToDataUrl } from '../utils/imageCompression';

const ADMIN_WHATSAPP_NUMBER = '919505610080';

function buildWhatsAppProposalText(req: CustomDesignRequest): string {
  return [
    'TASSARWEAVERS - CUSTOM DESIGN PROPOSAL',
    '======================================',
    `Request ID: #${req.requestCode}`,
    `Customer: ${req.customerName}`,
    `Phone: ${req.customerPhone}`,
    `Color Palette: ${req.colors}`,
    `Budget Baseline: ₹${req.budget.toLocaleString('en-IN')}`,
    `Needed Delivery Date: ${req.deliveryDate}`,
    '',
    'Design Requirements:',
    req.description,
    '======================================',
  ].join('\n');
}

export default function CustomDesign() {
  const { user, signInWithGoogle } = useFirebase();
  const { showToast } = useToast();
  const [submittedRequest, setSubmittedRequest] = useState<CustomDesignRequest | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [designSpecs, setDesignSpecs] = useState({
    name: '',
    phone: '',
    description: '',
    colors: '',
    budget: 15000,
    timeline: '',
  });

  const [previewDataUrl, setPreviewDataUrl] = useState<string>('');
  const [attachedFileName, setAttachedFileName] = useState<string>('');

  useEffect(() => {
    if (user?.displayName) {
      setDesignSpecs((prev) =>
        prev.name.trim() ? prev : { ...prev, name: user.displayName || '' },
      );
    }
  }, [user?.displayName]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setDesignSpecs((prev) => ({
      ...prev,
      [name]: name === 'budget' ? Number(value) : value,
    }));
    if (formError) setFormError(null);
  };

  const handleOptionalSignIn = async () => {
    if (signingIn) return;
    setSigningIn(true);
    try {
      await signInWithGoogle();
      showToast('Signed in — custom requests will link to your profile', 'success');
    } catch {
      showToast('Google Sign-In was cancelled', 'info');
    } finally {
      setSigningIn(false);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 850, 170_000);
      setPreviewDataUrl(compressed);
      setAttachedFileName(file.name);
      showToast('Reference sketch attached and optimized', 'info');
    } catch {
      showToast('Could not process selected image file', 'error');
    }
  };

  const handleCustomFormSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const cleanName = designSpecs.name.trim();
    const cleanPhone = designSpecs.phone.trim();
    const cleanColors = designSpecs.colors.trim();
    const cleanDesc = designSpecs.description.trim();

    if (cleanName.length < 2 || cleanPhone.replace(/\D/g, '').length < 7) {
      setFormError('Please provide a valid name and contact phone number.');
      return;
    }
    if (cleanDesc.length < 5 || cleanColors.length < 2) {
      setFormError('Please describe your weave specifications and preferred colors.');
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      const saved = await createCustomDesignRequest({
        userId: user?.uid ?? null,
        customerName: cleanName,
        customerPhone: cleanPhone,
        colors: cleanColors,
        description: cleanDesc,
        budget: Number(designSpecs.budget),
        deliveryDate: designSpecs.timeline,
        referenceImage: previewDataUrl,
      });

      setSubmittedRequest(saved);
      showToast(`Custom proposal #${saved.requestCode} saved`, 'success');
    } catch (err) {
      console.error('Error submitting custom design proposal:', err);
      setFormError('Could not save your proposal. Please verify details and retry.');
      showToast('Failed to submit proposal. Please retry.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedRequest(null);
    setDesignSpecs({
      name: user?.displayName || '',
      phone: '',
      description: '',
      colors: '',
      budget: 15000,
      timeline: '',
    });
    setPreviewDataUrl('');
    setAttachedFileName('');
  };

  return (
    <div className="pt-20 lg:pt-28 px-4 sm:px-6 max-w-6xl mx-auto min-h-screen bg-tassar-cream pb-24">
      <div className="mb-8 lg:mb-12 text-left border-b border-tassar-earth/25 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs uppercase tracking-[0.2em] text-tassar-madderRed font-bold block">
            Bespoke Weaving Consultation
          </span>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-display text-tassar-earth font-medium mt-1">
            Custom Design
          </h1>
        </div>
        {!user && !submittedRequest && (
          <button
            type="button"
            onClick={handleOptionalSignIn}
            disabled={signingIn}
            className="min-h-[44px] px-4 py-2 bg-white border border-tassar-raw/70 text-xs font-bold uppercase tracking-wider text-tassar-earth hover:border-tassar-earth transition-colors inline-flex items-center gap-2 self-start sm:self-auto"
          >
            <FiLogIn />
            <span>{signingIn ? 'Connecting...' : 'Sign In to Save Proposal'}</span>
          </button>
        )}
      </div>

      {!submittedRequest ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-6 order-2 lg:order-1">
            <div className="bg-tassar-earth text-tassar-cream p-6 border border-tassar-earth flex flex-col justify-between text-left">
              <div>
                <span className="text-[11px] uppercase tracking-widest text-tassar-raw font-mono block mb-1">
                  Creation Pipeline
                </span>
                <h2 className="font-display text-xl text-white mb-4">Loom Blueprinting Stages</h2>
              </div>

              <div className="space-y-5 mt-2">
                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 shrink-0 rounded-full bg-white/10 flex items-center justify-center text-xs text-tassar-deepGold font-mono font-bold">
                    1
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-white flex items-center gap-2">
                      <FiCompass /> Blueprint Mapping
                    </h3>
                    <p className="text-xs text-tassar-cream/85 mt-1 leading-relaxed">
                      Our cluster coordinator reviews your color tones and sketch to plan warp and weft counts.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 shrink-0 rounded-full bg-white/10 flex items-center justify-center text-xs text-tassar-deepGold font-mono font-bold">
                    2
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-white flex items-center gap-2">
                      <FiLayers /> Yarn Setup
                    </h3>
                    <p className="text-xs text-tassar-cream/85 mt-1 leading-relaxed">
                      Wild Tassar silk is hand-reeled, naturally dyed, and dressed on a dedicated pit loom.
                    </p>
                  </div>
                </div>

                <div className="flex gap-3 items-start">
                  <div className="w-6 h-6 shrink-0 rounded-full bg-white/10 flex items-center justify-center text-xs text-tassar-deepGold font-mono font-bold">
                    3
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-white flex items-center gap-2">
                      <FiActivity /> Shuttle Interlace
                    </h3>
                    <p className="text-xs text-tassar-cream/85 mt-1 leading-relaxed">
                      Master weavers interlace 2 to 3 meters daily with personal quality checks before dispatch.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-5 bg-white border border-tassar-raw/50 flex items-start gap-3 text-left">
              <FiInfo className="text-tassar-madderRed text-lg shrink-0 mt-0.5" />
              <p className="text-xs text-tassar-earth leading-relaxed">
                <strong>Cluster Review Protocol:</strong> Once registered, our lead coordinator reviews your blueprint in our Admin Queue and calls your phone line to finalize warp dimensions before dyeing begins.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleCustomFormSubmit}
            className="lg:col-span-8 space-y-6 bg-white border border-tassar-raw/50 p-5 sm:p-8 text-left order-1 lg:order-2"
          >
            <div className="border-b border-tassar-raw/30 pb-3 flex items-center gap-2 text-tassar-earth">
              <FiUser className="text-tassar-deepGold" />
              <h2 className="font-display text-lg font-bold tracking-wide">
                1. Contact Identification
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-tassar-earth mb-2">
                  Full Name
                </label>
                <input
                  type="text"
                  name="name"
                  value={designSpecs.name}
                  onChange={handleInputChange}
                  className="w-full min-h-[44px] bg-tassar-cream/25 border border-tassar-raw/60 p-3 text-sm text-tassar-earth outline-none focus:border-tassar-earth focus:bg-white"
                  placeholder="Enter your full name"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-tassar-earth mb-2">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={designSpecs.phone}
                  onChange={handleInputChange}
                  className="w-full min-h-[44px] bg-tassar-cream/25 border border-tassar-raw/60 p-3 text-sm text-tassar-earth outline-none focus:border-tassar-earth focus:bg-white"
                  placeholder="+91 98765 43210"
                  required
                />
              </div>
            </div>

            <div className="border-b border-tassar-raw/30 pt-2 pb-3 flex items-center gap-2 text-tassar-earth">
              <FiCompass className="text-tassar-deepGold" />
              <h2 className="font-display text-lg font-bold tracking-wide">
                2. Project Specifications
              </h2>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-tassar-earth mb-2">
                Design Requirements & Border Details
              </label>
              <textarea
                name="description"
                rows={4}
                value={designSpecs.description}
                onChange={handleInputChange}
                className="w-full bg-tassar-cream/25 border border-tassar-raw/60 p-3 text-sm text-tassar-earth outline-none focus:border-tassar-earth focus:bg-white resize-none leading-relaxed"
                placeholder="Describe desired motifs, border width, saree length or cloth yardage, and zari preferences..."
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-tassar-earth mb-2">
                Preferred Color Configuration
              </label>
              <input
                type="text"
                name="colors"
                value={designSpecs.colors}
                onChange={handleInputChange}
                className="w-full min-h-[44px] bg-tassar-cream/25 border border-tassar-raw/60 p-3 text-sm text-tassar-earth outline-none focus:border-tassar-earth focus:bg-white"
                placeholder="e.g., Natural raw amber body with deep madder-red borders"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-tassar-cream/35 border border-tassar-raw/40 p-4 sm:p-5">
              <div className="flex flex-col justify-center">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-tassar-earth flex items-center gap-1.5">
                    <FiSliders className="text-tassar-deepGold" /> Budget Baseline
                  </label>
                  <span className="font-mono tabular-nums text-sm font-bold text-tassar-madderRed bg-white px-2.5 py-0.5 border border-tassar-raw/40">
                    ₹{Number(designSpecs.budget).toLocaleString('en-IN')}
                  </span>
                </div>
                <input
                  type="range"
                  name="budget"
                  min={3000}
                  max={50000}
                  step={500}
                  value={designSpecs.budget}
                  onChange={handleInputChange}
                  className="w-full accent-tassar-earth h-2 bg-tassar-raw/50 cursor-pointer"
                />
                <span className="text-[11px] text-neutral-600 mt-2">
                  Final quote depends on silk weight, zari work, and weaving hours.
                </span>
              </div>

              <div className="flex flex-col justify-center">
                <label className="text-xs font-bold uppercase tracking-wider text-tassar-earth mb-2 flex items-center gap-1.5">
                  <FiCalendar className="text-tassar-deepGold" /> Needed Delivery Date
                </label>
                <input
                  type="date"
                  name="timeline"
                  value={designSpecs.timeline}
                  onChange={handleInputChange}
                  className="w-full min-h-[44px] bg-white border border-tassar-raw/60 p-2.5 text-sm text-tassar-earth outline-none focus:border-tassar-earth"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-tassar-earth mb-2">
                Motif Reference Sketch or Photo (Optional)
              </label>

              {previewDataUrl ? (
                <div className="border border-tassar-raw/60 bg-tassar-cream/25 p-4 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={previewDataUrl}
                      alt="Reference sketch preview"
                      className="w-16 h-16 object-cover border border-tassar-raw/50 bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-mono font-bold text-neutral-900 truncate">
                        {attachedFileName}
                      </p>
                      <p className="text-[11px] text-emerald-700 font-medium mt-0.5">
                        Compressed & ready for cluster review
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewDataUrl('');
                      setAttachedFileName('');
                    }}
                    aria-label="Remove attached sketch"
                    className="min-w-[44px] min-h-[44px] flex items-center justify-center text-neutral-600 hover:text-tassar-madderRed"
                  >
                    <FiX />
                  </button>
                </div>
              ) : (
                <div className="w-full bg-tassar-cream/20 border-2 border-dashed border-tassar-raw/60 p-6 flex flex-col items-center justify-center text-center relative hover:border-tassar-earth hover:bg-white transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                    disabled={isSubmitting}
                  />
                  <div className="p-3 rounded-full bg-white text-tassar-deepGold text-2xl mb-2 border border-tassar-raw/40">
                    <FiUploadCloud />
                  </div>
                  <p className="text-sm text-tassar-earth font-semibold">
                    Tap to attach a drawing or inspiration photo
                  </p>
                  <p className="text-[11px] text-neutral-600 mt-0.5 font-mono">
                    PNG or JPG — automatically compressed for fast upload
                  </p>
                </div>
              )}
            </div>

            {formError && (
              <p className="text-xs font-semibold text-tassar-madderRed">{formError}</p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full min-h-[48px] bg-tassar-earth text-tassar-cream py-4 text-xs font-bold tracking-widest uppercase hover:bg-tassar-madderRed transition-colors disabled:bg-neutral-400"
            >
              {isSubmitting ? 'Registering Proposal...' : 'Submit Custom Design Proposal'}
            </button>
          </form>
        </div>
      ) : (
        <div className="bg-white border border-tassar-raw/50 p-6 sm:p-10 text-left max-w-2xl mx-auto space-y-6">
          <div className="flex items-center gap-3 border-b border-tassar-raw/30 pb-5">
            <div className="w-12 h-12 rounded-full bg-tassar-earth text-tassar-cream flex items-center justify-center text-xl shrink-0">
              <FiCheck />
            </div>
            <div>
              <span className="text-xs uppercase tracking-widest text-tassar-madderRed font-bold block">
                Proposal Logged
              </span>
              <h2 className="font-display text-2xl md:text-3xl text-neutral-900 font-bold">
                Request #{submittedRequest.requestCode}
              </h2>
            </div>
          </div>

          <p className="text-sm text-neutral-700 leading-relaxed">
            Your custom weave specifications have been saved directly into our cluster design queue. Our coordinator will review warp parameters and contact you at{' '}
            <strong className="font-mono">{submittedRequest.customerPhone}</strong>.
          </p>

          <div className="bg-tassar-cream/40 border border-tassar-raw/40 p-4 space-y-2 text-xs">
            <p>
              <strong className="uppercase tracking-wider text-neutral-600">Colors:</strong>{' '}
              {submittedRequest.colors}
            </p>
            <p>
              <strong className="uppercase tracking-wider text-neutral-600">Budget:</strong>{' '}
              <span className="font-mono tabular-nums font-bold">
                ₹{submittedRequest.budget.toLocaleString('en-IN')}
              </span>
            </p>
            <p>
              <strong className="uppercase tracking-wider text-neutral-600">Target Date:</strong>{' '}
              {submittedRequest.deliveryDate}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <a
              href={`https://wa.me/${ADMIN_WHATSAPP_NUMBER}?text=${encodeURIComponent(
                buildWhatsAppProposalText(submittedRequest),
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-h-[44px] bg-tassar-earth text-tassar-cream py-3.5 px-5 text-xs font-bold tracking-widest uppercase hover:bg-tassar-madderRed transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <FiMessageSquare />
              <span>Share on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(buildWhatsAppProposalText(submittedRequest));
                  showToast('Proposal summary copied', 'success');
                } catch {
                  showToast('Unable to copy automatically', 'info');
                }
              }}
              className="min-h-[44px] py-3.5 px-5 border border-tassar-raw text-tassar-earth text-xs font-bold tracking-widest uppercase hover:border-tassar-earth transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              <FiCopy />
              <span>Copy Summary</span>
            </button>
          </div>

          <div className="pt-4 border-t border-tassar-raw/25 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={resetForm}
              className="min-h-[44px] text-xs font-bold tracking-widest uppercase text-tassar-earth hover:text-tassar-madderRed transition-colors"
            >
              Submit Another Proposal
            </button>
            <Link
              to={user ? '/account' : '/shop'}
              className="min-h-[44px] inline-flex items-center text-xs font-bold tracking-widest uppercase text-tassar-madderRed hover:text-tassar-earth transition-colors"
            >
              {user ? 'View in My Account' : 'Browse Ready Collection'}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
