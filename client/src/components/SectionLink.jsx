import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

export function scrollToHash(hash) {
  const id = String(hash || '').replace(/^#/, '');
  if (!id) return;
  const el = document.getElementById(id);
  if (el) {
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

export default function SectionLink({ href, className, children, onClick, ...rest }) {
  const location = useLocation();
  const navigate = useNavigate();

  if (href && href.startsWith('#')) {
    const handleClick = (e) => {
      if (onClick) onClick(e);
      e.preventDefault();
      if (location.pathname !== '/') {
        navigate('/' + href);
      } else {
        scrollToHash(href);
        window.history.replaceState(null, '', href);
      }
    };
    return (
      <a href={location.pathname === '/' ? href : `/${href}`} onClick={handleClick} className={className} {...rest}>
        {children}
      </a>
    );
  }

  return (
    <Link to={href} onClick={onClick} className={className} {...rest}>
      {children}
    </Link>
  );
}
