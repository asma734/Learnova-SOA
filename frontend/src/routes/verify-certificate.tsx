import { createFileRoute } from '@tanstack/react-router';
import { Award, ShieldCheck } from 'lucide-react';
import { PublicLayout, Page, Logo, metadata } from '@/components/learnova/common';
import { CertificateVerifier } from '@/components/learnova/certificate-viewer';

export const Route = createFileRoute('/verify-certificate')({
  head: () =>
    metadata(
      'Verify a Certificate',
      'Verify the authenticity of a Learnova certificate using its unique verification code.',
    ),
  component: VerifyCertificatePage,
});

export function VerifyCertificatePage() {
  const initialCode =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('code') ?? ''
      : '';

  return (
    <PublicLayout>
      <Page className="container py-12 sm:py-16">
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex justify-center">
              <Logo />
            </div>
            <div className="inline-flex items-center gap-2 rounded-full bg-violet-100 px-3 py-1 text-xs font-semibold text-violet-800">
              <ShieldCheck size={14} /> Official Credential Verification
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Verify a Certificate
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
              Employers, recruiters, and institutions can verify the authenticity and current status
              of any Learnova certificate by entering its unique verification code below.
            </p>
          </div>

          <div className="panel p-6 sm:p-8 shadow-sm border border-violet-200/70 space-y-5">
            <div className="flex items-center gap-2.5 text-sm font-medium text-muted-foreground border-b pb-3">
              <Award size={18} className="text-violet-600" />
              <span>Real-time verification against the Learnova certificate registry</span>
            </div>

            <CertificateVerifier initialCode={initialCode} />
          </div>
        </div>
      </Page>
    </PublicLayout>
  );
}
