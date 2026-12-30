import { Link, useNavigate } from '@tanstack/react-router';
import { CourseCover } from './course-cover';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Clock,
  Star,
  Check,
  Menu,
  X,
  LayoutDashboard,
  Search,
  ChartNoAxesCombined,
  ClipboardList,
  Award,
  Settings,
  LogOut,
  ChevronLeft,
  Sparkles,
  Sun,
  Moon,
  LoaderCircle,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useDemo } from '@/context/demo';
import type { Course } from '@/data/courses';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';

export function metadata(
  title: string,
  description = 'Discover inspiring courses, develop new skills, and turn your curiosity into real progress with Learnova.',
) {
  return {
    meta: [
      { title: `${title} | Learnova` },
      { name: 'description', content: description },
      { property: 'og:title', content: `${title} | Learnova` },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ],
  };
}

export function RequireAuth({ children }: { children: ReactNode }) {
  const d = useDemo();
  const navigate = useNavigate();

  useEffect(() => {
    if (!d.authLoading && !d.authenticated) {
      void navigate({ to: '/login', replace: true });
    }
  }, [d.authLoading, d.authenticated, navigate]);

  if (d.authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <LoaderCircle size={20} className="spin text-primary" />
          <span>Verifying your session…</span>
        </div>
      </div>
    );
  }

  if (!d.authenticated) {
    return null;
  }

  return <>{children}</>;
}

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Learnova home">
      <span className="logo-mark">
        <BookOpen size={22} />
        <i />
      </span>
      learnova<span className="logo-dot">.</span>
    </Link>
  );
}

export function Page({ children, className = '' }: { children: ReactNode; className?: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <motion.div
      data-testid={ready ? 'app-ready' : 'app-loading'}
      className={className}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
    >
      {children}
    </motion.div>
  );
}

export function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.5 }}
    >
      {children}
    </motion.div>
  );
}

export function Progress({ value }: { value: number }) {
  return (
    <div className="progress-track" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
      <motion.div initial={{ width: 0 }} animate={{ width: `${value}%` }} transition={{ duration: 0.8 }} />
    </div>
  );
}

export function Avatar({ name, image = '' }: { name: string; image?: string }) {
  return image ? (
    <img className="avatar" src={image} alt={name} />
  ) : (
    <span className="avatar">
      {name
        .split(' ')
        .map((s) => s[0])
        .slice(0, 2)
        .join('')}
    </span>
  );
}

export function ThemeToggle() {
  const d = useDemo();
  return (
    <button
      type="button"
      className="icon-btn"
      aria-label={d.dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={d.dark ? 'Switch to light mode' : 'Switch to dark mode'}
      onClick={() => d.setDark(!d.dark)}
    >
      {d.dark ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

export function PublicNav() {
  const d = useDemo();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const handleLogout = async () => {
    setOpen(false);
    await d.logout();
    void navigate({ to: '/', replace: true });
  };

  return (
    <header className="public-header">
      <div className="container navbar">
        <Logo />
        <nav className={open ? 'public-nav open' : 'public-nav'} aria-label="Main navigation">
          {d.authenticated ? (
            <>
              <Link to="/dashboard" onClick={() => setOpen(false)}>
                Dashboard
              </Link>
              <Link to="/courses" onClick={() => setOpen(false)}>
                Explore Courses
              </Link>
              <Link to="/my-learning" onClick={() => setOpen(false)}>
                My Learning
              </Link>
              <Link to="/certificates" onClick={() => setOpen(false)}>
                Certificates
              </Link>
              <Link to="/verify-certificate" onClick={() => setOpen(false)}>
                Verify Certificate
              </Link>
            </>
          ) : (
            <>
              <Link to="/" activeProps={{ className: 'active' }} activeOptions={{ exact: true }} onClick={() => setOpen(false)}>
                Home
              </Link>
              <Link to="/verify-certificate" activeProps={{ className: 'active' }} onClick={() => setOpen(false)}>
                Verify Certificate
              </Link>
              <Link to="/about" onClick={() => setOpen(false)}>
                About
              </Link>
              <Link to="/contact" onClick={() => setOpen(false)}>
                Contact
              </Link>
            </>
          )}
        </nav>

        <div className="nav-actions">
          <ThemeToggle />
          {d.authenticated ? (
            <>
              <Link to="/dashboard" className="login-link">
                {d.name || 'Dashboard'}
              </Link>
              <button type="button" className="btn outline small" onClick={() => void handleLogout()}>
                <LogOut size={15} /> Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="login-link">
                Sign In
              </Link>
              <Link to="/register" className="btn primary small">
                Create Account <ArrowRight size={15} />
              </Link>
            </>
          )}
          <button
            className="icon-btn mobile-only"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}

export function Footer() {
  const d = useDemo();
  return (
    <footer>
      <div className="container footer-grid">
        <div>
          <Logo />
          <p>
            A little curiosity. A world of possibilities.
            <br />
            Your next chapter starts here.
          </p>
          <span className="footer-note">Learnova · Online Learning Platform</span>
        </div>
        <div>
          <h4>Platform</h4>
          <Link to="/">Home</Link>
          <Link to="/about">About Learnova</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/verify-certificate">Verify Certificate</Link>
        </div>
        <div>
          <h4>{d.authenticated ? 'Learning Space' : 'Student Access'}</h4>
          {d.authenticated ? (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/courses">Explore Courses</Link>
              <Link to="/certificates">Certificates</Link>
            </>
          ) : (
            <>
              <Link to="/login">Sign In</Link>
              <Link to="/register">Create Account</Link>
            </>
          )}
        </div>
        <div>
          <h4>A little inspiration</h4>
          <p>
            Learn something new.
            <br />
            Become something more.
          </p>
          <span className="pill lavender">
            <Sparkles size={13} /> Made for curious minds
          </span>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} Learnova. Keep growing.</span>
        <span>Secure SOA Learning Platform</span>
      </div>
    </footer>
  );
}

export function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <PublicNav />
      {children}
      <Footer />
    </>
  );
}

export function CourseCard({ course, learning = false }: { course: Course; learning?: boolean }) {
  const d = useDemo();
  return (
    <motion.article className="course-card" whileHover={{ y: -7 }} transition={{ duration: 0.2 }}>
      <Link to="/courses/$courseId" params={{ courseId: course.id }} className={`course-cover ${course.color}`}>
        <CourseCover course={course} />
        <span className="cover-label">{course.level}</span>
        {d.enrolled.includes(course.id) && (
          <span className="enrolled-label">
            <Check size={12} /> Enrolled
          </span>
        )}
      </Link>
      <div className="course-body">
        <div className="course-top">
          <span className={`category-label ${course.color}`}>{course.category}</span>
          <span className="rating">
            <Star size={13} fill="currentColor" />
            {course.rating}
          </span>
        </div>
        <Link to="/courses/$courseId" params={{ courseId: course.id }}>
          <h3>{course.title}</h3>
        </Link>
        <div className="instructor">
          <Avatar name={course.instructor} />
          <span>{course.instructor}</span>
        </div>
        {learning ? (
          <>
            <div className="progress-label">
              <span>Your progress</span>
              <b>{d.progress(course)}%</b>
            </div>
            <Progress value={d.progress(course)} />
            <Link
              className="btn subtle full"
              to="/learn/$courseId/$lessonId"
              params={{
                courseId: course.id,
                lessonId:
                  course.lessons.find((l) => !d.completed[course.id]?.includes(l.id))?.id ??
                  course.lessons[0]?.id ??
                  '1',
              }}
            >
              Continue learning <ArrowRight size={15} />
            </Link>
          </>
        ) : (
          <div className="course-bottom">
            <span>
              <Clock size={13} />
              {course.hours} hours
            </span>
            <span>
              <BookOpen size={13} />
              {course.lessons.length} lessons
            </span>
            <Link to="/courses/$courseId" params={{ courseId: course.id }} aria-label={`Explore ${course.title}`} className="circle-arrow">
              <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </div>
    </motion.article>
  );
}

const studentNav = [
  ['Dashboard', '/dashboard', LayoutDashboard],
  ['Explore Courses', '/courses', Search],
  ['My Learning', '/my-learning', BookOpen],
  ['My Progress', '/progress', ChartNoAxesCombined],
  ['Quizzes', '/quizzes', ClipboardList],
  ['Certificates', '/certificates', Award],
  ['Settings', '/settings', Settings],
] as const;

const adminNav = [
  ['Overview', '/admin', LayoutDashboard],
  ['Course catalogue', '/courses', BookOpen],
  ['Quizzes', '/quizzes', ClipboardList],
  ['Settings', '/settings', Settings],
] as const;

export function DashboardLayout({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const d = useDemo();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const nav = admin ? adminNav : studentNav;

  const handleLogout = async () => {
    await d.logout();
    void navigate({ to: '/', replace: true });
  };

  return (
    <RequireAuth>
      <div className={`dashboard-shell ${collapsed ? 'collapsed' : ''}`}>
        <aside className={`sidebar ${open ? 'is-open' : ''}`}>
          <div className="sidebar-brand">
            <Logo />
            <button className="icon-btn" aria-label="Collapse sidebar" onClick={() => setCollapsed(!collapsed)}>
              <ChevronLeft size={16} />
            </button>
          </div>
          <span className="sidebar-label">{admin ? 'WORKSPACE' : 'YOUR LEARNING SPACE'}</span>
          <nav aria-label={admin ? 'Admin navigation' : 'Student navigation'}>
            {nav.map(([label, to, Icon]) => (
              <Link key={label} to={to} activeOptions={{ exact: true }} activeProps={{ className: 'selected' }} onClick={() => setOpen(false)}>
                <Icon size={19} />
                <span>{label}</span>
              </Link>
            ))}
          </nav>
          <div className="sidebar-promo">
            <Sparkles />
            <h4>
              A little every day.
              <br />A lot along the way.
            </h4>
            <p>Your future self will thank you.</p>
            <Link to="/courses" className="btn primary small">
              Find your next course
            </Link>
          </div>
          <button type="button" className="logout" onClick={() => void handleLogout()}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </aside>
        {open && <button className="sidebar-backdrop" aria-label="Close sidebar" onClick={() => setOpen(false)} />}
        <div className="dashboard-main">
          <header className="dashboard-header">
            <div className="flex items-center gap-3">
              <button className="icon-btn mobile-only" aria-label="Open sidebar" onClick={() => setOpen(!open)}>
                <Menu />
              </button>
              <span>{admin ? 'Admin workspace' : `Welcome, ${d.name || 'Student'}`}</span>
            </div>
            <div className="flex items-center gap-3">
              <ThemeToggle />
              <span className="demo-pill">Student Space</span>
              <Link to="/settings" className="profile-link" aria-label="Student settings">
                <Avatar name={admin ? 'Learnova Admin' : d.name || 'Student'} image={admin ? '' : d.avatar} />
              </Link>
            </div>
          </header>
          <main className="dashboard-content">{children}</main>
          <p className="demo-disclaimer">Learnova · Authenticated student workspace · Progress and certificates are saved securely.</p>
        </div>
      </div>
    </RequireAuth>
  );
}

export function Heading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Empty({ title, description }: { title: string; description: string }) {
  return (
    <div className="empty-state">
      <BookOpen size={36} />
      <h3>{title}</h3>
      <p>{description}</p>
      <Link to="/courses" className="btn primary">
        Explore courses <ArrowRight size={16} />
      </Link>
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="learnova-modal">
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{description ?? 'Make the most of your Learnova journey.'}</DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}
