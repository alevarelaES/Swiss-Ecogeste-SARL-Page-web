import { Link, useLocation } from 'react-router-dom';

interface NavLinkProps {
    to: string;
    children: React.ReactNode;
    className?: string; // Allow optional custom classes if needed, though we aim for consistency
    /** Lien posé sur une photo sombre : ambre clair ; sur fond blanc, ambre foncé pour le contraste. */
    onDark?: boolean;
}

const NavLink = ({ to, children, className = '', onDark = false }: NavLinkProps) => {
    const location = useLocation();
    const isActive = location.pathname === to;

    return (
        <Link
            to={to}
            aria-current={isActive ? 'page' : undefined}
            className={`inline-flex items-center min-h-11 transition-colors ${onDark ? 'hover:text-amber-400' : 'hover:text-amber-700'} ${isActive ? (onDark ? 'text-amber-400' : 'text-amber-700') : ''} ${className}`}
        >
            {children}
        </Link>
    );
};

export default NavLink;
