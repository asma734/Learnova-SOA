import { createFileRoute, Link } from '@tanstack/react-router';
import { PublicLayout, Page, metadata } from '@/components/learnova/common';

export const Route = createFileRoute('/forgot-password')({
  head: () => metadata('Password recovery'),
  component: () => (
    <PublicLayout>
      <Page className="container missing">
        <div className="panel max-w-md mx-auto space-y-3">
          <h1>Password recovery unavailable</h1>
          <p className="text-sm text-muted-foreground">
            Self-service email password recovery is not enabled in this local Learnova deployment.
          </p>
          <Link to="/login" className="btn primary">
            Back to Sign In
          </Link>
        </div>
      </Page>
    </PublicLayout>
  ),
});
