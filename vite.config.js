import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// two entry pages: the home page and the first project page
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        project: resolve(__dirname, 'project.html'),
        enquiry: resolve(__dirname, 'enquiry.html'),
      },
    },
  },
});
