
import { ArrowRight, Calendar, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { getArticles as getHardcodedArticles } from '../../data/articles';
import { useTranslation } from 'react-i18next';
import { useLocalizedPath } from '../../hooks/useLocalizedPath';
import { getArticles as getSanityArticles } from '../../../sanity/client';
import { useSanityContent } from '../../../sanity/useSanityContent';
import { CARD_WIDTHS, srcSetFor, withWidth } from '../ui/responsiveImage';

interface Article {
    id: string;
    title: string;
    excerpt: string;
    category: string;
    date: string;
    readTime: string;
    imageUrl: string;
    slug: string;
}

const LOCALE_BY_LANG: Record<'fr' | 'en' | 'de', string> = {
    fr: 'fr-CH',
    en: 'en-GB',
    de: 'de-CH',
};

const formatArticleDate = (publishedAt: string, lang: 'fr' | 'en' | 'de') => {
    const parsed = new Date(publishedAt);
    if (Number.isNaN(parsed.getTime())) return '';
    return parsed.toLocaleDateString(LOCALE_BY_LANG[lang], {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: 'UTC',
    });
};

const getFallbackArticles = (lang: string): Article[] => getHardcodedArticles(lang).slice(0, 3);

const ArticlesSection = () => {
    const { t, i18n } = useTranslation('common');
    const { getLocalizedPath } = useLocalizedPath();
    const lang = i18n.language.startsWith('de') ? 'de' : i18n.language.startsWith('en') ? 'en' : 'fr';

    const articles = useSanityContent<Article[], any[]>(
        `articles:${lang}`,
        () => getSanityArticles(lang),
        getFallbackArticles(lang),
        (result) => {
            const fallbackArticles = getFallbackArticles(lang);
            const mapped = result
                .map((article: any, index: number) => ({
                    id: article._id || fallbackArticles[index]?.id || `${index}`,
                    title: article.title || fallbackArticles[index]?.title || '',
                    excerpt: article.excerpt || fallbackArticles[index]?.excerpt || '',
                    category: article.category || fallbackArticles[index]?.category || '',
                    date: article.publishedAt
                        ? formatArticleDate(article.publishedAt, lang)
                        : (fallbackArticles[index]?.date || ''),
                    readTime: article.readTime || fallbackArticles[index]?.readTime || '',
                    imageUrl: article.imageUrl || fallbackArticles[index]?.imageUrl || '',
                    slug: article.slug || fallbackArticles[index]?.slug || '',
                }))
                .filter((article: Article) => article.slug && article.title);
            return mapped.length > 0 ? mapped : null;
        }
    );

    return (
        <section id="articles" className="py-12 md:py-16 bg-[#FBF6EA]">
            <div className="max-w-7xl mx-auto px-6">
                <div className="flex flex-wrap justify-between items-end gap-x-4 gap-y-1 mb-6 md:mb-8">
                    <div className="max-w-2xl min-w-0">
                        <div className="flex items-center gap-4 mb-4">
                            <span className="h-[2px] w-12 bg-amber-500"></span>
                            <span className="text-amber-700 font-bold tracking-widest uppercase text-sm">
                                {t('blog.label')}
                            </span>
                        </div>
                        <h2 className="text-[1.75rem] md:text-4xl font-extrabold text-gray-900 leading-tight">
                            {t('blog.title')}
                        </h2>
                    </div>
                    <Link to={getLocalizedPath('/actualites')} className="flex shrink-0 items-center min-h-11 text-[var(--primary)] font-semibold hover:underline underline-offset-4">
                        <span className="hidden sm:inline">{t('blog.view_all')}</span>
                        <span className="sm:hidden">{t('blog.view_all_short')}</span>
                        <ArrowRight size={18} aria-hidden="true" className="ml-1.5" />
                    </Link>
                </div>

                {/* Grille (2 colonnes, 3 dès 1024 px) ; rangée qui défile au doigt sur petit écran tactile (theme.css).
                    En deux colonnes, le troisième article est caché : « Tout voir » mène à la liste complète. */}
                <ul className="rangee-cartes lg:grid-cols-3">
                    {articles.map((article, index) => (
                        <li key={article.id} className={index >= 2 ? 'rangee-cartes__masquee-intermediaire' : undefined}>
                            <Link
                                to={getLocalizedPath(`/actualites/${article.slug}`)}
                                state={{ from: getLocalizedPath('/#articles') }}
                                className="bg-white rounded-none overflow-hidden transition group flex flex-col h-full border border-gray-200 shadow-sm hover:shadow-md hover:border-[var(--primary)]/40"
                            >
                                <div className="relative h-40 md:h-44 overflow-hidden rounded-none">
                                    {article.imageUrl && (
                                        <img
                                            src={withWidth(article.imageUrl, 800)}
                                            srcSet={srcSetFor(article.imageUrl, CARD_WIDTHS)}
                                            sizes="(min-width: 1280px) 400px, (min-width: 1024px) calc((100vw - 6rem) / 3), (min-width: 640px) calc((100vw - 4.5rem) / 2), calc(100vw - 3rem)"
                                            alt=""
                                            loading="lazy"
                                            decoding="async"
                                            width={800}
                                            height={600}
                                            className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                                        />
                                    )}
                                    <div className="absolute top-3 left-3 bg-white px-3 py-1 rounded-none text-xs font-bold uppercase tracking-widest text-[var(--primary)] flex items-center gap-1.5 z-10">
                                        <Tag size={12} aria-hidden="true" /> {article.category}
                                    </div>
                                </div>
                                <div className="p-5 md:p-6 flex flex-col flex-grow">
                                    <div className="flex items-center gap-4 text-sm text-gray-700 mb-3 font-medium">
                                        <span className="flex items-center gap-1.5"><Calendar size={14} aria-hidden="true" className="text-[var(--primary)] opacity-50" /> {article.date}</span>
                                        {article.readTime ? <span>{article.readTime}</span> : null}
                                    </div>
                                    <h3 className="text-lg md:text-xl font-bold text-gray-900 mb-2 line-clamp-2 leading-snug group-hover:text-[var(--primary)] transition-colors">
                                        {article.title}
                                    </h3>
                                    <p className="text-gray-700 text-base leading-relaxed line-clamp-3 mb-5 flex-grow">
                                        {article.excerpt}
                                    </p>
                                    <div className="text-[var(--primary)] font-bold text-sm uppercase tracking-widest flex items-center mt-auto">
                                        {t('blog.read_more')} <ArrowRight size={16} aria-hidden="true" className="ml-2 transition-transform group-hover:translate-x-1" />
                                    </div>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

export default ArticlesSection;
