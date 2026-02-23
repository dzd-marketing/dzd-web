let appConfig: any = null;

export const loadConfig = async () => {
  if (appConfig) return appConfig;
  
  const token = await auth.currentUser?.getIdToken();
  const res = await fetch('/api/hukannathuwa-palayan-huththo', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  
  appConfig = await res.json();
  return appConfig;
};

export const getConfig = () => appConfig;
