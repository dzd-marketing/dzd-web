import React from 'react';
import { Link } from 'react-router-dom';
import { Tag, ArrowRight } from 'lucide-react';
import BlogSearchBar from './BlogSearchBar';
import { BlogPost } from './postsService';

interface BlogSidebarProps {
  recentPosts: BlogPost[];
  tags: string[];
}

const BlogSidebar: React.FC<BlogSidebarProps> = ({ recentPosts, tags }) => {
  return (
    <div className="space-y-6">
      {/* Search Widget */}
      <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-sm">
        <h3 className="text-xs font-black text-slate-900 dark:text-white mb-4 uppercase tracking-widest">
          Search
        </h3>
        <BlogSearchBar />
      </div>

      {/* Recent Posts */}
      {recentPosts.length > 0 && (
        <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-black text-slate-900 dark:text-white mb-4 uppercase tracking-widest">
            Recent Posts
          </h3>
          <div className="space-y-4">
            {recentPosts.map((post) => (
              <Link
                key={post.slug}
                to={`/blogs/${post.slug}`}
                className="flex gap-3 group"
              >
                {post.coverImage && (
                  <div className="w-16 h-14 rounded-lg overflow-hidden flex-shrink-0 bg-slate-100 dark:bg-white/5">
                    <img
                      src={post.coverImage}
                      alt={post.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-snug">
                    {post.title}
                  </p>
                  <p className="text-[10px] text-slate-400 mt-1">{post.date}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* About Widget */}
      <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-sm">
        <h3 className="text-sm font-black text-slate-900 dark:text-white mb-3">
          About DZD Blog
        </h3>
        <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-4">
          We share insights on digital marketing, social media growth, AI tools,
          and web development. Our goal is to make complex topics accessible to
          everyone.
        </p>
        <Link
          to="/about-us"
          className="text-blue-600 dark:text-blue-400 font-bold text-sm inline-flex items-center gap-1 hover:gap-2 transition-all"
        >
          Read More <ArrowRight size={15} />
        </Link>
      </div>

      {/* Topics Widget */}
      {tags.length > 0 && (
        <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-white/5 rounded-2xl p-6 shadow-sm">
          <h3 className="text-sm font-black text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Tag size={16} className="text-blue-600" /> Topics
          </h3>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Link
                key={tag}
                to={`/blogs/tag/${encodeURIComponent(tag)}`}
                className="px-3 py-1.5 bg-slate-50 dark:bg-white/5 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-white/10 rounded-full text-xs font-semibold hover:bg-blue-600 hover:text-white hover:border-blue-600 transition-all duration-200"
              >
                {tag}
              </Link>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default BlogSidebar;
