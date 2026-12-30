import { createFileRoute } from '@tanstack/react-router';
import { DashboardLayout, Page, Heading, metadata } from '@/components/learnova/common';
import { useDemo } from '@/context/demo';

export const Route = createFileRoute('/settings')({
  head: () => metadata('Workspace settings'),
  component: SettingsPage,
});

function SettingsPage() {
  const demo = useDemo();
  return <DashboardLayout admin={demo.role === 'admin'}><Page>
    <Heading eyebrow="DEMO WORKSPACE" title="Settings" description="Preferences apply to this browser session." />
    <div className="panel">
      <label><input type="checkbox" checked={demo.dark} onChange={event => demo.setDark(event.target.checked)} /> Dark appearance</label>
      <p>Appearance changes immediately in the demo workspace.</p>
      <label><input type="checkbox" checked={demo.notifications} onChange={event => demo.setNotifications(event.target.checked)} /> Notification preference</label>
      <p>This preference is stored in the current demo session.</p>
    </div>
  </Page></DashboardLayout>;
}
