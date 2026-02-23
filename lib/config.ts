// lib/config.ts
let appConfig: any = null;
let configPromise: Promise<any> | null = null;
let firebaseConfigPromise: Promise<any> | null = null;
let publicConfigPromise: Promise<any> | null = null; // 👈 ADD THIS

// Special function for Firebase only (no auth required)
export const loadFirebaseConfig = async () => {
  if (firebaseConfigPromise) return firebaseConfigPromise;
  
  firebaseConfigPromise = (async () => {
    try {
      // For Firebase init, we don't need auth token
      const res = await fetch('/api/hukannathuwa-palayan-huththo', {
        headers: {
          'X-Firebase-Init': 'true' // Tell API this is for Firebase
        }
      });
      
      if (!res.ok) {
        throw new Error('Failed to load Firebase config');
      }
      
      const config = await res.json();
      return config;
    } catch (error) {
      console.error('Firebase config loading failed:', error);
      firebaseConfigPromise = null;
      throw error;
    }
  })();
  
  return firebaseConfigPromise;
};

// 👈 NEW FUNCTION for public pages (login, signup, landing)
export const loadPublicConfig = async () => {
  if (publicConfigPromise) return publicConfigPromise;
  
  publicConfigPromise = (async () => {
    try {
      const res = await fetch('/api/hukannathuwa-palayan-huththo', {
        headers: {
          'X-Public-Access': 'true' // Tell API this is a public request
        }
      });
      
      if (!res.ok) {
        throw new Error('Failed to load public config');
      }
      
      const config = await res.json();
      return config;
    } catch (error) {
      console.error('Public config loading failed:', error);
      publicConfigPromise = null;
      throw error;
    }
  })();
  
  return publicConfigPromise;
};

// Original loadConfig for other parts of your app (requires auth)
export const loadConfig = async () => {
  if (appConfig) return appConfig;
  
  if (!configPromise) {
    configPromise = (async () => {
      try {
        // Dynamically import auth to avoid circular dependency
        const { auth } = await import('../firebase');
        
        // Wait for auth to be ready
        const token = await new Promise((resolve) => {
          const unsubscribe = auth.onAuthStateChanged(async (user) => {
            unsubscribe();
            if (user) {
              const token = await user.getIdToken();
              resolve(token);
            } else {
              resolve(null);
            }
          });
        });

        const res = await fetch('/api/hukannathuwa-palayan-huththo', {
          headers: token ? { 'Authorization': `Bearer ${token}` } : {}
        });
        
        if (!res.ok) {
          throw new Error('Failed to load config');
        }
        
        appConfig = await res.json();
        return appConfig;
      } catch (error) {
        console.error('Config loading failed:', error);
        configPromise = null;
        throw error;
      }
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
