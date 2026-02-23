// lib/config.ts
let appConfig: any = null;
let configPromise: Promise<any> | null = null;

export const loadConfig = async () => {
  if (appConfig) return appConfig;
  
  if (!configPromise) {
    configPromise = (async () => {
      const token = await auth.currentUser?.getIdToken();
      const res = await fetch('/api/hukannathuwa-palayan-huththo', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      appConfig = await res.json();
      return appConfig;
    })();
  }
  
  return configPromise;
};

export const getConfig = () => {
  if (!appConfig) {
    console.warn('Config not loaded yet. Use await loadConfig() first.');
    return null;
  }
  return appConfig;
};
