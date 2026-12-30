import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

// GitHub Actions sets GITHUB_REPOSITORY, so the "Source" link finds the right repo by itself.
const repo = process.env.GITHUB_REPOSITORY
export default defineConfig({
  base: './', // relative paths work under any repository name
  plugins: [vue()],
  define: { __REPO_URL__: JSON.stringify(repo ? `https://github.com/${repo}` : '') },
})
