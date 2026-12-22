import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// two entry pages: the home page and the first project page
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        project: resolve(__dirname, 'project.html'),
        work: resolve(__dirname, 'work.html'),
        enquiry: resolve(__dirname, 'enquiry.html'),
        privacy: resolve(__dirname, 'privacy.html'),
        about: resolve(__dirname, 'about.html'),
      },
    },
  },
});
