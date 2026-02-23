import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { 
  getFirestore, 
  collection, 
  addDoc, 
  query, 
  where, 
  getDocs, 
  orderBy, 
  serverTimestamp,
  doc,
  updateDoc,
  deleteDoc,
  Timestamp,
  getDoc 
} from "firebase/firestore";

import { loadFirebaseConfig } from './lib/config';

const firebasePromise = (async () => {
  const config = await loadFirebaseConfig();
  
  const firebaseConfig = {
    apiKey: config.FIREBASE_API_KEY,
    authDomain: config.FIREBASE_AUTH_DOMAIN,
    projectId: config.FIREBASE_PROJECT_ID,
    storageBucket: config.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: config.FIREBASE_MESSAGING_SENDER_ID,
    appId: config.FIREBASE_APP_ID,
    measurementId: config.FIREBASE_MEASUREMENT_ID
  };

  const app = initializeApp(firebaseConfig);
  const auth = getAuth(app);
  const db = getFirestore(app);
  
  return { app, auth, db };
})();

// Create proxy objects that will forward calls once initialized
const createAuthProxy = () => {
  const proxy = new Proxy({}, {
    get(target, prop) {
      // For onAuthStateChanged, we need to handle it specially
      if (prop === 'onAuthStateChanged') {
        return (callback: (user: any) => void) => {
          // Set up the listener once Firebase is initialized
          let unsubscribe: (() => void) | null = null;
          
          firebasePromise.then(({ auth }) => {
            unsubscribe = auth.onAuthStateChanged(callback);
          });
          
          // Return a function that will unsubscribe once initialized
          return () => {
            if (unsubscribe) {
              unsubscribe();
            }
          };
        };
      }
      
      // For other methods, return a function that returns a promise
      return (...args: any[]) => {
        return firebasePromise.then(({ auth }) => {
          return auth[prop](...args);
        });
      };
    }
  });
  return proxy;
};

// Update the createDbProxy function in firebase.ts
const createDbProxy = () => {
  const proxy = new Proxy({}, {
    get(target, prop) {
      // Handle doc() method specially
      if (prop === 'doc') {
        return (...args: any[]) => {
          return firebasePromise.then(({ db }) => {
            return db.doc(...args);
          });
        };
      }
      
      // Handle collection() method
      if (prop === 'collection') {
        return (...args: any[]) => {
          return firebasePromise.then(({ db }) => {
            return db.collection(...args);
          });
        };
      }
      
      // For all other methods
      return (...args: any[]) => {
        return firebasePromise.then(({ db }) => {
          return db[prop](...args);
        });
      };
    }
  });
  return proxy;
};

// Export proxy objects that work immediately
export const auth = createAuthProxy();
export const db = createDbProxy();
export let app: any = null;

// Also set real values when ready for internal use
firebasePromise.then((result) => {
  app = result.app;
  console.log('🔥 Firebase initialized');
});

// Collection reference - use a function that waits
export const getOrdersCollection = async () => {
  const { db } = await firebasePromise;
  return collection(db, 'orders');
};

/**
 * Save a new order to Firestore
 */
export const saveOrderToFirestore = async (userId: string, orderData: any) => {
  const { db } = await firebasePromise;
  try {
    const ordersRef = collection(db, 'orders');
    const orderPayload = {
      userId: userId,
      orderId: orderData.orderId,
      serviceId: orderData.serviceId,
      serviceName: orderData.serviceName,
      link: orderData.link,
      quantity: orderData.quantity,
      charge: orderData.charge,
      date: orderData.date || new Date().toISOString(),
      status: orderData.status || 'Pending',
      remains: orderData.remains || orderData.quantity,
      start_count: orderData.start_count || '0',
      currency: orderData.currency || 'USD',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    const docRef = await addDoc(ordersRef, orderPayload);
    return { id: docRef.id, ...orderPayload };
  } catch (error) {
    console.error("Error saving order to Firestore:", error);
    throw error;
  }
};

/**
 * Get all orders for a specific user
 */
export const getUserOrders = async (userId: string) => {
  const { db } = await firebasePromise;
  try {
    const ordersRef = collection(db, 'orders');
    const q = query(
      ordersRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const orders: any[] = [];
    
    querySnapshot.forEach((doc) => {
      orders.push({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.().toISOString() || null,
        updatedAt: doc.data().updatedAt?.toDate?.().toISOString() || null
      });
    });
    
    return orders;
  } catch (error) {
    console.error("Error fetching user orders:", error);
    throw error;
  }
};

/**
 * Update an order's status
 */
export const updateOrderStatus = async (orderDocId: string, statusData: any) => {
  const { db } = await firebasePromise;
  try {
    const orderRef = doc(db, 'orders', orderDocId);
    await updateDoc(orderRef, {
      status: statusData.status,
      remains: statusData.remains,
      charge: statusData.charge,
      start_count: statusData.start_count,
      currency: statusData.currency,
      updatedAt: serverTimestamp()
    });
    return true;
  } catch (error) {
    console.error("Error updating order status:", error);
    throw error;
  }
};

/**
 * Delete an order
 */
export const deleteOrder = async (orderDocId: string) => {
  const { db } = await firebasePromise;
  try {
    const orderRef = doc(db, 'orders', orderDocId);
    await deleteDoc(orderRef);
    return true;
  } catch (error) {
    console.error("Error deleting order:", error);
    throw error;
  }
};

/**
 * Get a single order by Firestore document ID
 */
export const getOrderById = async (orderDocId: string) => {
  const { db } = await firebasePromise;
  try {
    const orderRef = doc(db, 'orders', orderDocId);
    const orderSnap = await getDoc(orderRef);
    
    if (orderSnap.exists()) {
      return {
        id: orderSnap.id,
        ...orderSnap.data(),
        createdAt: orderSnap.data().createdAt?.toDate?.().toISOString() || null,
        updatedAt: orderSnap.data().updatedAt?.toDate?.().toISOString() || null
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching order:", error);
    throw error;
  }
};

/**
 * Get orders by status
 */
export const getUserOrdersByStatus = async (userId: string, status: string) => {
  const { db } = await firebasePromise;
  try {
    const ordersRef = collection(db, 'orders');
    const q = query(
      ordersRef,
      where('userId', '==', userId),
      where('status', '==', status),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const orders: any[] = [];
    
    querySnapshot.forEach((doc) => {
      orders.push({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate?.().toISOString() || null,
        updatedAt: doc.data().updatedAt?.toDate?.().toISOString() || null
      });
    });
    
    return orders;
  } catch (error) {
    console.error("Error fetching orders by status:", error);
    throw error;
  }
};

/**
 * Batch update multiple orders statuses
 */
export const batchUpdateOrderStatuses = async (updates: { orderDocId: string, statusData: any }[]) => {
  await firebasePromise;
  try {
    const updatePromises = updates.map(update => 
      updateOrderStatus(update.orderDocId, update.statusData)
    );
    
    await Promise.all(updatePromises);
    return true;
  } catch (error) {
    console.error("Error batch updating orders:", error);
    throw error;
  }
};

// ============================================
// EXPORT EVERYTHING
// ============================================
export {
  collection,
  addDoc,
  query,
  where,
  getDocs,
  getDoc,
  orderBy,
  serverTimestamp,
  doc,
  updateDoc,
  deleteDoc,
  Timestamp
};

export default app;
