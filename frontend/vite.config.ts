// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  vite: {
    server: {
      proxy: Object.fromEntries([
        ['/api/auth', 8091], ['/api/users', 8091], ['/api/courses', 8092], ['/api/enrollments', 8093],
        ['/api/quizzes', 8094], ['/api/progress', 8085], ['/api/certificates', 8085],
      ].map(([path, port]) => {
        const domain = String(path).split('/').at(-1)!.toUpperCase();
        const key = domain === 'CERTIFICATES' ? 'PROGRESS' : domain === 'AUTH' ? 'USERS' : domain;
        return [path, process.env[`LEARNOVA_PROXY_${key}`] || `http://127.0.0.1:${port}`];
      })),
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
