import { createFileRoute, Link } from '@tanstack/react-router';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Code2,
  Palette,
  Brain,
  Briefcase,
  Camera,
  GraduationCap,
  Heart,
  Globe,
  Quote,
  ShieldCheck,
  Sparkles,
  Target,
  UserPlus,
  LogIn,
} from 'lucide-react';
import { PublicLayout, Page, Reveal, metadata, Avatar } from '@/components/learnova/common';
import { useDemo } from '@/context/demo';
import hero from '@/assets/illustrations/hero.svg';

export const Route = createFileRoute('/')({
  head: () => metadata('Learn Something New. Build Your Future.'),
  component: Home,
});

function Home() {
  const d = useDemo();

  return (
    <PublicLayout>
      <Page>
        <section className="hero container">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              <span className="tiny-star">✦</span> ONLINE LEARNING PLATFORM
            </span>
            <h1>
              Learn Something New.
              <br />
              Build Your{' '}
              <span className="learning-word">
                Future
                <svg viewBox="0 0 300 15" aria-hidden="true">
                  <path d="M3 11Q140 -5 294 9" />
                </svg>
              </span>
              <span className="heading-period">.</span>
            </h1>
            <p>
              Learnova is your university-grade e-learning platform for structured courses,
              interactive lessons, assessments, and verifiable digital certificates.
            </p>
            <div className="hero-buttons flex-wrap">
              {d.authenticated ? (
                <>
                  <Link to="/dashboard" className="btn primary">
                    Go to Dashboard <ArrowRight size={18} />
                  </Link>
                  <Link to="/courses" className="btn outline">
                    Explore Courses
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn primary">
                    Get Started <ArrowRight size={18} />
                  </Link>
                  <Link to="/login" className="btn outline">
                    <LogIn size={16} /> Sign In
                  </Link>
                  <Link to="/register" className="btn subtle">
                    <UserPlus size={16} /> Create Account
                  </Link>
                </>
              )}
            </div>
            <div className="hero-social">
              <div className="avatar-stack">
                {['Emma Thompson', 'Alex Morgan', 'Sarah Chen', 'Daniel Brooks'].map((n) => (
                  <Avatar key={n} name={n} />
                ))}
              </div>
              <div>
                <div className="stars">
                  ★★★★★ <strong>4.9 <span>/ 5</span></strong>
                </div>
                <span>Join a community of curious minds</span>
              </div>
            </div>
            <div className="hero-checks">
              <span>
                <Check size={14} /> Structured video & reading lessons
              </span>
              <span>
                <Check size={14} /> Verified completion certificates
              </span>
            </div>
          </div>

          <div className="hero-art">
            <div className="art-orbit" />
            <img src={hero} alt="Learnova interactive learning illustration" fetchPriority="high" />
            <motion.div
              className="float-card skill-float"
              animate={{ y: [0, -9, 0] }}
              transition={{ duration: 5, repeat: Infinity }}
            >
              <span className="float-icon peach">
                <Palette size={22} />
              </span>
              <div>
                <b>Interactive Courses</b>
                <span>Structured lessons & quizzes</span>
              </div>
              <Sparkles size={16} />
            </motion.div>
            <motion.div
              className="float-card achievement-float"
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 4, repeat: Infinity }}
            >
              <span className="float-icon mint">
                <GraduationCap size={25} />
              </span>
              <div>
                <b>Verified Credentials</b>
                <span>Downloadable A4 PDF certificates</span>
              </div>
            </motion.div>
            <motion.div
              className="float-card progress-float"
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 6, repeat: Infinity }}
            >
              <span className="mini-ring">
                75<span>%</span>
              </span>
              <div>
                <b>Track Your Growth</b>
                <span>Real-time learning progress</span>
              </div>
            </motion.div>
            <span className="art-sparkle s1">✦</span>
            <span className="art-sparkle s2">✧</span>
            <span className="art-dots">✦</span>
          </div>
        </section>

        <div className="trust-strip container">
          <span>BUILT FOR MODERN LEARNERS</span>
          <div>
            <BookOpen size={19} /> Expert-led curriculum
          </div>
          <div>
            <Globe size={19} /> Learn from anywhere
          </div>
          <div>
            <ShieldCheck size={20} /> Verifiable certificates
          </div>
          <div>
            <Heart size={19} /> Self-paced mastery
          </div>
        </div>

        <section className="category-section">
          <div className="container">
            <Reveal>
              <div className="section-heading">
                <div>
                  <span className="eyebrow">DISCIPLINES & TRACKS</span>
                  <h2>
                    Explore what you can <span>master.</span>
                  </h2>
                  <p>Sign in or create your student account to unlock full course access.</p>
                </div>
                <span className="doodle-star">✧</span>
              </div>
            </Reveal>
            <div className="category-grid">
              {[
                ['Development', Code2, 'lavender', 'Full-stack & SOA'],
                ['Design', Palette, 'peach', 'UI/UX & Systems'],
                ['Data & AI', Brain, 'mint', 'Analytics & ML'],
                ['Business', Briefcase, 'yellow', 'Strategy & Ops'],
                ['Photography', Camera, 'blue', 'Visual Storytelling'],
              ].map(([name, Icon, color, subtitle]) => {
                const I = Icon as typeof Code2;
                return (
                  <div key={String(name)} className={`category-tile ${color}`}>
                    <span className="category-icon">
                      <I size={25} />
                    </span>
                    <b>{String(name)}</b>
                    <span>{String(subtitle)}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        <section className="section container why-section">
          <Reveal className="why-visual">
            <div className="why-window">
              <div className="window-dots">
                <i />
                <i />
                <i />
                <span>YOUR LEARNING EXPERIENCE</span>
              </div>
              <div className="why-inner">
                <span className="large-flower">✺</span>
                <h3>
                  Structured lessons.
                  <br />
                  Measurable progress.
                </h3>
                <span className="pill mint">
                  <Check size={14} /> Quizzes & certificates included
                </span>
                <div className="visual-bars">
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            </div>
            <span className="why-note">
              <Award size={17} /> Verified SOA Credentials
            </span>
          </Reveal>

          <Reveal className="why-copy">
            <span className="eyebrow">WHY LEARNOVA</span>
            <h2>
              Learning that fits
              <br />
              your life. <span>And your goals.</span>
            </h2>
            <p>
              Every registered student receives a dedicated workspace with saved progress,
              assessments, and official certificates verifiable by employers.
            </p>
            {[
              [
                Target,
                'Real skills, real confidence',
                'Follow step-by-step lessons with video content, readings, and practice notes.',
              ],
              [
                BookOpen,
                'Assessments that validate mastery',
                'Complete course quizzes and track your scores in real time.',
              ],
              [
                ShieldCheck,
                'Official verifiable certificates',
                'Earn downloadable A4 PDF certificates with unique verification codes.',
              ],
            ].map(([Icon, title, copy]) => {
              const I = Icon as typeof Target;
              return (
                <div className="benefit" key={String(title)}>
                  <span className="benefit-icon">
                    <I size={20} />
                  </span>
                  <div>
                    <h4>{String(title)}</h4>
                    <p>{String(copy)}</p>
                  </div>
                </div>
              );
            })}
          </Reveal>
        </section>

        <section className="container how-section">
          <span className="eyebrow">YOUR JOURNEY, SIMPLIFIED</span>
          <h2>
            A fresh start is just <span>three steps away.</span>
          </h2>
          <div className="steps-grid">
            {[
              ['01', 'Create your account', 'Register securely in seconds and access your personal dashboard.'],
              ['02', 'Learn & practice', 'Enroll in courses, complete lessons, and pass quizzes at your pace.'],
              ['03', 'Earn certificates', 'Download your A4 PDF certificate and share your verification code.'],
            ].map(([n, title, text]) => (
              <Reveal key={n} className="step">
                <span>{n}</span>
                <h3>{title}</h3>
                <p>{text}</p>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="section container testimonials">
          <div className="section-heading">
            <div>
              <span className="eyebrow">STUDENT STORIES</span>
              <h2>
                Different journeys. <span>Shared curiosity.</span>
              </h2>
              <p>See how learners grow their skills on Learnova.</p>
            </div>
            <Quote className="quote-icon" size={44} />
          </div>
          <div className="testimonial-grid">
            {[
              [
                'Emma Thompson',
                'Design learner',
                '“The structured lessons and immediate feedback helped me build real projects with confidence.”',
              ],
              [
                'Liam Anderson',
                'Development learner',
                '“Tracking my progress and passing the final quiz made earning my certificate genuinely rewarding.”',
              ],
              [
                'Sofia Martinez',
                'Data & AI learner',
                '“Recruiters were able to verify my certificate code directly on the public portal.”',
              ],
            ].map(([n, role, q]) => (
              <Reveal key={n} className="testimonial">
                <span className="stars">★★★★★</span>
                <p>{q}</p>
                <div className="flex items-center gap-3">
                  <Avatar name={n ?? ''} />
                  <div>
                    <b>{n}</b>
                    <span>{role}</span>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        <section className="container final-cta">
          <span className="cta-star">✦</span>
          <span className="eyebrow">START TODAY</span>
          <h2>
            Learn something new.
            <br />
            <span>Build your future.</span>
          </h2>
          <p>Create your student account or sign in to continue your learning journey.</p>
          <div className="flex flex-wrap justify-center gap-3">
            {d.authenticated ? (
              <Link to="/dashboard" className="btn primary">
                Open Dashboard <ArrowRight size={18} />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn primary">
                  Create Account <ArrowRight size={18} />
                </Link>
                <Link to="/login" className="btn outline">
                  Sign In
                </Link>
              </>
            )}
          </div>
          <span className="cta-doodle">✧</span>
        </section>
      </Page>
    </PublicLayout>
  );
}
