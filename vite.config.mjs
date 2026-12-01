/* Two builds from one configuration, both run by tools/build.mjs.
 *
 * The browser build writes each page's script to dist/build/, beside a copy of
 * website/, the site's static tree: the stylesheets, the scripts that are not
 * Vue's, the evidence and the library the assembler placed there. The server
 * build writes src/entry-server.js to .ssr/, which the build script then runs
 * to render every page.
 */
import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'vite';

export const ENTRIES = {
  doc: 'src/entry-doc.js',
  home: 'src/entry-home.js',
  playground: 'src/entry-playground.js',
  motion: 'src/entry-motion.js',
  contracts: 'src/entry-contracts.js',
};

export default defineConfig(({ isSsrBuild }) => ({
  /* A path in a template is a site path, served as written. It is not a
     module for the bundler to resolve. */
  plugins: [vue({ template: { transformAssetUrls: false } })],
  /* Pages sit at two depths and are served from any path, so the scripts
     address each other relatively. */
  base: './',
  publicDir: isSsrBuild ? false : 'website',
  define: {
    __VUE_OPTIONS_API__: 'false',
    __VUE_PROD_DEVTOOLS__: 'false',
    /* On for `npm run verify:hydration`, which fails on any page the browser
       could not take over exactly as the server rendered it. */
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: JSON.stringify(process.env.PRISMATA_HYDRATION_DETAILS === '1'),
  },
  build: isSsrBuild
    ? { outDir: '.ssr', emptyOutDir: true, rollupOptions: { input: 'src/entry-server.js' } }
    : {
      outDir: 'dist',
      emptyOutDir: true,
      assetsDir: 'build',
      manifest: 'build/manifest.json',
      modulePreload: false,
      rollupOptions: { input: ENTRIES },
    },
}));
