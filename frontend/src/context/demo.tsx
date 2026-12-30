import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { progressFor, type Course } from '@/data/courses';
import {
  authService,
  clearAuthToken,
  getAuthToken,
  platformService,
  progressService,
  rememberStudent,
} from '@/services/api';

interface DemoState {
  loading: boolean;
  authLoading: boolean;
  authenticated: boolean;
  studentId: string;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  selectProfile: (id: string) => Promise<void>;
  courses: Course[];
  setCourses: React.Dispatch<React.SetStateAction<Course[]>>;
  enrolled: string[];
  enroll: (id: string) => Promise<void>;
  completed: Record<string, string[]>;
  complete: (course: string, lesson: string) => void;
  replaceCompleted: (course: string, lessons: string[]) => void;
  scores: Record<string, number>;
  setScore: (id: string, score: number) => void;
  name: string;
  setName: (name: string) => void;
  email: string;
  setEmail: (email: string) => void;
  avatar: string;
  setAvatar: (s: string) => void;
  role: 'student' | 'admin' | null;
  setRole: (role: 'student' | 'admin' | null) => void;
  progress: (c: Course) => number;
  notifications: boolean;
  setNotifications: (b: boolean) => void;
  dark: boolean;
  setDark: (b: boolean) => void;
}

const DemoContext = createContext<DemoState | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [authLoading, setAuthLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [courses, setCourses] = useState<Course[]>([]);
  const [enrolled, setEnrolled] = useState<string[]>([]);
  const [completed, setCompleted] = useState<Record<string, string[]>>({});
  const [scores, setScores] = useState<Record<string, number>>({});
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('');
  const [role, setRole] = useState<'student' | 'admin' | null>(null);
  const [notifications, setNotifications] = useState(true);
  const [dark, setDark] = useState<boolean>(
    () => typeof window !== 'undefined' && window.localStorage.getItem('learnova-theme') === 'dark',
  );
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.documentElement.classList.toggle('dark', dark);
    window.localStorage.setItem('learnova-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const resetSessionState = () => {
    setAuthenticated(false);
    setStudentId('');
    setName('');
    setEmail('');
    setRole(null);
    setCourses([]);
    setEnrolled([]);
    setCompleted({});
    setScores({});
    setLoadError('');
    setLoading(false);
  };

  // Validate existing token on startup & listen for 401 unauthorized events
  useEffect(() => {
    let active = true;
    async function restoreSession() {
      const token = getAuthToken();
      if (!token) {
        if (active) {
          resetSessionState();
          setAuthLoading(false);
        }
        return;
      }
      try {
        const user = await authService.me();
        if (!active) return;
        rememberStudent(user.id);
        setStudentId(user.id);
        setName(user.name);
        setEmail(user.email);
        setRole(user.role === 'admin' ? 'admin' : 'student');
        setAuthenticated(true);
      } catch {
        clearAuthToken();
        if (active) resetSessionState();
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    void restoreSession();

    const onUnauthorized = () => {
      resetSessionState();
      setAuthLoading(false);
    };
    window.addEventListener('learnova-unauthorized', onUnauthorized);
    return () => {
      active = false;
      window.removeEventListener('learnova-unauthorized', onUnauthorized);
    };
  }, []);

  // Load protected learning workspace data ONLY when authenticated
  useEffect(() => {
    if (!authenticated || !studentId) return;
    let active = true;
    setLoading(true);
    setLoadError('');
    setCompleted({});
    setScores({});
    setEnrolled([]);

    async function load() {
      const [catalog, entries] = await Promise.all([
        platformService.courses(),
        platformService.enrollments(),
      ]);
      if (!active) return;
      const mine = entries.filter((e) => e.studentId === studentId).map((e) => e.courseId);
      setCourses(catalog);
      setEnrolled(mine);
      const results = mine.length
        ? (await progressService.list())
            .filter((p) => p.studentId === studentId && mine.includes(p.courseId))
            .map((p) => [p.courseId, p] as const)
        : [];
      if (!active) return;
      const done: Record<string, string[]> = {};
      const savedScores: Record<string, number> = {};
      for (const row of results) {
        if (!row) continue;
        const [id, p] = row;
        const lessons = catalog.find((course) => course.id === id)?.lessons ?? [];
        done[id] = p.completedLessons.flatMap((number) => (lessons[number - 1] ? [lessons[number - 1]!.id] : []));
        if (p.quizScore !== null) savedScores[id] = p.quizScore;
      }
      setCompleted(done);
      setScores(savedScores);
    }

    void load()
      .catch(() => {
        if (active) setLoadError('Learning services are unavailable. Check the platform and try again.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authenticated, studentId, reload]);

  const login = async (userEmail: string, password: string) => {
    const { user } = await authService.login(userEmail, password);
    setStudentId(user.id);
    setName(user.name);
    setEmail(user.email);
    setRole(user.role === 'admin' ? 'admin' : 'student');
    setAuthenticated(true);
    setReload((n) => n + 1);
  };

  const register = async (fullName: string, userEmail: string, password: string) => {
    await authService.register(fullName, userEmail, password);
  };

  const logout = async () => {
    await authService.logout();
    resetSessionState();
  };

  const selectProfile = async (id: string) => {
    const profile = await platformService.profile(id);
    rememberStudent(profile.id);
    setStudentId(profile.id);
    setReload((n) => n + 1);
  };

  const enroll = async (id: string) => {
    if (!authenticated || !studentId) throw new Error('Please sign in to enroll in courses.');
    await platformService.enroll(id);
    setEnrolled((p) => (p.includes(id) ? p : [...p, id]));
  };

  return (
    <DemoContext.Provider
      value={{
        loading,
        authLoading,
        authenticated,
        studentId,
        login,
        register,
        logout,
        selectProfile,
        courses,
        setCourses,
        enrolled,
        enroll,
        completed,
        complete: (c, l) =>
          setCompleted((p) => ({ ...p, [c]: p[c]?.includes(l) ? (p[c] ?? []) : [...(p[c] ?? []), l] })),
        replaceCompleted: (c, lessons) => setCompleted((p) => ({ ...p, [c]: lessons })),
        scores,
        setScore: (id, s) => setScores((p) => ({ ...p, [id]: s })),
        name,
        setName,
        email,
        setEmail,
        avatar,
        setAvatar,
        role,
        setRole,
        progress: (c) => progressFor(c, completed[c.id] ?? []),
        notifications,
        setNotifications,
        dark,
        setDark,
      }}
    >
      <div className={dark ? 'dark' : ''}>
        {authenticated && loadError && (
          <div role="alert" className="global-service-alert">
            {loadError}{' '}
            <button className="btn outline small" onClick={() => setReload((n) => n + 1)}>
              Retry
            </button>
          </div>
        )}
        {children}
      </div>
    </DemoContext.Provider>
  );
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error('Learnova provider missing');
  return value;
}
