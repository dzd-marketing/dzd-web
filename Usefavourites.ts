import { useState, useEffect, useCallback } from 'react';

export type ProviderKey = 'default' | 'premium';

export interface FavouriteService {
  serviceId: string;
  provider: ProviderKey;
  name: string;
  rate: string | number;
  min: number;
  max: number;
  category: string;
  savedAt: string;
  stale?: boolean;
}

const STORAGE_KEY = 'dzd_favourites';

function loadFromStorage(): FavouriteService[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as FavouriteService[];
  } catch {
    return [];
  }
}

function saveToStorage(favs: FavouriteService[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(favs));
  } catch { /* storage full — ignore */ }
}

export function useFavourites() {
  const [favourites, setFavourites] = useState<FavouriteService[]>(loadFromStorage);

  // Persist on every change
  useEffect(() => { saveToStorage(favourites); }, [favourites]);

  const isFavourite = useCallback((serviceId: string, provider: ProviderKey) =>
    favourites.some(f => f.serviceId === serviceId && f.provider === provider),
    [favourites]
  );

  const addFavourite = useCallback((service: Omit<FavouriteService, 'savedAt' | 'stale'>) => {
    setFavourites(prev => {
      if (prev.some(f => f.serviceId === service.serviceId && f.provider === service.provider))
        return prev;
      return [...prev, { ...service, savedAt: new Date().toISOString() }];
    });
  }, []);

  const removeFavourite = useCallback((serviceId: string, provider: ProviderKey) => {
    setFavourites(prev => prev.filter(f => !(f.serviceId === serviceId && f.provider === provider)));
  }, []);

  const toggleFavourite = useCallback((service: Omit<FavouriteService, 'savedAt' | 'stale'>) => {
    if (isFavourite(service.serviceId, service.provider)) {
      removeFavourite(service.serviceId, service.provider);
    } else {
      addFavourite(service);
    }
  }, [isFavourite, addFavourite, removeFavourite]);

  const clearStale = useCallback(() => {
    setFavourites(prev => prev.filter(f => !f.stale));
  }, []);

  /**
   * validateFavourites — call this on the favourites page after loading live services.
   * Marks any saved service that no longer exists in the live list as stale.
   */
  const validateFavourites = useCallback((
    liveDefaultServices: any[],
    livePremiumServices: any[]
  ) => {
    setFavourites(prev => prev.map(fav => {
      const liveList = fav.provider === 'premium' ? livePremiumServices : liveDefaultServices;
      const exists = liveList.some(s => s.service.toString() === fav.serviceId);
      return { ...fav, stale: !exists };
    }));
  }, []);

  return {
    favourites,
    isFavourite,
    addFavourite,
    removeFavourite,
    toggleFavourite,
    clearStale,
    validateFavourites,
    count: favourites.length,
  };
}
