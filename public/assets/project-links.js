// Native links work with direct loads, open-in-new-tab and GitHub Pages.
// Greek pages link to the Greek project pages; greek-pages.mjs only rewrites
// links in the HTML, not the ones these scripts create.
const prefix = document.documentElement.lang === 'el' ? '/el' : '';

export const projectLinks = Object.fromEntries(Object.entries({
  'work-aigistos': '/work/aigistos/',
  'work-hex': '/work/hex-mythica/',
  'work-llm': '/work/private-llm-gateway/',
  'work-images': '/work/brand-image-pipelines/',
  'work-agents': '/work/coding-agents/',
  'work-employees': '/work/ai-employees/'
}).map(([id, path]) => [id, prefix + path]));
