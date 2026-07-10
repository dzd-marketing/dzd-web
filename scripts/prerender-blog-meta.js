import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Paths
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const postsDir = path.join(rootDir, 'posts');

// Helper to extract frontmatter data
function parseFrontmatter(rawContent) {
  const match = rawContent.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return { data: {}, content: rawContent };

  const frontmatterStr = match[1];
  const data = {};

  const lines = frontmatterStr.split(/\r?\n/);
  for (const line of lines) {
    if (!line.trim() || line.trim().startsWith('#')) continue;

    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;

    const key = line.substring(0, colonIdx).trim();
    const rawVal = line.substring(colonIdx + 1).trim();

    if (!key) continue;

    if (rawVal.startsWith('[')) {
      continue; // skip arrays for now as we don't need tags for meta
    }

    if (
      (rawVal.startsWith('"') && rawVal.endsWith('"')) ||
      (rawVal.startsWith("'") && rawVal.endsWith("'"))
    ) {
      data[key] = rawVal.slice(1, -1);
      continue;
    }

    data[key] = rawVal;
  }

  return data;
}

// Ensure dist exists
if (!fs.existsSync(distDir)) {
  console.error("Dist folder not found. Please run 'vite build' first.");
  process.exit(1);
}

// Ensure index.html exists
const indexHtmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(indexHtmlPath)) {
  console.error("dist/index.html not found. Please run 'vite build' first.");
  process.exit(1);
}

const templateHtml = fs.readFileSync(indexHtmlPath, 'utf8');

// Ensure dist/blogs folder exists
const blogsDistDir = path.join(distDir, 'blogs');
if (!fs.existsSync(blogsDistDir)) {
  fs.mkdirSync(blogsDistDir, { recursive: true });
}

// Read markdown files
const postFiles = fs.readdirSync(postsDir).filter(file => file.endsWith('.md'));

console.log(`Found ${postFiles.length} blog posts. Generating static HTML for link previews...`);

let successCount = 0;

for (const file of postFiles) {
  const slug = file.replace(/\.md$/, '');
  const filePath = path.join(postsDir, file);
  const content = fs.readFileSync(filePath, 'utf8');
  
  const meta = parseFrontmatter(content);
  
  const title = meta.title || 'Untitled Post';
  const description = meta.description || 'DZD Marketing Blog Post';
  const coverImage = meta.coverImage || 'https://dzd-marketing.site/dzd-preview.png';
  const url = `https://dzd-marketing.site/blogs/${slug}`;
  
  // Replace meta tags in HTML
  let customHtml = templateHtml;
  
  // Replace title
  customHtml = customHtml.replace(
    /<title>.*?<\/title>/gi,
    `<title>${title} | DZD Marketing Blog</title>`
  );
  
  // Replace primary meta title and description
  customHtml = customHtml.replace(
    /<meta name="title" content=".*?">/i,
    `<meta name="title" content="${title}">`
  );
  customHtml = customHtml.replace(
    /<meta name="description" content=".*?">/i,
    `<meta name="description" content="${description}">`
  );
  
  // Replace OG tags
  customHtml = customHtml.replace(
    /<meta property="og:title" content=".*?">/i,
    `<meta property="og:title" content="${title}">`
  );
  customHtml = customHtml.replace(
    /<meta property="og:description" content=".*?">/i,
    `<meta property="og:description" content="${description}">`
  );
  customHtml = customHtml.replace(
    /<meta property="og:image" content=".*?">/i,
    `<meta property="og:image" content="${coverImage}">`
  );
  customHtml = customHtml.replace(
    /<meta property="og:url" content=".*?">/i,
    `<meta property="og:url" content="${url}">`
  );
  
  // Replace Twitter tags
  customHtml = customHtml.replace(
    /<meta name="twitter:title" content=".*?">/i,
    `<meta name="twitter:title" content="${title}">`
  );
  customHtml = customHtml.replace(
    /<meta name="twitter:description" content=".*?">/i,
    `<meta name="twitter:description" content="${description}">`
  );
  customHtml = customHtml.replace(
    /<meta name="twitter:image" content=".*?">/i,
    `<meta name="twitter:image" content="${coverImage}">`
  );
  customHtml = customHtml.replace(
    /<meta name="twitter:url" content=".*?">/i,
    `<meta name="twitter:url" content="${url}">`
  );
  
  // Create output directory structure for this post
  const postDistDir = path.join(blogsDistDir, slug);
  if (!fs.existsSync(postDistDir)) {
    fs.mkdirSync(postDistDir, { recursive: true });
  }
  
  // Write the file
  fs.writeFileSync(path.join(postDistDir, 'index.html'), customHtml, 'utf8');
  successCount++;
}

console.log(`Successfully generated metadata HTML for ${successCount} blog posts!`);
