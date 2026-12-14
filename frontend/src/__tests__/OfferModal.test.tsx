import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { OfferModal } from '@/features/recruitment/OfferModal';
import type { CandidateApplication } from '@/types/hr';

const sampleApp: CandidateApplication = {
  id: 'app-1',
  job_id: 'job-1',
  full_name: 'Priya Candidate',
  email: 'priya@example.com',
  phone: '+91-90000-11111',
  current_city: 'Bengaluru',
  resume_url: null,
  resume_filename: null,
  cover_note: null,
  stage: 'INTERVIEW',
  recruiter_notes: null,
  created_at: '2026-12-14T00:00:00Z',
  updated_at: '2026-12-14T00:00:00Z',
};

describe('OfferModal', () => {
  it('submits employment offer details and prints preview cleanly', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onClose = vi.fn();
    const printSpy = vi.spyOn(window, 'print').mockImplementation(() => {});

    render(
      <OfferModal
        application={sampleApp}
        isSaving={false}
        onSave={onSave}
        onClose={onClose}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Priya Candidate' })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /print offer/i }));
    expect(printSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: /save offer letter/i }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        offered_ctc_annual: 1500000,
        status: 'SENT',
      })
    );

    printSpy.mockRestore();
  });
});
