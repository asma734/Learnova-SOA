import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Award,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  Hash,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react';
import { DashboardLayout, Page, Heading, metadata } from '@/components/learnova/common';
import {
  CertificatePreviewModal,
  CertificateStatusBadge,
  CertificateVerifier,
  CopyCodeButton,
} from '@/components/learnova/certificate-viewer';
import {
  downloadCertificatePdf,
  formatCertificateDate,
  toPrintableCertificate,
  type PrintableCertificateData,
} from '@/lib/certificate-pdf';
import { useDemo } from '@/context/demo';
import { certificateService, apiError, type CertificateView } from '@/services/api';

export const Route = createFileRoute('/certificates')({
  head: () => metadata('Your certificates'),
  component: Certificates,
});

export function Certificates() {
  const { courses, studentId, name, enrolled, progress, scores } = useDemo();
  const [items, setItems] = useState<CertificateView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [issuing, setIssuing] = useState('');
  const [issueError, setIssueError] = useState('');
  const [previewCert, setPreviewCert] = useState<PrintableCertificateData | null>(null);

  const eligible = courses.filter(
    (course) =>
      enrolled.includes(course.id) &&
      progress(course) === 100 &&
      (scores[course.id] ?? 0) >= 70 &&
      !items.some((item) => item.courseId === course.id),
  );

  const issue = async (courseId: string) => {
    setIssuing(courseId);
    setIssueError('');
    try {
      await certificateService.generate(courseId);
      setAttempt((n) => n + 1);
    } catch (reason) {
      setIssueError(apiError(reason));
    } finally {
      setIssuing('');
    }
  };

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    setLoading(true);
    setError('');
    certificateService
      .list()
      .then((data) => {
        if (active) setItems(data);
      })
      .catch((reason) => {
        if (active) setError(apiError(reason));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt, studentId]);

  const resolvePrintable = (item: CertificateView): PrintableCertificateData => {
    const courseTitle = courses.find((c) => c.id === item.courseId)?.title;
    return toPrintableCertificate(item, name, courseTitle);
  };

  return (
    <DashboardLayout>
      <Page className="space-y-6">
        <Heading
          eyebrow="YOUR ACHIEVEMENTS"
          title="Your certificates"
          description="Manage, preview, download, and verify your official Learnova credentials."
          action={
            <Link to="/verify-certificate" className="btn outline small">
              <ShieldCheck size={15} /> Public verification portal <ExternalLink size={13} />
            </Link>
          }
        />

        {!loading && !error && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="panel flex items-center gap-3.5 py-4">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                <Award size={20} />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                  Issued Certificates
                </p>
                <p className="text-xl font-bold">{items.length}</p>
              </div>
            </div>
            <div className="panel flex items-center gap-3.5 py-4">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <ShieldCheck size={20} />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                  Active Credentials
                </p>
                <p className="text-xl font-bold">
                  {items.filter((c) => (c.status || 'VALID').toUpperCase() === 'VALID').length}
                </p>
              </div>
            </div>
            <div className="panel flex items-center gap-3.5 py-4">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <User size={20} />
              </span>
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">
                  Student Profile
                </p>
                <p className="text-base font-semibold truncate">{name || `Student #${studentId}`}</p>
              </div>
            </div>
          </div>
        )}

        {loading ? (
          <div className="panel service-state">
            <LoaderCircle className="spin" /> Loading certificates…
          </div>
        ) : error ? (
          <div className="panel service-state error-state">
            <p>{error}</p>
            <button className="btn outline small" onClick={() => setAttempt((n) => n + 1)}>
              <RefreshCw size={15} /> Retry
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="panel space-y-3">
            <h2>No certificates yet</h2>
            <p>Complete a course and pass its quiz to request a certificate.</p>
            <Link to="/my-learning" className="btn primary">
              My learning
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {items.map((item, idx) => {
              const printable = resolvePrintable(item);
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.05 }}
                  className="panel flex flex-col justify-between gap-4 border border-violet-200/70 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
                          <Award size={24} />
                        </span>
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wider text-violet-700">
                            Certificate #{printable.id}
                          </span>
                          <h2 className="text-lg font-bold leading-snug text-foreground">
                            {printable.courseTitle}
                          </h2>
                        </div>
                      </div>
                      <CertificateStatusBadge status={printable.status} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 rounded-lg bg-muted/40 p-3 text-sm">
                      <div className="flex items-center gap-2">
                        <User size={15} className="text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <span className="block text-[11px] uppercase tracking-wide text-muted-foreground">
                            Student
                          </span>
                          <span className="font-semibold truncate block">
                            {printable.studentName}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Calendar size={15} className="text-muted-foreground shrink-0" />
                        <div>
                          <span className="block text-[11px] uppercase tracking-wide text-muted-foreground">
                            Issued
                          </span>
                          <span className="font-medium">
                            {formatCertificateDate(printable.issuedAt)}
                          </span>
                        </div>
                      </div>

                      <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-border/60">
                        <div className="flex items-center gap-2 min-w-0">
                          <Hash size={14} className="text-muted-foreground shrink-0" />
                          <span className="font-mono text-xs text-muted-foreground break-all">
                            {printable.code}
                          </span>
                        </div>
                        <CopyCodeButton code={printable.code} />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-border/60">
                    <button
                      type="button"
                      className="btn outline small flex-1 sm:flex-none"
                      onClick={() => setPreviewCert(printable)}
                    >
                      <Eye size={15} /> View Certificate
                    </button>
                    <button
                      type="button"
                      className="btn primary small flex-1 sm:flex-none"
                      onClick={() => downloadCertificatePdf(printable)}
                    >
                      <Download size={15} /> Download Certificate PDF
                    </button>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {!loading && !error && eligible.length > 0 && (
          <section className="panel certificate-eligible space-y-3">
            <h2>Ready to issue</h2>
            <p>These courses have all lessons completed and a passing quiz score.</p>
            {issueError && (
              <p role="alert" className="error-state">
                {issueError}
              </p>
            )}
            {eligible.map((course) => (
              <div className="certificate-eligible-row" key={course.id}>
                <strong>{course.title}</strong>
                <button
                  className="btn primary small"
                  disabled={!!issuing}
                  onClick={() => void issue(course.id)}
                >
                  {issuing === course.id ? 'Issuing…' : 'Request certificate'}
                </button>
              </div>
            ))}
          </section>
        )}

        <section className="panel space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-lg font-semibold">Verify a certificate code</h3>
              <p className="text-sm text-muted-foreground">
                Check the authenticity and status of any Learnova certificate against the server database.
              </p>
            </div>
            <Link to="/verify-certificate" className="text-xs font-medium text-violet-700 hover:underline">
              Open public verification page →
            </Link>
          </div>
          <CertificateVerifier />
        </section>

        <CertificatePreviewModal
          certificate={previewCert}
          open={!!previewCert}
          onClose={() => setPreviewCert(null)}
        />
      </Page>
    </DashboardLayout>
  );
}
