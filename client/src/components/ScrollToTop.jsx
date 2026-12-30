import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { scrollToHash } from './SectionLink';

export default function ScrollToTop() {
  const { pathname, hash, search } = useLocation();

  useEffect(() => {
    if (hash) {
      const t1 = setTimeout(() => scrollToHash(hash), 60);
      const t2 = setTimeout(() => scrollToHash(hash), 500);
      return () => {
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash, search]);

  return null;
}
