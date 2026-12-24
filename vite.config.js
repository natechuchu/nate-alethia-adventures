import { defineConfig } from 'vite';

// Relative links, so the built game also works from a subfolder like github.io/nate-alethia-adventures/.
export default defineConfig({ base: './' });
