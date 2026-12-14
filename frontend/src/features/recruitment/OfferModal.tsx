import React, { useState } from 'react';
import { Printer, X } from 'lucide-react';
import type { CandidateApplication, OfferLetter, OfferStatus } from '@/types/hr';

interface OfferModalProps {
  application: CandidateApplication;
  existingOffer?: OfferLetter;
  isSaving: boolean;
  onSave: (payload: {
    offered_ctc_annual: number;
    joining_date: string;
    terms_notes?: string;
    status: OfferStatus;
  }) => void;
  onClose: () => void;
}

export const OfferModal: React.FC<OfferModalProps> = ({
  application,
  existingOffer,
  isSaving,
  onSave,
  onClose,
}) => {
  const [ctc, setCtc] = useState(
    existingOffer ? String(existingOffer.offered_ctc_annual) : '1500000'
  );
  const [joiningDate, setJoiningDate] = useState(
    existingOffer ? existingOffer.joining_date : '2027-01-15'
  );
  const [termsNotes, setTermsNotes] = useState(
    existingOffer?.terms_notes ||
      'Standard full-time engagement with statutory PF/ESI/PT benefits and 3-month probation.'
  );
  const [status, setStatus] = useState<OfferStatus>(
    existingOffer ? existingOffer.status : 'SENT'
  );

  return (
    <div
      className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="offerModalTitle"
    >
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-xl space-y-5">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-600">
              Sprout Workforce Solutions — Employment Offer
            </p>
            <h3
              id="offerModalTitle"
              className="text-xl font-extrabold text-slate-900 mt-1"
            >
              {application.full_name}
            </h3>
            <p className="text-sm text-slate-500">{application.email}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close offer dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSave({
              offered_ctc_annual: Number(ctc),
              joining_date: joiningDate,
              terms_notes: termsNotes || undefined,
              status,
            });
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Annual CTC (INR)
              </label>
              <input
                type="number"
                required
                min={1}
                value={ctc}
                onChange={(e) => setCtc(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Proposed Joining Date
              </label>
              <input
                type="date"
                required
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Offer Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as OfferStatus)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="SENT">SENT (Moves candidate to OFFER)</option>
              <option value="ACCEPTED">ACCEPTED (Moves candidate to HIRED)</option>
              <option value="DECLINED">DECLINED</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1">
              Offer Terms &amp; Compensation Notes
            </label>
            <textarea
              rows={3}
              value={termsNotes}
              onChange={(e) => setTermsNotes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-xs text-slate-600 space-y-1">
            <div className="font-bold text-slate-800">Offer Preview</div>
            <div>
              Candidate: <strong>{application.full_name}</strong> ({application.current_city})
            </div>
            <div>
              Annual Compensation:{' '}
              <strong>₹{Number(ctc || 0).toLocaleString('en-IN')}</strong>
            </div>
            <div>
              Target Joining Date: <strong>{joiningDate}</strong>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="w-4 h-4" />
              <span>Print Offer</span>
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-2 text-sm font-semibold bg-brand-500 text-white rounded-lg hover:bg-brand-600 disabled:opacity-50"
              >
                {isSaving ? 'Saving...' : 'Save Offer Letter'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
