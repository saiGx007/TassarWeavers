import { useId, useState, type FormEvent } from 'react';
import { FiBriefcase, FiHome, FiMapPin } from 'react-icons/fi';
import {
  ADDRESS_TYPES,
  INDIAN_STATES,
  type AddressType,
  type ShippingDetails,
} from '../types/domain';

interface AddressFormProps {
  initialValue?: Partial<ShippingDetails>;
  defaultIsDefault?: boolean;
  showDefaultToggle?: boolean;
  showSaveToggle?: boolean;
  submitLabel: string;
  submitting?: boolean;
  onCancel?: () => void;
  onSubmit: (details: ShippingDetails, options: { saveToBook: boolean; isDefault: boolean }) => void | Promise<void>;
}

const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export default function AddressForm({
  initialValue,
  defaultIsDefault = false,
  showDefaultToggle = false,
  showSaveToggle = false,
  submitLabel,
  submitting = false,
  onCancel,
  onSubmit,
}: AddressFormProps) {
  const uid = useId();
  const [recipientName, setRecipientName] = useState(initialValue?.recipientName ?? '');
  const [phone, setPhone] = useState(initialValue?.phone ?? '');
  const [alternatePhone, setAlternatePhone] = useState(initialValue?.alternatePhone ?? '');
  const [houseNo, setHouseNo] = useState(initialValue?.houseNo ?? '');
  const [streetArea, setStreetArea] = useState(initialValue?.streetArea ?? '');
  const [landmark, setLandmark] = useState(initialValue?.landmark ?? '');
  const [city, setCity] = useState(initialValue?.city ?? '');
  const [state, setState] = useState(initialValue?.state ?? 'Telangana');
  const [pincode, setPincode] = useState(initialValue?.pincode ?? '');
  const [addressType, setAddressType] = useState<AddressType>(initialValue?.addressType ?? 'Home');
  const [deliveryNotes, setDeliveryNotes] = useState(initialValue?.deliveryNotes ?? '');
  const [saveToBook, setSaveToBook] = useState(true);
  const [isDefault, setIsDefault] = useState(defaultIsDefault);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const cleanName = recipientName.trim();
    const cleanPhone = phone.trim();
    const cleanHouse = houseNo.trim();
    const cleanStreet = streetArea.trim();
    const cleanCity = city.trim();
    const cleanState = state.trim();
    const cleanPin = pincode.replace(/\D/g, '').slice(0, 6);

    if (cleanName.length < 2) {
      setError('Please enter the recipient’s full name.');
      return;
    }
    if (cleanPhone.replace(/\D/g, '').length < 7) {
      setError('Please enter a valid primary mobile number.');
      return;
    }
    if (cleanHouse.length < 1) {
      setError('Please enter Flat, House, or Door number / Building name.');
      return;
    }
    if (cleanStreet.length < 2) {
      setError('Please enter Street, Colony, Locality, or Village.');
      return;
    }
    if (cleanCity.length < 2) {
      setError('Please enter your City, Town, or Mandal.');
      return;
    }
    if (!cleanState) {
      setError('Please select a State or Union Territory.');
      return;
    }
    if (!PINCODE_REGEX.test(cleanPin)) {
      setError('Please enter a valid 6-digit Indian PIN code.');
      return;
    }

    setError(null);
    void onSubmit(
      {
        recipientName: cleanName,
        phone: cleanPhone,
        alternatePhone: alternatePhone.trim() || undefined,
        houseNo: cleanHouse,
        streetArea: cleanStreet,
        landmark: landmark.trim() || undefined,
        city: cleanCity,
        state: cleanState,
        pincode: cleanPin,
        addressType,
        deliveryNotes: deliveryNotes.trim() || undefined,
      },
      { saveToBook, isDefault },
    );
  };

  const getTypeIcon = (type: AddressType) => {
    if (type === 'Work') return <FiBriefcase className="text-sm shrink-0" aria-hidden="true" />;
    if (type === 'Other') return <FiMapPin className="text-sm shrink-0" aria-hidden="true" />;
    return <FiHome className="text-sm shrink-0" aria-hidden="true" />;
  };

  const inputClass =
    'w-full min-h-[44px] bg-tassar-cream/30 border border-tassar-raw/70 px-3 py-2.5 text-sm text-neutral-900 outline-none focus:bg-white focus:border-tassar-earth focus-visible:ring-2 focus-visible:ring-tassar-earth/20 transition-colors';
  const labelClass = 'block text-[11px] font-bold uppercase tracking-wider text-neutral-700 mb-1';

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-left" noValidate>
      {/* Contact Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor={`${uid}-name`} className={labelClass}>
            Recipient Full Name *
          </label>
          <input
            id={`${uid}-name`}
            type="text"
            autoComplete="name"
            value={recipientName}
            onChange={(e) => {
              setRecipientName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="Full name"
            className={inputClass}
            required
          />
        </div>

        <div>
          <label htmlFor={`${uid}-phone`} className={labelClass}>
            Mobile Number *
          </label>
          <input
            id={`${uid}-phone`}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              if (error) setError(null);
            }}
            placeholder="+91 98765 43210"
            className={inputClass}
            required
          />
        </div>
      </div>

      {/* Alternate Phone & PIN Code */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor={`${uid}-alt-phone`} className={labelClass}>
            Alternate Phone (Optional)
          </label>
          <input
            id={`${uid}-alt-phone`}
            type="tel"
            inputMode="tel"
            value={alternatePhone}
            onChange={(e) => setAlternatePhone(e.target.value)}
            placeholder="Backup contact number"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor={`${uid}-pincode`} className={labelClass}>
            6-Digit PIN Code *
          </label>
          <input
            id={`${uid}-pincode`}
            type="text"
            inputMode="numeric"
            autoComplete="postal-code"
            maxLength={6}
            value={pincode}
            onChange={(e) => {
              setPincode(e.target.value.replace(/\D/g, '').slice(0, 6));
              if (error) setError(null);
            }}
            placeholder="e.g. 500001"
            className={`${inputClass} font-mono tabular-nums`}
            required
          />
        </div>
      </div>

      {/* Precise Street Location */}
      <div>
        <label htmlFor={`${uid}-house`} className={labelClass}>
          Flat, House / Door No., Building / Apartment *
        </label>
        <input
          id={`${uid}-house`}
          type="text"
          autoComplete="address-line1"
          value={houseNo}
          onChange={(e) => {
            setHouseNo(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. H.No 4-2-118, Sri Sai Residency, Flat 302"
          className={inputClass}
          required
        />
      </div>

      <div>
        <label htmlFor={`${uid}-street`} className={labelClass}>
          Street, Colony, Locality / Village *
        </label>
        <input
          id={`${uid}-street`}
          type="text"
          autoComplete="address-line2"
          value={streetArea}
          onChange={(e) => {
            setStreetArea(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. Srinagar Colony, Road No. 5"
          className={inputClass}
          required
        />
      </div>

      <div>
        <label htmlFor={`${uid}-landmark`} className={labelClass}>
          Landmark (Optional)
        </label>
        <input
          id={`${uid}-landmark`}
          type="text"
          value={landmark}
          onChange={(e) => setLandmark(e.target.value)}
          placeholder="e.g. Near Shiva Temple / Opposite Bus Stand"
          className={inputClass}
        />
      </div>

      {/* City & State */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label htmlFor={`${uid}-city`} className={labelClass}>
            City / Town / Mandal *
          </label>
          <input
            id={`${uid}-city`}
            type="text"
            autoComplete="address-level2"
            value={city}
            onChange={(e) => {
              setCity(e.target.value);
              if (error) setError(null);
            }}
            placeholder="e.g. Hyderabad / Warangal"
            className={inputClass}
            required
          />
        </div>

        <div>
          <label htmlFor={`${uid}-state`} className={labelClass}>
            State / Union Territory *
          </label>
          <select
            id={`${uid}-state`}
            autoComplete="address-level1"
            value={state}
            onChange={(e) => setState(e.target.value)}
            className={`${inputClass} cursor-pointer`}
            required
          >
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Delivery Instructions */}
      <div>
        <label htmlFor={`${uid}-notes`} className={labelClass}>
          Delivery Instructions (Optional)
        </label>
        <input
          id={`${uid}-notes`}
          type="text"
          maxLength={240}
          value={deliveryNotes}
          onChange={(e) => setDeliveryNotes(e.target.value)}
          placeholder="e.g. Call before arriving, leave at watchman cabin"
          className={inputClass}
        />
      </div>

      {/* Address Type Segmented Control */}
      <div>
        <span className={labelClass}>Address Type</span>
        <div className="grid grid-cols-3 gap-2" role="group" aria-label="Address type">
          {ADDRESS_TYPES.map((type) => {
            const active = addressType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => setAddressType(type)}
                aria-pressed={active}
                className={`min-h-[44px] px-3 py-2 text-xs font-bold uppercase tracking-wider border transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap focus-visible:ring-2 focus-visible:ring-tassar-earth focus-visible:outline-none ${
                  active
                    ? 'bg-tassar-earth text-tassar-cream border-tassar-earth'
                    : 'bg-white text-neutral-700 border-tassar-raw/70 hover:border-tassar-earth'
                }`}
              >
                {getTypeIcon(type)}
                <span>{type}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Save & Default Options */}
      {(showSaveToggle || showDefaultToggle) && (
        <div className="space-y-2 pt-1">
          {showSaveToggle && (
            <label className="flex items-center gap-2.5 text-xs font-medium text-neutral-800 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={saveToBook}
                onChange={(e) => setSaveToBook(e.target.checked)}
                className="w-4 h-4 accent-tassar-earth"
              />
              <span>Save this address to my account for faster checkout</span>
            </label>
          )}
          {showDefaultToggle && (!showSaveToggle || saveToBook) && (
            <label className="flex items-center gap-2.5 text-xs font-medium text-neutral-800 cursor-pointer min-h-[36px]">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 accent-tassar-earth"
              />
              <span>Set as my default delivery address</span>
            </label>
          )}
        </div>
      )}

      {error && (
        <p role="alert" className="text-xs font-semibold text-tassar-madderRed">
          {error}
        </p>
      )}

      <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="flex-1 min-h-[48px] bg-tassar-earth text-tassar-cream py-3 px-5 text-xs font-bold uppercase tracking-widest hover:bg-tassar-madderRed transition-colors disabled:bg-neutral-400 focus-visible:ring-2 focus-visible:ring-tassar-earth focus-visible:outline-none"
        >
          {submitting ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] px-5 py-3 border border-tassar-raw bg-white text-neutral-800 text-xs font-bold uppercase tracking-widest hover:border-tassar-earth transition-colors focus-visible:ring-2 focus-visible:ring-tassar-earth focus-visible:outline-none"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}
