import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const service = vi.hoisted(() => ({
  list: vi.fn(),
  verify: vi.fn(),
  verifyDetails: vi.fn(),
  generate: vi.fn(),
}));
const downloadPdfMock = vi.hoisted(() => vi.fn());
const workspace = vi.hoisted(() => ({
  courses: [{ id: '1', title: 'Web course' }],
  studentId: '1',
  name: 'Emma Thompson',
  enrolled: [] as string[],
  progress: () => 100,
  scores: {} as Record<string, number>,
}));

vi.mock('@/services/api', () => ({
  certificateService: service,
  apiError: () => 'Service unavailable',
}));
vi.mock('@/lib/certificate-pdf', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/certificate-pdf')>();
  return {
    ...actual,
    downloadCertificatePdf: downloadPdfMock,
  };
});
vi.mock('@/context/demo', () => ({ useDemo: () => workspace }));
vi.mock('@/components/learnova/common', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PublicLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Page: ({ children }: { children: React.ReactNode }) => <main>{children}</main>,
  Heading: ({ title }: { title: string }) => <h1>{title}</h1>,
  Logo: () => <span>learnova.</span>,
  metadata: () => ({}),
}));
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => () => ({}),
  Link: ({ children }: { children: React.ReactNode }) => <a>{children}</a>,
}));

import { Certificates } from '@/routes/certificates';
import { VerifyCertificatePage } from '@/routes/verify-certificate';

beforeEach(() => {
  vi.resetAllMocks();
  workspace.enrolled = [];
  workspace.scores = {};
});

describe('Certificates page', () => {
  it('shows loading then the empty state', async () => {
    service.list.mockResolvedValue([]);
    render(<Certificates />);
    expect(screen.getByText(/Loading certificates/)).toBeTruthy();
    expect(await screen.findByText('No certificates yet')).toBeTruthy();
  });

  it('shows an error and retries', async () => {
    service.list.mockRejectedValueOnce(Error('offline')).mockResolvedValueOnce([]);
    render(<Certificates />);
    expect(await screen.findByText('Service unavailable')).toBeTruthy();
    fireEvent.click(screen.getByText('Retry'));
    expect(await screen.findByText('No certificates yet')).toBeTruthy();
  });

  it('displays returned certificates, opens preview modal, downloads PDF, and verifies codes', async () => {
    service.list.mockResolvedValue([
      {
        id: '1',
        studentId: '1',
        studentName: 'Emma Thompson',
        courseId: '1',
        courseTitle: 'Web course',
        code: 'test-code',
        issuedAt: '2026-01-01T00:00:00Z',
        status: 'VALID',
      },
    ]);
    service.verifyDetails.mockResolvedValue({
      valid: true,
      status: 'VALID',
      certificate: {
        id: '1',
        code: 'test-code',
        issuedAt: '2026-01-01T00:00:00Z',
        status: 'VALID',
        studentName: 'Emma Thompson',
        courseTitle: 'Web course',
      },
    });

    render(<Certificates />);
    expect(await screen.findByText('Web course')).toBeTruthy();
    expect(screen.getAllByText('Emma Thompson').length).toBeGreaterThan(0);

    // Open View Certificate modal
    fireEvent.click(screen.getByRole('button', { name: /View Certificate/i }));
    expect(await screen.findByText('CERTIFICATE OF COMPLETION')).toBeTruthy();

    // Download PDF from card/modal
    const pdfButtons = screen.getAllByRole('button', { name: /Download Certificate PDF/i });
    fireEvent.click(pdfButtons[0]!);
    expect(downloadPdfMock).toHaveBeenCalledTimes(1);

    // Close modal before interacting with background verifier
    fireEvent.click(screen.getByRole('button', { name: /Close/i }));

    // Verify valid code
    fireEvent.change(screen.getByLabelText('Certificate code'), { target: { value: 'test-code' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    await waitFor(() => expect(screen.getByText('Certificate verified successfully.')).toBeTruthy());
    expect(service.verifyDetails).toHaveBeenCalledWith('test-code');
  });

  it('handles not found, revoked, and empty code validation', async () => {
    service.list.mockResolvedValue([]);
    render(<Certificates />);
    await screen.findByText('No certificates yet');

    // Empty code validation
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(await screen.findByText('Please enter a certificate verification code.')).toBeTruthy();
    expect(service.verifyDetails).not.toHaveBeenCalled();

    // Not found
    service.verifyDetails.mockResolvedValueOnce({ valid: false, status: 'NOT_FOUND' });
    fireEvent.change(screen.getByLabelText('Certificate code'), { target: { value: 'missing-code' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(await screen.findByText('Certificate not found.')).toBeTruthy();

    // Revoked
    service.verifyDetails.mockResolvedValueOnce({ valid: false, status: 'REVOKED' });
    fireEvent.change(screen.getByLabelText('Certificate code'), { target: { value: 'revoked-code' } });
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(await screen.findByText('Certificate invalid or revoked.')).toBeTruthy();
  });

  it('requests a certificate for an eligible course', async () => {
    workspace.enrolled = ['1'];
    workspace.scores = { '1': 90 };
    service.list
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([
        {
          id: '2',
          studentId: '1',
          studentName: 'Emma Thompson',
          courseId: '1',
          courseTitle: 'Web course',
          code: 'code',
          issuedAt: '2026-01-01',
          status: 'VALID',
        },
      ]);
    service.generate.mockResolvedValue({});
    render(<Certificates />);
    fireEvent.click(await screen.findByRole('button', { name: 'Request certificate' }));
    await waitFor(() => expect(service.generate).toHaveBeenCalledWith('1'));
    expect(await screen.findByText('Web course')).toBeTruthy();
  });
});

describe('Public VerifyCertificate page', () => {
  it('verifies a certificate publicly without student login', async () => {
    service.verifyDetails.mockResolvedValue({
      valid: true,
      status: 'VALID',
      certificate: {
        id: '1',
        code: 'public-code-123',
        issuedAt: '2026-02-01T00:00:00Z',
        status: 'VALID',
        studentName: 'Emma Thompson',
        courseTitle: 'SOA Architecture',
      },
    });
    render(<VerifyCertificatePage />);
    expect(screen.getByText('Verify a Certificate')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Certificate code'), {
      target: { value: 'public-code-123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    expect(await screen.findByText('Certificate verified successfully.')).toBeTruthy();
    expect(screen.getByText('SOA Architecture')).toBeTruthy();
  });
});
