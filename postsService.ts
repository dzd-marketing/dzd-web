/**
 * postsService.ts
 * 
 * Loads all Markdown posts from /posts/*.md using Vite's import.meta.glob with ?raw query.
 * This replaces the gray-matter / server-only blogService.ts from the blog-test1 Next.js project.
 * Runs entirely in the browser with zero server dependency.
 */

import { parseFrontmatter } from './lib/frontmatter';

// Eagerly import all markdown files as raw strings
const postModules = import.meta.glob('./posts/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  content: string;
  author: string;
  date: string;
  tags: string[];
  coverImage: string;
  readingTime: string;
}

export interface Author {
  slug: string;
  name: string;
  role: string;
  bio: string;
  avatar: string;
  socials?: {
    twitter?: string;
    linkedin?: string;
    github?: string;
    website?: string;
  };
}

// Static authors list (from public/authors.json in blog-test1)
export const authors: Author[] = [
  {
    slug: 'Danuka',
    name: 'Danuka Dissanayake',
    role: 'Owner',
    bio: 'The core team behind DZD Marketing. We are passionate about making technology accessible, providing high-quality resources for developers and creators, and exploring the cutting edge of AI.',
    avatar: 'https://www.quizontal.online/assets/profile.jpeg',
    socials: {
      twitter: 'https://twitter.com/dzdmarketing',
      website: 'https://dzd-marketing.site',
    },
  },
    {
    slug: 'Zanta',
    name: 'Akash Kavindu',
    role: 'Senior UI/UX Designer',
    bio: 'Backend Developer with a passion for scalable architecture, efficient APIs, and the evolution of AI. I build the hidden engine behind modern applications—ensuring speed, security, and seamless performance',
    avatar: 'https://www.quizontal.online/assets/profile.jpeg',
    socials: {
      twitter: 'https://raw.githubusercontent.com/dzd-marketing/dzd-web/refs/heads/main/public/authors/akash.png?token=GHSAT0AAAAAAEDSXM4KUHVTVWQMVLOV3NPY2TB7D2Q',
      website: 'https://dzd-marketing.site',
    },
  },
  {
    slug: 'design-guru',
    name: 'Design Guru',
    role: 'Senior UI/UX Designer',
    bio: 'Obsessed with pixels, whitespace, and accessibility. With over 10 years of experience in product design, I write about design systems and modern frontend development.',
    avatar: 'https://picsum.photos/id/64/200/200',
    socials: {
      linkedin: 'https://linkedin.com',
      github: 'https://github.com',
    },
  },
];

// Parse and cache posts on first call
let _cachedPosts: BlogPost[] | null = null;

export const getAllPosts = (): BlogPost[] => {
  if (_cachedPosts) return _cachedPosts;

  const posts = Object.entries(postModules)
    .map(([filepath, rawContent]) => {
      const filename = filepath.split('/').pop()!;
      const slug = filename.replace(/\.md$/, '');
      const { data, content } = parseFrontmatter(rawContent);

      return {
        slug,
        title: data.title || 'Untitled',
        description: data.description || '',
        content,
        author: data.author || 'Anonymous',
        date: data.date
          ? new Date(data.date).toISOString().split('T')[0]
          : new Date().toISOString().split('T')[0],
        tags: Array.isArray(data.tags) ? data.tags : [],
        coverImage: data.coverImage || '',
        readingTime: data.readingTime || '5 min read',
      } as BlogPost;
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  _cachedPosts = posts;
  return posts;
};

export const getPostBySlug = (slug: string): BlogPost | undefined =>
  getAllPosts().find((p) => p.slug === slug);

export const getPostsByTag = (tag: string): BlogPost[] => {
  const normalized = tag.toLowerCase();
  return getAllPosts().filter((p) =>
    p.tags.some((t) => t.toLowerCase() === normalized)
  );
};

export const getPostsByAuthor = (authorName: string): BlogPost[] =>
  getAllPosts().filter(
    (p) => p.author.toLowerCase() === authorName.toLowerCase()
  );

export const getAuthorBySlug = (slug: string): Author | undefined =>
  authors.find((a) => a.slug === slug);

export const getAuthorByName = (name: string): Author | undefined =>
  authors.find((a) => a.name.toLowerCase() === name.toLowerCase());

export const getRelatedPosts = (currentPost: BlogPost, limit = 3): BlogPost[] =>
  getAllPosts()
    .filter((p) => p.slug !== currentPost.slug)
    .map((p) => ({
      post: p,
      score: p.tags.filter((t) => currentPost.tags.includes(t)).length,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((item) => item.post);

export const searchPosts = (query: string): BlogPost[] => {
  const q = query.toLowerCase();
  return getAllPosts().filter(
    (p) =>
      p.title.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.content.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
  );
};

export const getAllTags = (): string[] =>
  Array.from(new Set(getAllPosts().flatMap((p) => p.tags))).slice(0, 20);
