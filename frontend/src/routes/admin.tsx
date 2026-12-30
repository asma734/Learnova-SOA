import { createFileRoute, Link } from '@tanstack/react-router';
import { ShieldAlert } from 'lucide-react';
import { DashboardLayout, Page, Heading, metadata } from '@/components/learnova/common';
import { useDemo } from '@/context/demo';

export const Route = createFileRoute('/admin')({
  head: () => metadata('Admin overview'),
  component: AdminOverview,
});

function AdminOverview() {
  const demo = useDemo();

  if (demo.role !== 'admin') {
    return (
      <DashboardLayout>
        <Page>
          <div className="panel space-y-3 max-w-lg">
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <ShieldAlert size={22} />
              <h1 className="text-xl font-bold">Access denied</h1>
            </div>
            <p className="text-sm text-muted-foreground">
              Administrator privileges are required to view this workspace.
            </p>
            <Link to="/dashboard" className="btn primary small">
              Return to Dashboard
            </Link>
          </div>
        </Page>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout admin>
      <Page>
        <Heading
          eyebrow="ADMIN WORKSPACE"
          title="Admin overview"
          description="An overview of the Learnova course library."
        />
        <div className="panel">
          <h2>{demo.courses.length} courses</h2>
          <p>{demo.courses.reduce((total, course) => total + course.lessons.length, 0)} lessons in the catalogue.</p>
          <Link to="/courses" className="btn primary">
            Browse course catalogue
          </Link>
        </div>
      </Page>
    </DashboardLayout>
  );
}
