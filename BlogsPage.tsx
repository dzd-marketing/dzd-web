import React, { useEffect, useState } from 'react';
import './BlogsPage.css';

import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
  useLocation,
} from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import {
  Calendar,
  Clock,
  ArrowLeft,
  ArrowRight,
  User,
  Tag,
  Search,
  Github,
  Loader2,
  ChevronLeft,
  Globe,
  Twitter,
  Linkedin,
} from 'lucide-react';

import {
  getAllPosts,
  getPostBySlug,
  getPostsByTag,
  getPostsByAuthor,
  getAuthorBySlug,
  getAuthorByName,
  getRelatedPosts,
  searchPosts,
  getAllTags,
  BlogPost as BlogPostType,
  Author,
} from './postsService';

import BlogTypewriterTitle from './BlogTypewriterTitle';
import BlogSidebar from './BlogSidebar';
import BlogTableOfContents from './BlogTableOfContents';
import BlogShareButtons from './BlogShareButtons';

// ─── SEO helper ─────────────────────────────────────────────────────────────
const BlogSEO: React.FC<{ post: BlogPostType }> = ({ post }) => {
  const baseUrl = 'https://dzd-marketing.site';
  const url = `${baseUrl}/blogs/${post.slug}`;
  const image = post.coverImage || `${baseUrl}/og-image.jpg`;

  useEffect(() => {
    document.title = `${post.title} | DZD Marketing Blog`;
    const metas: Record<string, string> = {
      description: post.description,
      'og:title': post.title,
      'og:description': post.description,
      'og:url': url,
      'og:image': image,
      'og:type': 'article',
      'twitter:card': 'summary_large_image',
      'twitter:title': post.title,
      'twitter:description': post.description,
      'twitter:image': image,
    };
    Object.entries(metas).forEach(([name, content]) => {
      const selector = name.startsWith('og:')
        ? `meta[property="${name}"]`
        : `meta[name="${name}"]`;
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        name.startsWith('og:')
          ? el.setAttribute('property', name)
          : el.setAttribute('name', name);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    });
    let canonical = document.querySelector(
      'link[rel="canonical"]'
    ) as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  }, [post]);

  return null;
};

// ─── Post card (shared by listing / tag / search / author views) ─────────────
const PostCard: React.FC<{ post: BlogPostType; featured?: boolean }> = ({
  post,
  featured,
}) => (
  <Link
    to={`/blogs/${post.slug}`}
    className={`group flex flex-col bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/5 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-1 hover:border-blue-500/30 transition-all duration-300 h-full ${
      featured ? 'md:flex-row' : ''
    }`}
  >
    {post.coverImage && (
      <div
        className={`overflow-hidden flex-shrink-0 bg-slate-100 dark:bg-white/5 ${
          featured ? 'md:w-[45%] h-56 md:h-auto' : 'h-48'
        }`}
      >
        <img
          src={post.coverImage}
          alt={post.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
      </div>
    )}
    <div className="p-6 flex flex-col flex-1">
      {post.tags[0] && (
        <span className="inline-block text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20 mb-3 w-fit">
          {post.tags[0]}
        </span>
      )}
      <h2
        className={`font-black text-slate-900 dark:text-white mb-2 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug ${
          featured ? 'text-xl md:text-2xl' : 'text-lg'
        }`}
      >
        {post.title}
      </h2>
      <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 flex-1 leading-relaxed">
        {post.description}
      </p>
      <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100 dark:border-white/5">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          <span className="flex items-center gap-1">
            <Calendar size={12} />
            {post.date}
          </span>
          <span className="flex items-center gap-1">
            <Clock size={12} />
            {post.readingTime}
          </span>
        </div>
        <span className="text-blue-500 group-hover:translate-x-1 transition-transform">
          <ArrowRight size={16} />
        </span>
      </div>
    </div>
  </Link>
);

// ─── Blog HOME listing view ───────────────────────────────────────────────────
const BlogHome: React.FC = () => {
  const posts = getAllPosts();
  const tags = getAllTags();
  const recentPosts = posts.slice(0, 4);
  const [featured, ...rest] = posts;

  return (
    <div className="bg-white dark:bg-[#020617] min-h-screen">
      {/* Hero */}
      <section className="relative pt-32 sm:pt-36 md:pt-40 lg:pt-48 pb-16 lg:pb-20 overflow-hidden">
        {/* Background blobs */}
        <div className="absolute top-0 right-0 w-[600px] h-[600px] bg-gradient-to-b from-blue-50/60 dark:from-blue-900/10 to-transparent rounded-full blur-[120px] -translate-y-1/4 translate-x-1/4 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-gradient-to-t from-purple-50/60 dark:from-purple-900/10 to-transparent rounded-full blur-[100px] translate-y-1/4 -translate-x-1/4 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="text-center max-w-4xl mx-auto">
            <div className="inline-flex items-center gap-2 bg-blue-600/10 border border-blue-600/30 px-4 py-2 rounded-full mb-8">
              <span className="text-blue-600 text-[8px] sm:text-[10px] font-black uppercase tracking-[0.2em]">
                📝 DZD BLOG
              </span>
            </div>
            <BlogTypewriterTitle />
            <p className="text-base sm:text-lg text-slate-500 dark:text-slate-400 max-w-2xl mx-auto font-medium">
              Stories, tips, tutorials, and news from the DZD Marketing team.
            </p>
          </div>
        </div>
      </section>

      <section className="py-8 lg:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Main */}
            <main className="lg:col-span-8">
              {/* Featured post */}
              {featured && (
                <div className="mb-10">
                  <p className="text-[10px] font-black uppercase tracking-widest text-blue-600 mb-3">
                    ✦ Featured
                  </p>
                  <PostCard post={featured} featured />
                </div>
              )}

              {/* Post grid */}
              {rest.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  {rest.map((post) => (
                    <PostCard key={post.slug} post={post} />
                  ))}
                </div>
              )}

              {posts.length === 0 && (
                <div className="text-center py-20">
                  <div className="text-6xl mb-4">📭</div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">
                    No posts yet
                  </h3>
                  <p className="text-slate-400">Check back soon!</p>
                </div>
              )}
            </main>

            {/* Sidebar */}
            <aside className="lg:col-span-4">
              <div className="sticky top-28">
                <BlogSidebar recentPosts={recentPosts} tags={tags} />
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
};

// ─── SEARCH results view ──────────────────────────────────────────────────────
const BlogSearch: React.FC = () => {
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';
  const posts = getAllPosts();
  const results = query ? searchPosts(query) : [];
  const tags = getAllTags();

  return (
    <div className="bg-white dark:bg-[#020617] min-h-screen pt-32 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8">
            <div className="mb-8 border-b border-slate-100 dark:border-white/5 pb-8">
              <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2 flex items-center gap-3">
                <Search className="text-blue-600" size={28} /> Search Results
              </h1>
              <p className="text-slate-500 dark:text-slate-400">
                {query ? (
                  <>
                    Showing{' '}
                    <strong className="text-slate-700 dark:text-slate-200">
                      {results.length}
                    </strong>{' '}
                    results for{' '}
                    <strong className="text-blue-600">"{query}"</strong>
                  </>
                ) : (
                  'Enter a search term above.'
                )}
              </p>
            </div>

            {results.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {results.map((post) => (
                  <PostCard key={post.slug} post={post} />
                ))}
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-white/3 border border-slate-200 dark:border-white/5 rounded-2xl p-12 text-center">
                <div className="w-16 h-16 bg-slate-100 dark:bg-white/5 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
                  <Search size={28} />
                </div>
                <h2 className="text-xl font-black text-slate-900 dark:text-white mb-2">
                  No results found
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mb-6">
                  We couldn't find articles matching "{query}". Try different
                  keywords.
                </p>
                <Link
                  to="/blogs"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-colors"
                >
                  <ArrowLeft size={16} /> Back to Blog
                </Link>
              </div>
            )}
          </div>
          <aside className="lg:col-span-4">
            <div className="sticky top-28">
              <BlogSidebar recentPosts={posts.slice(0, 4)} tags={tags} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

// ─── TAG archive view ─────────────────────────────────────────────────────────
const BlogTag: React.FC = () => {
  const { tag } = useParams<{ tag: string }>();
  const decodedTag = decodeURIComponent(tag || '');
  const posts = getPostsByTag(decodedTag);
  const allPosts = getAllPosts();
  const tags = getAllTags();

  useEffect(() => {
    document.title = `#${decodedTag} | DZD Marketing Blog`;
  }, [decodedTag]);

  return (
    <div className="bg-white dark:bg-[#020617] min-h-screen pt-32 pb-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8">
            <div className="mb-8 border-b border-slate-100 dark:border-white/5 pb-8">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-500/10 text-blue-600 rounded-full mb-4">
                <Tag size={14} />
                <span className="text-xs font-black uppercase tracking-wider">
                  Tag Archive
                </span>
              </div>
              <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white mb-3">
                #{decodedTag}
              </h1>
              <p className="text-slate-500 dark:text-slate-400">
                Explore our{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {posts.length} articles
                </strong>{' '}
                tagged with {decodedTag}.
              </p>
            </div>

            {posts.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {posts.map((post) => (
                  <PostCard key={post.slug} post={post} />
                ))}
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-white/3 border border-slate-200 dark:border-white/5 rounded-2xl p-12 text-center">
                <h2 className="text-xl font-black text-slate-900 dark:text-white mb-2">
                  No articles found
                </h2>
                <p className="text-slate-500 dark:text-slate-400 mb-6">
                  We haven't written about "{decodedTag}" yet.
                </p>
                <Link
                  to="/blogs"
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-colors"
                >
                  <ArrowLeft size={16} /> Back to Blog
                </Link>
              </div>
            )}
          </div>
          <aside className="lg:col-span-4">
            <div className="sticky top-28">
              <BlogSidebar recentPosts={allPosts.slice(0, 4)} tags={tags} />
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

// ─── AUTHOR profile view ──────────────────────────────────────────────────────
const BlogAuthor: React.FC = () => {
  const { authorSlug } = useParams<{ authorSlug: string }>();
  const author = getAuthorBySlug(authorSlug || '');
  const posts = author ? getPostsByAuthor(author.name) : [];

  useEffect(() => {
    if (author) document.title = `${author.name} | DZD Marketing Blog`;
  }, [author]);

  if (!author) {
    return (
      <div className="bg-white dark:bg-[#020617] min-h-screen pt-40 pb-20 flex flex-col items-center justify-center px-4">
        <div className="text-5xl mb-4">👤</div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-3">
          Author not found
        </h2>
        <Link
          to="/blogs"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-colors"
        >
          <ArrowLeft size={16} /> Back to Blog
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white dark:bg-[#020617] min-h-screen pt-32 pb-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Author hero */}
        <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/5 rounded-3xl p-8 md:p-12 mb-12 shadow-lg flex flex-col md:flex-row items-center md:items-start gap-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-72 h-72 bg-blue-50/60 dark:bg-blue-900/10 rounded-full -translate-y-1/2 translate-x-1/3 blur-3xl pointer-events-none" />
          <div className="relative z-10 flex-shrink-0">
            <div className="w-28 h-28 md:w-36 md:h-36 rounded-full border-4 border-white dark:border-white/10 shadow-lg overflow-hidden bg-slate-100">
              <img
                src={author.avatar}
                alt={author.name}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="relative z-10 flex-1 text-center md:text-left">
            <div className="flex flex-col md:flex-row md:items-center gap-2 mb-4 justify-center md:justify-start">
              <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
                {author.name}
              </h1>
              <span className="inline-block px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 text-xs font-black uppercase tracking-wider border border-blue-500/20">
                {author.role}
              </span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 mb-6 leading-relaxed max-w-2xl mx-auto md:mx-0">
              {author.bio}
            </p>
            <div className="flex items-center justify-center md:justify-start gap-3">
              {author.socials?.twitter && (
                <a
                  href={author.socials.twitter}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full text-slate-500 hover:bg-[#1DA1F2] hover:text-white hover:border-[#1DA1F2] transition-all"
                >
                  <Twitter size={18} />
                </a>
              )}
              {author.socials?.linkedin && (
                <a
                  href={author.socials.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full text-slate-500 hover:bg-[#0A66C2] hover:text-white hover:border-[#0A66C2] transition-all"
                >
                  <Linkedin size={18} />
                </a>
              )}
              {author.socials?.github && (
                <a
                  href={author.socials.github}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full text-slate-500 hover:bg-slate-900 hover:text-white dark:hover:bg-white dark:hover:text-slate-900 transition-all"
                >
                  <Github size={18} />
                </a>
              )}
              {author.socials?.website && (
                <a
                  href={author.socials.website}
                  target="_blank"
                  rel="noreferrer"
                  className="p-2.5 bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full text-slate-500 hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all"
                >
                  <Globe size={18} />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Author posts */}
        <div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-6 flex items-center gap-3">
            Posts by {author.name}
            <span className="text-sm font-bold text-slate-400 bg-slate-100 dark:bg-white/5 px-3 py-1 rounded-full">
              {posts.length}
            </span>
          </h2>
          {posts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {posts.map((post) => (
                <PostCard key={post.slug} post={post} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-slate-50 dark:bg-white/3 rounded-2xl border border-slate-100 dark:border-white/5">
              <p className="text-slate-400 font-medium">No posts yet.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ─── Custom markdown renderers ────────────────────────────────────────────────
const makeId = (text: string) =>
  String(text)
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-');

const mdComponents: Record<string, React.ComponentType<any>> = {
  // ✅ LARGER H1 - Introduction kiyana eka mehemai
  h1: ({ children, ...p }) => (
    <h1 
      id={makeId(String(children))} 
      className="text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white mt-10 mb-6 scroll-mt-32"
      {...p}
    >
      {children}
    </h1>
  ),
  
  // ✅ LARGER H2 - Table of Contents, AI Is Becoming... kiyana ewa
  h2: ({ children, ...p }) => (
    <h2 
      id={makeId(String(children))} 
      className="text-3xl md:text-4xl font-extrabold text-slate-900 dark:text-white mt-12 mb-4 scroll-mt-32 border-b border-slate-100 dark:border-white/5 pb-3"
      {...p}
    >
      {children}
    </h2>
  ),
  
  // ✅ LARGER H3 - Subheadings
  h3: ({ children, ...p }) => (
    <h3 
      id={makeId(String(children))} 
      className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mt-8 mb-3 scroll-mt-32"
      {...p}
    >
      {children}
    </h3>
  ),
  
  // ✅ H4 - Small subheadings
  h4: ({ children, ...p }) => (
    <h4 
      id={makeId(String(children))} 
      className="text-xl md:text-2xl font-semibold text-slate-900 dark:text-white mt-6 mb-2 scroll-mt-32"
      {...p}
    >
      {children}
    </h4>
  ),

  table: ({ children }) => (
    <div className="my-6 w-full overflow-x-auto rounded-lg border border-slate-200 dark:border-white/10 shadow-sm">
      <table className="min-w-full divide-y divide-slate-200 dark:divide-white/10 text-sm">
        {children}
      </table>
    </div>
  ),
  
  p: ({ children }) => (
    <p className="text-justify leading-8 mb-5 text-slate-700 dark:text-slate-300 text-base md:text-lg">
      {children}
    </p>
  ),
  
  img: ({ src, alt }) => (
    <img
      src={src}
      alt={alt}
      className="rounded-xl shadow-sm border border-slate-100 dark:border-white/5 my-6 w-full object-cover"
    />
  ),
  
  a: ({ href, children }) => (
    <a
      href={href}
      target={href?.startsWith('http') ? '_blank' : undefined}
      rel={href?.startsWith('http') ? 'noreferrer' : undefined}
      className="text-blue-600 dark:text-blue-400 hover:underline font-medium"
    >
      {children}
    </a>
  ),
  
  code: ({ inline, className, children }: any) => {
    if (inline) {
      return (
        <code className="bg-slate-100 dark:bg-white/10 text-pink-600 dark:text-pink-400 px-1.5 py-0.5 rounded text-[0.87em] font-mono">
          {children}
        </code>
      );
    }
    return (
      <pre className="bg-slate-900 dark:bg-black/50 text-slate-100 p-5 rounded-xl overflow-x-auto text-sm font-mono my-6 border border-white/5 shadow">
        <code className={className}>{children}</code>
      </pre>
    );
  },
  
  blockquote: ({ children }) => (
    <blockquote className="border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-900/10 pl-5 py-3 pr-4 rounded-r-xl my-5 text-slate-700 dark:text-slate-300 italic text-base md:text-lg">
      {children}
    </blockquote>
  ),
  
  ul: ({ children }) => (
    <ul className="list-disc pl-6 space-y-2 text-slate-700 dark:text-slate-300 text-base md:text-lg">
      {children}
    </ul>
  ),
  
  ol: ({ children }) => (
    <ol className="list-decimal pl-6 space-y-2 text-slate-700 dark:text-slate-300 text-base md:text-lg">
      {children}
    </ol>
  ),
  
  li: ({ children }) => (
    <li className="leading-relaxed">{children}</li>
  ),
};

// ─── SINGLE post view ─────────────────────────────────────────────────────────
const SinglePostView: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const post = slug ? getPostBySlug(slug) : undefined;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [slug]);

  if (!post) {
    return (
      <div className="bg-white dark:bg-[#020617] min-h-screen pt-40 pb-20 flex flex-col items-center justify-center px-4">
        <div className="text-6xl mb-4">📄</div>
        <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-3">
          Post not found
        </h2>
        <p className="text-slate-500 dark:text-slate-400 mb-6">
          The article you're looking for doesn't exist or has been moved.
        </p>
        <button
          onClick={() => navigate('/blogs')}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 text-white font-bold rounded-xl text-sm hover:bg-blue-700 transition-colors"
        >
          <ArrowLeft size={16} /> Back to Blog
        </button>
      </div>
    );
  }

  const related = getRelatedPosts(post);
  const authorDetails = getAuthorByName(post.author);

  return (
    <>
      <BlogSEO post={post} />
      <div className="bg-white dark:bg-[#020617] min-h-screen">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            {/* Article */}
            <article className="lg:col-span-8">
              {/* Back + tags */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <Link
                  to="/blogs"
                  className="inline-flex items-center gap-2 text-sm font-bold text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  <ChevronLeft size={16} /> Back to Blog
                </Link>
                <div className="flex flex-wrap gap-2">
                  {post.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/blogs/tag/${encodeURIComponent(tag)}`}
                      className="text-xs font-bold px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400 hover:bg-blue-600 hover:text-white transition-colors"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Title & meta */}
              <header className="mb-8">
                <h1 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-black text-slate-900 dark:text-white mb-6 leading-tight tracking-tight">
                  {post.title}
                </h1>
                <div className="flex flex-wrap items-center gap-5 text-sm text-slate-400 border-b border-slate-100 dark:border-white/5 pb-6">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden ring-2 ring-blue-500/20">
                      {authorDetails?.avatar ? (
                        <img
                          src={authorDetails.avatar}
                          alt={post.author}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <User size={18} />
                        </div>
                      )}
                    </div>
                    <div>
                      <span className="block font-bold text-slate-900 dark:text-white text-sm">
                        {post.author}
                      </span>
                      <span className="text-xs">Author</span>
                    </div>
                  </div>
                  <div className="hidden sm:block w-px h-8 bg-slate-200 dark:bg-white/10" />
                  <span className="flex items-center gap-1.5">
                    <Calendar size={14} /> {post.date}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock size={14} /> {post.readingTime}
                  </span>
                </div>
              </header>

              {/* Cover image */}
              {post.coverImage && (
                <div className="relative aspect-video rounded-2xl overflow-hidden mb-10 shadow-sm border border-slate-100 dark:border-white/5">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {/* Markdown content */}
              <div
                className="
                  prose prose-base sm:prose-lg dark:prose-invert max-w-none
                  prose-headings:font-black prose-headings:text-slate-900 prose-headings:dark:text-white prose-headings:scroll-mt-32
                  prose-a:text-blue-600 prose-a:no-underline hover:prose-a:underline
                  prose-strong:text-slate-900 prose-strong:dark:text-white
                  prose-img:rounded-xl prose-img:shadow-sm
                  prose-code:text-pink-600 prose-code:dark:text-pink-400 prose-code:bg-slate-100 prose-code:dark:bg-white/10
                  prose-pre:bg-slate-900 prose-pre:dark:bg-black/60 prose-pre:rounded-xl
                  prose-blockquote:border-blue-500 prose-blockquote:bg-blue-50 prose-blockquote:dark:bg-blue-900/10
                  prose-th:bg-slate-50 prose-th:dark:bg-white/5
                "
              >
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  rehypePlugins={[rehypeRaw]}
                  components={mdComponents}
                >
                  {post.content}
                </ReactMarkdown>
              </div>

              {/* Share */}
              <BlogShareButtons title={post.title} />

              {/* Author bio */}
              <div className="mt-10 bg-slate-50 dark:bg-[#0f172a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row gap-5 items-center sm:items-start text-center sm:text-left hover:shadow-md transition-shadow">
                <div className="w-20 h-20 rounded-full overflow-hidden bg-slate-200 ring-4 ring-white dark:ring-white/5 shadow-sm flex-shrink-0">
                  {authorDetails?.avatar ? (
                    <img
                      src={authorDetails.avatar}
                      alt={post.author}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <User size={28} />
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <h3 className="text-base font-black text-slate-900 dark:text-white mb-1">
                    {post.author}
                  </h3>
                  <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-3">
                    {authorDetails?.bio ||
                      'Expert writer specializing in digital marketing and technology.'}
                  </p>
                  {authorDetails?.slug && (
                    <Link
                      to={`/blogs/author/${authorDetails.slug}`}
                      className="text-blue-600 dark:text-blue-400 text-sm font-bold inline-flex items-center gap-1 hover:gap-2 transition-all"
                    >
                      View Profile <ArrowRight size={15} />
                    </Link>
                  )}
                </div>
              </div>

              {/* Related posts */}
              {related.length > 0 && (
                <div className="mt-14">
                  <h3 className="text-xl font-black text-slate-900 dark:text-white mb-6">
                    You might also like
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
                    {related.map((rel) => (
                      <Link
                        key={rel.slug}
                        to={`/blogs/${rel.slug}`}
                        className="group block"
                      >
                        <div className="h-36 rounded-xl overflow-hidden mb-3 bg-slate-100 dark:bg-white/5">
                          <img
                            src={rel.coverImage}
                            alt={rel.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                        {rel.tags[0] && (
                          <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">
                            {rel.tags[0]}
                          </span>
                        )}
                        <h4 className="font-black text-slate-900 dark:text-white mt-1 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors text-sm leading-snug">
                          {rel.title}
                        </h4>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </article>

            {/* Sidebar TOC */}
            <aside className="lg:col-span-4 hidden lg:block">
              <div className="sticky top-28 space-y-6">
                <BlogTableOfContents content={post.content} />
                <BlogSidebar
                  recentPosts={getAllPosts().slice(0, 4)}
                  tags={getAllTags()}
                />
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
};

// ─── Root export — determines which view to render ────────────────────────────
interface BlogsPageProps {
  view?: 'home' | 'search' | 'tag' | 'author' | 'post';
}

export default function BlogsPage({ view }: BlogsPageProps) {
  switch (view) {
    case 'search':
      return <BlogSearch />;
    case 'tag':
      return <BlogTag />;
    case 'author':
      return <BlogAuthor />;
    case 'post':
      return <SinglePostView />;
    default:
      return <BlogHome />;
  }
}
