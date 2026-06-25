import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useLocation, useSearchParams } from 'react-router-dom';
import { Calendar, Eye, ArrowRight, Loader2, User, ArrowLeft, Facebook, Twitter, Linkedin, Copy, Check } from 'lucide-react';

const API_BASE_URL = 'https://dzd-blog-api.sitewasd2026.workers.dev/api';

// ========== SEO Component ==========
const BlogSEO = ({ blog }) => {
    const location = useLocation();
    const baseUrl = 'https://dzd-marketing.site';
    const url = `${baseUrl}/blogs/${blog?.slug || ''}`;
    const title = blog?.title || 'DZD Marketing Blog';
    const description = blog?.excerpt || blog?.content?.substring(0, 160) || 'Latest insights from DZD Marketing';
    const image = blog?.featured_image || 'https://dzd-marketing.site/og-image.jpg';

    useEffect(() => {
        if (!blog) return;

        // Update page title
        document.title = `${title} | DZD Marketing`;

        // Update meta tags
        const metaTags = {
            'description': description,
            'og:title': title,
            'og:description': description,
            'og:url': url,
            'og:image': image,
            'og:type': 'article',
            'og:site_name': 'DZD Marketing',
            'twitter:card': 'summary_large_image',
            'twitter:title': title,
            'twitter:description': description,
            'twitter:image': image,
            'twitter:url': url,
        };

        Object.entries(metaTags).forEach(([name, content]) => {
            let selector = `meta[name="${name}"]`;
            if (name.startsWith('og:')) {
                selector = `meta[property="${name}"]`;
            }
            let meta = document.querySelector(selector);
            if (!meta) {
                meta = document.createElement('meta');
                if (name.startsWith('og:')) {
                    meta.setAttribute('property', name);
                } else {
                    meta.setAttribute('name', name);
                }
                document.head.appendChild(meta);
            }
            meta.setAttribute('content', content);
        });

        // Update JSON-LD (Structured Data)
        const jsonLd = {
            '@context': 'https://schema.org',
            '@type': 'BlogPosting',
            'headline': title,
            'description': description,
            'image': image,
            'datePublished': blog.created_at,
            'dateModified': blog.updated_at || blog.created_at,
            'author': {
                '@type': 'Person',
                'name': blog.author || 'DZD Marketing'
            },
            'publisher': {
                '@type': 'Organization',
                'name': 'DZD Marketing',
                'logo': {
                    '@type': 'ImageObject',
                    'url': 'https://dzd-marketing.site/logo.png'
                }
            },
            'mainEntityOfPage': {
                '@type': 'WebPage',
                '@id': url
            }
        };

        let script = document.querySelector('#blog-jsonld');
        if (!script) {
            script = document.createElement('script');
            script.id = 'blog-jsonld';
            script.type = 'application/ld+json';
            document.head.appendChild(script);
        }
        script.textContent = JSON.stringify(jsonLd);

        // Canonical URL
        let canonical = document.querySelector('link[rel="canonical"]');
        if (!canonical) {
            canonical = document.createElement('link');
            canonical.rel = 'canonical';
            document.head.appendChild(canonical);
        }
        canonical.href = url;

    }, [blog, title, description, image, url]);

    return null;
};

export default function BlogsPage() {
    const navigate = useNavigate();
    const location = useLocation();
    const { slug } = useParams(); // Get slug from URL
    const [searchParams] = useSearchParams();
    const blogId = searchParams.get('id'); // Still support ?id= for backward compatibility

    const [blogs, setBlogs] = useState([]);
    const [singleBlog, setSingleBlog] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [copied, setCopied] = useState(false);

    // Determine identifier (slug from URL or id from query param)
    const identifier = slug || blogId;

    useEffect(() => {
        if (identifier) {
            fetchSingleBlog(identifier);
        } else {
            fetchAllBlogs();
        }
        window.scrollTo(0, 0);
    }, [identifier, location.pathname]);

    const fetchAllBlogs = async () => {
        setLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_BASE_URL}/blogs?limit=20`);
            const data = await response.json();
            if (data.success) {
                setBlogs(data.data || []);
            } else {
                setError('Failed to load blogs');
            }
        } catch (err) {
            console.error('Error fetching blogs:', err);
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const fetchSingleBlog = async (id) => {
        setLoading(true);
        setError('');
        try {
            const response = await fetch(`${API_BASE_URL}/blogs/${id}`);
            const data = await response.json();
            if (data.success) {
                setSingleBlog(data.data);
                // Update URL to slug if it's a blog_id
                if (data.data.slug && !slug) {
                    navigate(`/blogs/${data.data.slug}`, { replace: true });
                }
            } else {
                setError('Blog not found');
            }
        } catch (err) {
            console.error('Error fetching blog:', err);
            setError('Network error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        try {
            return new Date(dateString).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        } catch {
            return 'N/A';
        }
    };

    const truncateText = (text, maxLength = 120) => {
        if (!text) return '';
        return text.length > maxLength ? text.substring(0, maxLength) + '...' : text;
    };

    const shareUrl = singleBlog ? `https://dzd-marketing.site/blogs/${singleBlog.slug}` : '';
    const shareTitle = singleBlog?.title || 'Check out this blog';

    const handleShare = (platform) => {
        const urls = {
            facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`,
            twitter: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`,
            linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`,
        };
        if (platform === 'copy') {
            navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 3000);
            return;
        }
        window.open(urls[platform], '_blank', 'width=600,height=400');
    };

    // ========== RENDER SINGLE BLOG ==========
    if (identifier) {
        if (loading) {
            return (
                <div className="min-h-[60vh] flex items-center justify-center">
                    <Loader2 size={40} className="animate-spin text-blue-600" />
                </div>
            );
        }

        if (error || !singleBlog) {
            return (
                <div className="min-h-[60vh] flex flex-col items-center justify-center px-4">
                    <div className="text-6xl mb-4">📄</div>
                    <h2 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Blog not found</h2>
                    <p className="text-slate-500 dark:text-slate-400 mb-6">{error || 'The blog you\'re looking for doesn\'t exist'}</p>
                    <button 
                        onClick={() => navigate('/blogs')}
                        className="px-6 py-3 bg-blue-600 text-white rounded-xl font-black text-sm hover:bg-blue-700 transition-all"
                    >
                        ← Back to Blogs
                    </button>
                </div>
            );
        }

        // ========== SINGLE BLOG VIEW WITH SHARE BUTTONS ==========
        return (
            <>
                <BlogSEO blog={singleBlog} />
                <div className="bg-slate-50 dark:bg-[#020617] min-h-screen">
                    <div className="max-w-4xl mx-auto px-4 py-12 sm:py-16 lg:py-20">
                        <button 
                            onClick={() => navigate('/blogs')}
                            className="inline-flex items-center gap-2 text-sm font-bold text-slate-500 hover:text-blue-600 transition-all mb-8"
                        >
                            <ArrowLeft size={16} /> Back to all blogs
                        </button>

                        <article className="bg-white dark:bg-[#0f172a] rounded-3xl border border-slate-200 dark:border-white/5 shadow-lg overflow-hidden">
                            {singleBlog.featured_image && (
                                <div className="w-full max-h-[400px] overflow-hidden">
                                    <img 
                                        src={singleBlog.featured_image} 
                                        alt={singleBlog.title}
                                        className="w-full h-full object-cover"
                                        onError={(e) => e.target.style.display = 'none'}
                                    />
                                </div>
                            )}
                            
                            <div className="p-8 md:p-12">
                                {/* Category & Meta */}
                                <div className="flex flex-wrap items-center gap-4 mb-6">
                                    {singleBlog.category && (
                                        <span className="text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20">
                                            {singleBlog.category}
                                        </span>
                                    )}
                                    <span className="flex items-center gap-1 text-xs text-slate-400">
                                        <Calendar size={12} />
                                        {formatDate(singleBlog.created_at)}
                                    </span>
                                    <span className="flex items-center gap-1 text-xs text-slate-400">
                                        <Eye size={12} />
                                        {singleBlog.views || 0} views
                                    </span>
                                    {singleBlog.author && (
                                        <span className="flex items-center gap-1 text-xs text-slate-400">
                                            <User size={12} />
                                            {singleBlog.author}
                                        </span>
                                    )}
                                </div>

                                {/* Title */}
                                <h1 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white mb-6">
                                    {singleBlog.title}
                                </h1>

                                {/* Content */}
                                <div className="prose prose-lg dark:prose-invert max-w-none text-slate-600 dark:text-slate-300 leading-relaxed space-y-4">
                                    {singleBlog.content.split('\n').map((paragraph, index) => (
                                        paragraph.trim() && (
                                            <div key={index} dangerouslySetInnerHTML={{ __html: paragraph }} />
                                        )
                                    ))}
                                </div>

                                {/* Tags */}
                                {singleBlog.tags && JSON.parse(singleBlog.tags).length > 0 && (
                                    <div className="mt-8 pt-6 border-t border-slate-100 dark:border-white/5">
                                        <div className="flex flex-wrap gap-2">
                                            {JSON.parse(singleBlog.tags).map((tag, i) => (
                                                <span key={i} className="text-[9px] font-medium px-3 py-1 rounded-full bg-slate-100 dark:bg-white/5 text-slate-500">
                                                    #{tag}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {/* Share Section */}
                                <div className="mt-8 pt-6 border-t border-slate-100 dark:border-white/5">
                                    <div className="flex flex-wrap items-center gap-4">
                                        <span className="text-sm font-bold text-slate-600 dark:text-slate-300">Share this:</span>
                                        <button
                                            onClick={() => handleShare('facebook')}
                                            className="w-10 h-10 rounded-full bg-[#1877f2] text-white flex items-center justify-center hover:scale-110 transition-all"
                                        >
                                            <Facebook size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleShare('twitter')}
                                            className="w-10 h-10 rounded-full bg-black text-white flex items-center justify-center hover:scale-110 transition-all"
                                        >
                                            <Twitter size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleShare('linkedin')}
                                            className="w-10 h-10 rounded-full bg-[#0a66c2] text-white flex items-center justify-center hover:scale-110 transition-all"
                                        >
                                            <Linkedin size={18} />
                                        </button>
                                        <button
                                            onClick={() => handleShare('copy')}
                                            className="w-10 h-10 rounded-full bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300 flex items-center justify-center hover:scale-110 transition-all relative"
                                        >
                                            {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </article>
                    </div>
                </div>
            </>
        );
    }

    // ========== RENDER BLOG LIST ==========
    return (
        <div className="bg-slate-50 dark:bg-[#020617] min-h-screen">
            <section className="relative pt-28 sm:pt-32 pb-12 lg:pt-40 lg:pb-16 overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    <div className="text-center max-w-3xl mx-auto">
                        <div className="inline-flex items-center gap-2 bg-blue-600/10 border border-blue-600/30 px-4 py-2 rounded-full mb-6">
                            <span className="text-blue-600 text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em]">📝 OUR BLOG</span>
                        </div>
                        <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-slate-900 dark:text-white leading-[1.1] mb-6 tracking-tighter">
                            Insights & <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">Updates</span>
                        </h1>
                        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl mx-auto font-medium">
                            Stories, tips, and news from the DZD Marketing team.
                        </p>
                    </div>
                </div>
            </section>

            <section className="py-8 lg:py-12">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    {loading ? (
                        <div className="flex justify-center py-20">
                            <Loader2 size={40} className="animate-spin text-blue-600" />
                        </div>
                    ) : error ? (
                        <div className="text-center py-20">
                            <p className="text-red-500">{error}</p>
                            <button onClick={fetchAllBlogs} className="mt-4 text-blue-600 hover:underline">Try Again</button>
                        </div>
                    ) : blogs.length === 0 ? (
                        <div className="text-center py-20">
                            <div className="text-6xl mb-4">📭</div>
                            <h3 className="text-xl font-black text-slate-900 dark:text-white mb-2">No blogs yet</h3>
                            <p className="text-slate-500 dark:text-slate-400">Check back soon for new content!</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                            {blogs.map((blog) => (
                                <div 
                                    key={blog.blog_id}
                                    onClick={() => navigate(`/blogs/${blog.slug}`)}
                                    className="bg-white dark:bg-[#0f172a] rounded-3xl border border-slate-200 dark:border-white/5 shadow-lg overflow-hidden hover:shadow-xl hover:border-blue-500/30 transition-all cursor-pointer group h-full flex flex-col"
                                >
                                    {blog.featured_image && (
                                        <div className="h-48 overflow-hidden flex-shrink-0">
                                            <img 
                                                src={blog.featured_image} 
                                                alt={blog.title}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500"
                                                onError={(e) => e.target.style.display = 'none'}
                                            />
                                        </div>
                                    )}
                                    <div className="p-6 flex flex-col flex-1">
                                        {blog.category && (
                                            <span className="inline-block text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-blue-500/10 text-blue-600 border border-blue-500/20 mb-3 w-fit">
                                                {blog.category}
                                            </span>
                                        )}
                                        <h2 className="text-lg font-black text-slate-900 dark:text-white mb-2 line-clamp-2 group-hover:text-blue-600 transition-all">
                                            {blog.title}
                                        </h2>
                                        <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-3 flex-1">
                                            {truncateText(blog.excerpt || blog.content)}
                                        </p>
                                        <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100 dark:border-white/5">
                                            <div className="flex items-center gap-4 text-xs text-slate-400">
                                                <span className="flex items-center gap-1">
                                                    <Calendar size={12} />
                                                    {formatDate(blog.created_at)}
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <Eye size={12} />
                                                    {blog.views || 0}
                                                </span>
                                            </div>
                                            <span className="text-blue-500 group-hover:translate-x-1 transition-all">
                                                <ArrowRight size={16} />
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </div>
    );
}
