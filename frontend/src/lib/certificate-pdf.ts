import { jsPDF } from 'jspdf';
import type { CertificateView } from '@/services/api';

export interface PrintableCertificateData {
  id: string;
  studentName: string;
  courseTitle: string;
  issuedAt: string;
  code: string;
  status?: string;
}

export function formatCertificateDate(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function toPrintableCertificate(
  cert: CertificateView,
  fallbackStudentName?: string,
  fallbackCourseTitle?: string,
): PrintableCertificateData {
  return {
    id: cert.id,
    studentName: cert.studentName?.trim() || fallbackStudentName?.trim() || `Student #${cert.studentId}`,
    courseTitle: cert.courseTitle?.trim() || fallbackCourseTitle?.trim() || `Course #${cert.courseId}`,
    issuedAt: cert.issuedAt,
    code: cert.code,
    status: cert.status || 'VALID',
  };
}

export function downloadCertificatePdf(data: PrintableCertificateData): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const width = 297;
  const height = 210;

  // Background paper tint
  doc.setFillColor(252, 251, 255);
  doc.rect(0, 0, width, height, 'F');

  // Outer frame
  doc.setDrawColor(49, 46, 129); // indigo-900
  doc.setLineWidth(1.6);
  doc.rect(10, 10, width - 20, height - 20);

  // Inner accent frame
  doc.setDrawColor(124, 58, 237); // violet-600
  doc.setLineWidth(0.5);
  doc.rect(14, 14, width - 28, height - 28);

  // Gold corner accents
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.8);
  const c = 18;
  doc.line(14, 14 + 10, 14 + 10, 14);
  doc.line(width - 14 - 10, 14, width - 14, 14 + 10);
  doc.line(14, height - 14 - 10, 14 + 10, height - 14);
  doc.line(width - 14 - 10, height - 14, width - 14, height - 14 - 10);
  void c;

  // Learnova Brand Mark
  doc.setFillColor(124, 58, 237);
  doc.roundedRect(121, 24, 9, 9, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('L', 124.2, 30.2);

  doc.setTextColor(30, 27, 75);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('learnova.', 133, 30.5);

  // Subtitle
  doc.setTextColor(107, 114, 128);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text('ONLINE LEARNING PLATFORM · OFFICIAL CREDENTIAL', width / 2, 39, { align: 'center' });

  // Main Title
  doc.setTextColor(30, 27, 75);
  doc.setFont('times', 'bold');
  doc.setFontSize(28);
  doc.text('CERTIFICATE OF COMPLETION', width / 2, 56, { align: 'center' });

  // Decorative divider
  doc.setDrawColor(217, 119, 6);
  doc.setLineWidth(0.7);
  doc.line(width / 2 - 38, 61, width / 2 + 38, 61);

  // Attestation intro
  doc.setTextColor(75, 85, 99);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('This is to officially certify that', width / 2, 74, { align: 'center' });

  // Student Full Name
  doc.setTextColor(17, 24, 39);
  doc.setFont('times', 'bold');
  doc.setFontSize(30);
  doc.text(data.studentName, width / 2, 90, { align: 'center' });

  // Subtle underline under student name
  doc.setDrawColor(209, 213, 219);
  doc.setLineWidth(0.4);
  doc.line(width / 2 - 65, 94, width / 2 + 65, 94);

  // Completion body text
  doc.setTextColor(75, 85, 99);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text('has successfully completed all lessons and passed the final assessment for the course', width / 2, 106, { align: 'center' });

  // Course Title (wrapped if long)
  doc.setTextColor(91, 33, 182);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(19);
  const courseLines = doc.splitTextToSize(data.courseTitle, 220) as string[];
  doc.text(courseLines, width / 2, 119, { align: 'center' });

  // Official mention
  doc.setTextColor(107, 114, 128);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(10);
  doc.text(
    'Awarded in recognition of demonstrated knowledge and academic achievement on Learnova.',
    width / 2,
    137,
    { align: 'center' },
  );

  // Bottom metadata box
  doc.setFillColor(245, 243, 255);
  doc.setDrawColor(221, 214, 254);
  doc.setLineWidth(0.4);
  doc.roundedRect(24, 148, width - 48, 22, 3, 3, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text('ISSUE DATE', 34, 155);
  doc.text('CERTIFICATE ID', 96, 155);
  doc.text('VERIFICATION CODE', 148, 155);
  doc.text('STATUS', 248, 155);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(30, 27, 75);
  doc.text(formatCertificateDate(data.issuedAt), 34, 163);
  doc.text(`#${data.id}`, 96, 163);
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.text(data.code, 148, 163);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(data.status === 'REVOKED' ? 185 : 5, data.status === 'REVOKED' ? 28 : 150, data.status === 'REVOKED' ? 28 : 105);
  doc.text((data.status || 'VALID').toUpperCase(), 248, 163);

  // Signature & Official Seal
  doc.setDrawColor(156, 163, 175);
  doc.setLineWidth(0.4);
  doc.line(34, 184, 96, 184);
  doc.setFont('times', 'italic');
  doc.setFontSize(13);
  doc.setTextColor(30, 27, 75);
  doc.text('Learnova Academic Board', 65, 181, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text('Authorized Official Signature', 65, 189, { align: 'center' });

  // Official Verification Note on right
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 114, 128);
  doc.text('Verify authenticity online at:', width - 34, 181, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(91, 33, 182);
  doc.text('http://127.0.0.1:8081/verify-certificate', width - 34, 187, { align: 'right' });

  doc.save(`learnova-certificate-${data.id}.pdf`);
}
