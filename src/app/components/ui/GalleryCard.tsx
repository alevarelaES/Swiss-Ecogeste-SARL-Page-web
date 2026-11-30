import { ArrowRight, Calendar, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Article } from '../../data/articles';
import { useTranslation } from 'react-i18next';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';
import { CARD_WIDTHS, srcSetFor, withWidth } from './responsiveImage';

interface GalleryCardProps {
    article: Article;
    variant?: 'standard' | 'featured';
    /** `eager` pour les cartes visibles dès l'arrivée sur la page. */
    loading?: 'lazy' | 'eager';
    /** `high` pour l'image la plus visible au chargement (première carte). */
    fetchPriority?: 'high' | 'auto';
}

const GalleryCard = ({ article, loading = 'lazy', fetchPriority }: GalleryCardProps) => {
    const { t } = useTranslation('common');
    const { getLocalizedPath } = useLocalizedPath();

    return (
        <Link
            to={getLocalizedPath(`/actualites/${article.slug}`)}
            className="flex flex-col h-full bg-white group shadow-md hover:shadow-2xl transition duration-500 border border-gray-100 overflow-hidden rounded-none hover:-translate-y-1"
        >
            {/* Image Section */}
            <div className="relative h-64 overflow-hidden rounded-none">
                {article.imageUrl && (
                    <img
                        src={withWidth(article.imageUrl, 800)}
                        srcSet={srcSetFor(article.imageUrl, CARD_WIDTHS)}
                        sizes="(min-width: 1280px) 380px, (min-width: 1024px) calc((100vw - 8rem) / 3), (min-width: 768px) calc((100vw - 5.5rem) / 2), calc(100vw - 3rem)"
                        alt=""
                        loading={loading}
                        fetchPriority={fetchPriority}
                        decoding="async"
                        width={800}
                        height={600}
                        className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                )}

                {/* Category Tag */}
                <div className="absolute top-4 left-4 bg-white/95 backdrop-blur-sm px-4 py-1.5 text-sm font-black uppercase tracking-widest text-[var(--primary)] flex items-center gap-1.5 z-10 shadow-sm rounded-none border border-gray-100">
                    <Tag size={12} aria-hidden="true" /> {article.category}
                </div>
            </div>

            {/* Content Section */}
            <div className="p-8 flex flex-col flex-grow">
                {/* Date & Meta */}
                <div className="flex items-center gap-4 text-sm text-gray-800 mb-4 font-bold uppercase tracking-tighter">
                    <span className="flex items-center gap-1.5">
                        <Calendar size={14} aria-hidden="true" className="text-[var(--primary)] opacity-50" />
                        {article.date}
                    </span>
                    {article.readTime && (
                        <span className="flex items-center gap-1.5 border-l border-gray-200 pl-4">
                            {article.readTime}
                        </span>
                    )}
                </div>

                {/* Title */}
                <h2 className="text-xl lg:text-2xl font-black text-gray-900 mb-4 line-clamp-2 leading-[1.2] group-hover:text-[var(--primary)] transition-colors">
                    {article.title}
                </h2>

                {/* Excerpt */}
                <p className="text-gray-700 text-base leading-relaxed line-clamp-3 mb-6 flex-grow">
                    {article.excerpt}
                </p>

                {/* Action */}
                <div className="text-[var(--primary)] font-black text-sm uppercase tracking-[0.2em] flex items-center mt-auto">
                    {t('blog.read_more', 'Lire la suite')}
                    <ArrowRight size={16} aria-hidden="true" className="ml-2 transition-transform group-hover:translate-x-1" />
                </div>
            </div>
        </Link>
    );
};

export default GalleryCard;
