import axios, { type InternalAxiosRequestConfig } from 'axios';
import type { Course, Question } from '@/data/courses';

const TOKEN_KEY = 'learnova-auth-token';
const profileKey = 'learnova-selected-student';
const defaultStudentId = String(import.meta.env['VITE_STUDENT_ID'] || '');

export function getAuthToken(): string {
  return typeof window === 'undefined' ? '' : window.localStorage.getItem(TOKEN_KEY) || '';
}
export function setAuthToken(token: string) {
  if (typeof window !== 'undefined') window.localStorage.setItem(TOKEN_KEY, token);
}
export function clearAuthToken() {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(TOKEN_KEY);
    window.localStorage.removeItem(profileKey);
  }
}

export function currentStudentId() {
  return typeof window === 'undefined' ? defaultStudentId : window.localStorage.getItem(profileKey) || defaultStudentId;
}
export function rememberStudent(id: string) {
  if (typeof window !== 'undefined') window.localStorage.setItem(profileKey, id);
}

function attachInterceptors(instance: ReturnType<typeof axios.create>) {
  instance.interceptors.request.use((config: InternalAxiosRequestConfig) => {
    const token = getAuthToken();
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  });
  instance.interceptors.response.use(
    (res) => res,
    (error) => {
      if (axios.isAxiosError(error) && error.response?.status === 401) {
        const url = String(error.config?.url || '');
        if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
          clearAuthToken();
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new Event('learnova-unauthorized'));
          }
        }
      }
      return Promise.reject(error);
    },
  );
  return instance;
}

export const api = attachInterceptors(
  axios.create({
    baseURL: import.meta.env['VITE_API_BASE_URL'] || '/api',
    timeout: 15000,
    headers: { 'Content-Type': 'application/json' },
  }),
);

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export const authService = {
  register: async (name: string, email: string, password: string) =>
    (await api.post<AuthUser>('/auth/register', { name, email, password })).data,
  login: async (email: string, password: string) => {
    const data = (await api.post<{ token: string; user: AuthUser }>('/auth/login', { email, password })).data;
    setAuthToken(data.token);
    rememberStudent(data.user.id);
    return data;
  },
  logout: async () => {
    try {
      if (getAuthToken()) await api.post('/auth/logout');
    } finally {
      clearAuthToken();
    }
  },
  me: async () => (await api.get<AuthUser>('/auth/me')).data,
};

export interface ProgressView {
  studentId: string;
  courseId: string;
  percentage: number;
  quizScore: number | null;
  completed: boolean;
  quizPassed: boolean;
  completedLessons: number[];
}

const progressApi = attachInterceptors(
  axios.create({
    baseURL: import.meta.env['VITE_PROGRESS_API_BASE_URL'] || '/api/progress',
    timeout: 8000,
    headers: { 'Content-Type': 'application/json' },
  }),
);

export const progressService = {
  get studentId() {
    return currentStudentId();
  },
  list: async () => (await progressApi.get<ProgressView[]>('')).data,
  get: async (courseId: string) =>
    progressApi.get<ProgressView>(`/${encodeURIComponent(currentStudentId())}/${encodeURIComponent(courseId)}`),
  create: async (courseId: string, totalLessons: number) =>
    progressApi.post<ProgressView>('', { studentId: currentStudentId(), courseId, totalLessons }),
  ensure: async (courseId: string, totalLessons: number) => {
    const existing = (await progressService.list()).find(
      (p) => p.studentId === currentStudentId() && p.courseId === courseId,
    );
    if (existing) return existing;
    try {
      return (await progressService.create(courseId, totalLessons)).data;
    } catch (createError) {
      try {
        return (await progressService.get(courseId)).data;
      } catch {
        throw createError;
      }
    }
  },
  completeLesson: async (courseId: string, lessonNumber: number) =>
    progressApi.put<ProgressView>(
      `/${encodeURIComponent(currentStudentId())}/${encodeURIComponent(courseId)}/lessons/${lessonNumber}`,
    ),
  submitQuiz: async (courseId: string, score: number) =>
    progressApi.put<ProgressView>(
      `/${encodeURIComponent(currentStudentId())}/${encodeURIComponent(courseId)}/quiz`,
      { score },
    ),
};

export interface CertificateView {
  id: string;
  studentId: string;
  studentName?: string;
  courseId: string;
  courseTitle?: string;
  code: string;
  issuedAt: string;
  status?: string;
}
export interface PublicCertificateInfo {
  id: string;
  code: string;
  issuedAt: string;
  status: string;
  studentName?: string;
  courseTitle?: string;
}
export interface CertificateVerificationResult {
  valid: boolean;
  status: string;
  certificate?: PublicCertificateInfo;
}

const certificatesApi = attachInterceptors(
  axios.create({
    baseURL: import.meta.env['VITE_CERTIFICATES_API_BASE_URL'] || '/api/certificates',
    timeout: 10000,
  }),
);

export const certificateService = {
  list: async () => (await certificatesApi.get<CertificateView[]>('', { params: { studentId: currentStudentId() } })).data,
  generate: async (courseId: string) =>
    (await certificatesApi.post<CertificateView>('', { courseId, studentId: currentStudentId() })).data,
  get: async (id: string) =>
    (await certificatesApi.get<CertificateView>(`/${encodeURIComponent(id)}`, { params: { studentId: currentStudentId() } })).data,
  verify: async (code: string) =>
    (await certificatesApi.get<CertificateVerificationResult>(`/verify/${encodeURIComponent(code)}`)).data.valid,
  verifyDetails: async (code: string) =>
    (await certificatesApi.get<CertificateVerificationResult>(`/verify/${encodeURIComponent(code)}`)).data,
};

export interface EnrollmentView {
  id: string;
  studentId: string;
  courseId: string;
}

export const platformService = {
  courses: async () => {
    const [courses, quizzes] = await Promise.all([
      api.get<Course[]>('/courses'),
      api.get<{ id: string; questions: Question[] }[]>('/quizzes'),
    ]);
    return courses.data.map((course) => ({
      ...course,
      questions: quizzes.data.find((q) => q.id === course.id)?.questions ?? [],
    }));
  },
  enrollments: async () => (await api.get<EnrollmentView[]>('/enrollments')).data,
  enroll: async (courseId: string) =>
    (await api.post<EnrollmentView>('/enrollments', { studentId: currentStudentId(), courseId })).data,
  profile: async (id = currentStudentId()) =>
    (await api.get<{ id: string; name: string; email: string; role: string }>(`/users/${encodeURIComponent(id)}`)).data,
  createProfile: async (name: string, email: string) =>
    (await api.post<{ id: string; name: string; email: string; role: string }>('/users', { name, email, role: 'student' })).data,
  attempt: async (courseId: string, answers: Record<string, number>) =>
    (
      await api.post<{ score: number; correct: number; total: number; passed: boolean; progress: ProgressView }>(
        `/quizzes/${encodeURIComponent(courseId)}/attempts`,
        { studentId: currentStudentId(), answers },
      )
    ).data,
};

export const services = {
  auth: {
    login: (email: string, password: string) => api.post('/auth/login', { email, password }),
    register: (name: string, email: string, password: string) => api.post('/auth/register', { name, email, password }),
    resetPassword: (email: string) => api.post('/auth/forgot-password', { email }),
    updatePassword: (currentPassword: string, password: string) => api.put('/auth/password', { currentPassword, password }),
  },
  courses: {
    list: () => api.get<Course[]>('/courses'),
    get: (id: string) => api.get<Course>(`/courses/${encodeURIComponent(id)}`),
    create: (course: Omit<Course, 'id'>) => api.post('/courses', course),
    update: (course: Course) => api.put(`/courses/${encodeURIComponent(course.id)}`, course),
    remove: (id: string) => api.delete(`/courses/${encodeURIComponent(id)}`),
  },
  enrollments: { list: () => api.get('/enrollments'), enroll: (courseId: string) => api.post('/enrollments', { courseId }) },
  lessons: {
    complete: (courseId: string, lessonId: string) =>
      api.post(`/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonId)}/complete`),
  },
  quizzes: {
    get: (courseId: string) => api.get<Question[]>(`/courses/${encodeURIComponent(courseId)}/quiz`),
    submit: (courseId: string, answers: Record<string, number>) =>
      api.post(`/courses/${encodeURIComponent(courseId)}/quiz/attempts`, { answers }),
  },
  progress: { get: () => api.get('/progress') },
  profile: { get: () => api.get('/profile'), update: (name: string, email: string) => api.put('/profile', { name, email }) },
};

export function apiError(error: unknown) {
  if (axios.isAxiosError(error)) {
    const message = error.response?.data?.error;
    if (typeof message === 'string' && message.length > 0) return message;
    if (error.response?.status === 401) return 'Please sign in again.';
    return 'The service could not be reached. Please try again.';
  }
  return 'Something went wrong. Please try again.';
}
