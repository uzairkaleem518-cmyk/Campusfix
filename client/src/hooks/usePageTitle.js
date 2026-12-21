// Sets the browser tab title for the current page, e.g. "Log in · CampusFix".
import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · CampusFix` : 'CampusFix';
  }, [title]);
}
