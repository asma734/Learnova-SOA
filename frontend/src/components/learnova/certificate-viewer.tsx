import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  Download,
  LoaderCircle,
  Printer,
  Search,
  SearchX,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import {
  apiError,
  certificateService,
  type CertificateVerificationResult,
} from '@/services/api';
import {
  downloadCertificatePdf,
  formatCertificateDate,
  type PrintableCertificateData,
} from '@/lib/certificate-pdf';

const CODE_PATTERN = /^[A-Za-z0-9-]{4,64}$/;

export function CertificateStatusBadge({ status }: { status?: string | undefined }) {
  const normalized = (status || 'VALID').toUpperCase();
  const isValid = normalized === 'VALID';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold tracking-wide ${
        isValid
          ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
          : 'bg-rose-100 text-rose-800 border border-rose-200'
      }`}
    >
      {isValid ? <ShieldCheck size={13} /> : <ShieldAlert size={13} />}
      {normalized}
    </span>
  );
}

export function CopyCodeButton({ code, className = '' }: { code: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className={`inline-flex items-center gap-1.5 rounded-md border border-border bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted ${className}`}
      aria-label={`Copy code ${code}`}
    >
      {copied ? (
        <>
          <Check size={13} className="text-emerald-600" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy size={13} />
          <span>Copy code</span>
        </>
      )}
    </button>
  );
}

export function CertificatePreviewModal({
  certificate,
  open,
  onClose,
}: {
  certificate: PrintableCertificateData | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!certificate) return null;

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-4xl w-[95vw] p-4 sm:p-6 overflow-y-auto max-h-[92vh]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 pr-8">
          <div>
            <DialogTitle className="text-lg font-semibold">Official Certificate Preview</DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Formatted for A4 landscape printing and PDF download.
            </DialogDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <CopyCodeButton code={certificate.code} />
            <button
              type="button"
              onClick={() => window.print()}
              className="btn outline small"
            >
              <Printer size={15} /> Print
            </button>
            <button
              type="button"
              onClick={() => downloadCertificatePdf(certificate)}
              className="btn primary small"
            >
              <Download size={15} /> Download Certificate PDF
            </button>
          </div>
        </div>

        {/* Printable A4 Landscape Certificate Canvas */}
        <div
          id="printable-certificate"
          className="certificate-print-sheet relative mx-auto w-full aspect-[297/210] rounded-xl border-4 border-indigo-950 bg-gradient-to-br from-white via-violet-50/40 to-amber-50/30 p-5 sm:p-8 shadow-inner flex flex-col justify-between text-center select-text"
        >
          <div className="pointer-events-none absolute inset-2.5 rounded-lg border border-violet-500/40" />

          {/* Header: Learnova Logo */}
          <div className="relative z-10 flex flex-col items-center gap-1 pt-1">
            <div className="inline-flex items-center gap-2 text-indigo-950 font-bold text-xl tracking-tight">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600 text-white shadow-sm">
                <BookOpen size={17} />
              </span>
              <span>
                learnova<span className="text-violet-600">.</span>
              </span>
            </div>
            <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-muted-foreground">
              Online Learning Platform · Official Credential
            </span>
          </div>

          {/* Center Body */}
          <div className="relative z-10 my-auto flex flex-col items-center px-2 sm:px-6">
            <h2 className="font-serif text-xl sm:text-3xl font-bold tracking-wider text-indigo-950">
              CERTIFICATE OF COMPLETION
            </h2>
            <div className="my-2.5 h-0.5 w-24 bg-amber-500/80 rounded-full" />

            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              This is to officially certify that
            </p>
            <p className="mt-1.5 font-serif text-2xl sm:text-4xl font-bold text-gray-900 border-b border-gray-300/80 pb-1.5 px-6">
              {certificate.studentName}
            </p>
            <p className="mt-2.5 text-xs sm:text-sm text-muted-foreground max-w-xl">
              has successfully completed all lessons and passed the final assessment for the course
            </p>
            <p className="mt-1.5 text-base sm:text-xl font-bold text-violet-800 max-w-2xl">
              {certificate.courseTitle}
            </p>
            <p className="mt-2 text-[11px] sm:text-xs italic text-muted-foreground max-w-lg">
              Awarded in recognition of demonstrated knowledge and academic achievement on Learnova.
            </p>
          </div>

          {/* Metadata & Signature Footer */}
          <div className="relative z-10 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 rounded-lg border border-violet-200/80 bg-violet-50/70 px-3 py-2 text-left">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Issue Date
                </span>
                <span className="text-xs font-semibold text-indigo-950">
                  {formatCertificateDate(certificate.issuedAt)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Certificate ID
                </span>
                <span className="text-xs font-semibold text-indigo-950">#{certificate.id}</span>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Verification Code
                </span>
                <span className="font-mono text-[11px] font-semibold text-indigo-950 break-all">
                  {certificate.code}
                </span>
              </div>
              <div className="sm:text-right">
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-0.5">
                  Status
                </span>
                <CertificateStatusBadge status={certificate.status} />
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4 px-2 pt-1">
              <div className="text-left">
                <p className="font-serif italic text-sm font-semibold text-indigo-950 border-b border-gray-400 pb-0.5 pr-6">
                  Learnova Academic Board
                </p>
                <span className="text-[10px] text-muted-foreground">
                  Authorized Official Signature
                </span>
              </div>
              <div className="flex items-center gap-2 text-right">
                <div className="text-[10px] text-muted-foreground">
                  <span className="block">Official Verified Credential</span>
                  <span className="font-medium text-violet-700">learnova. · /verify-certificate</span>
                </div>
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-amber-500/70 bg-amber-50 text-amber-700">
                  <Award size={18} />
                </span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function CertificateVerifier({ initialCode = '' }: { initialCode?: string }) {
  const [code, setCode] = useState(initialCode);
  const [checking, setChecking] = useState(false);
  const [validationError, setValidationError] = useState('');
  const [serverError, setServerError] = useState('');
  const [result, setResult] = useState<CertificateVerificationResult | null>(null);

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
    }
  }, [initialCode]);

  const handleVerify = async (rawCode = code) => {
    const trimmed = rawCode.trim();
    setValidationError('');
    setServerError('');
    setResult(null);

    if (!trimmed) {
      setValidationError('Please enter a certificate verification code.');
      return;
    }
    if (!CODE_PATTERN.test(trimmed)) {
      setValidationError(
        'Invalid code format. Verification codes contain 4 to 64 letters, numbers, or hyphens.',
      );
      return;
    }

    setChecking(true);
    try {
      const response = await certificateService.verifyDetails(trimmed);
      setResult(response);
    } catch (reason) {
      setServerError(apiError(reason));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="space-y-4">
      <form
        className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void handleVerify();
        }}
        noValidate
      >
        <label className="flex-1 block text-sm font-medium text-foreground">
          Certificate code
          <input
            type="text"
            value={code}
            onChange={(event) => {
              setCode(event.target.value);
              setValidationError('');
              setServerError('');
              setResult(null);
            }}
            placeholder="e.g. 550e8400-e29b-41d4-a716-446655440000"
            className="mt-1.5 w-full rounded-lg border border-input bg-background px-3.5 py-2.5 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-violet-500"
            aria-label="Certificate code"
          />
        </label>
        <div className="flex items-center gap-2">
          {code.trim() && <CopyCodeButton code={code.trim()} className="py-2.5 px-3" />}
          <button
            type="submit"
            className="btn primary"
            disabled={checking}
          >
            {checking ? (
              <>
                <LoaderCircle size={16} className="spin" /> Checking…
              </>
            ) : (
              <>
                <Search size={16} /> Verify
              </>
            )}
          </button>
        </div>
      </form>

      {validationError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {validationError}
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-sm text-rose-900"
        >
          {serverError}
        </div>
      )}

      {result && result.valid && result.status === 'VALID' && (
        <div
          role="status"
          className="rounded-xl border border-emerald-300 dark:border-emerald-700/60 bg-emerald-50/80 dark:bg-emerald-950/40 p-5 text-emerald-950 dark:text-emerald-100 shadow-sm space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="text-emerald-600 dark:text-emerald-400 shrink-0" size={22} />
              <h4 className="font-semibold text-base">Certificate verified successfully.</h4>
            </div>
            <CertificateStatusBadge status={result.status} />
          </div>

          {result.certificate && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-emerald-200 dark:border-emerald-800/60 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-300 font-medium">
                  Student
                </dt>
                <dd className="font-semibold mt-0.5">
                  {result.certificate.studentName || 'Verified Learnova Student'}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-300 font-medium">
                  Course
                </dt>
                <dd className="font-semibold mt-0.5">
                  {result.certificate.courseTitle || 'Completed Training'}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-300 font-medium">
                  Issue Date
                </dt>
                <dd className="font-medium mt-0.5">
                  {formatCertificateDate(result.certificate.issuedAt)}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wide text-emerald-700 dark:text-emerald-300 font-medium">
                  Certificate Code
                </dt>
                <dd className="font-mono text-xs mt-0.5 break-all flex items-center gap-2">
                  <span>{result.certificate.code}</span>
                </dd>
              </div>
            </dl>
          )}
        </div>
      )}

      {result && result.status === 'NOT_FOUND' && (
        <div
          role="status"
          className="rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/40 p-5 text-amber-950 dark:text-amber-100 space-y-1.5"
        >
          <div className="flex items-center gap-2.5">
            <SearchX className="text-amber-600 dark:text-amber-400 shrink-0" size={22} />
            <h4 className="font-semibold text-base">Certificate not found.</h4>
          </div>
          <p className="text-sm text-amber-900 dark:text-amber-200">
            The verification code does not match any certificate registered in the Learnova database.
          </p>
        </div>
      )}

      {result && !result.valid && result.status !== 'NOT_FOUND' && (
        <div
          role="status"
          className="rounded-xl border border-rose-300 dark:border-rose-700/60 bg-rose-50/80 dark:bg-rose-950/40 p-5 text-rose-950 dark:text-rose-100 space-y-2"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <ShieldAlert className="text-rose-600 dark:text-rose-400 shrink-0" size={22} />
              <h4 className="font-semibold text-base">Certificate invalid or revoked.</h4>
            </div>
            <CertificateStatusBadge status={result.status} />
          </div>
          <p className="text-sm text-rose-900 dark:text-rose-200">
            This certificate is no longer valid and cannot be used as an active credential.
          </p>
        </div>
      )}
    </div>
  );
}
