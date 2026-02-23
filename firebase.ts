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
import { loadConfig } from './lib/config';

// Create app variable but don't initialize yet
let app: any = null;
let auth: any = null;
let db: any = null;

// Initialize function
const initialize = async () => {
  const config = await loadConfig();
  
  const firebaseConfig = {
    apiKey: config.FIREBASE_API_KEY,
    authDomain: config.FIREBASE_AUTH_DOMAIN,
    projectId: config.FIREBASE_PROJECT_ID,
    storageBucket: config.FIREBASE_STORAGE_BUCKET,
    messagingSenderId: config.FIREBASE_MESSAGING_SENDER_ID,
    appId: config.FIREBASE_APP_ID,
    measurementId: config.FIREBASE_MEASUREMENT_ID
  };

  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
  
  return { app, auth, db };
};

// Start initialization immediately
const initPromise = initialize();

// Export the same auth and db but they'll be populated when ready
export { auth, db };

// Helper to ensure initialized
const ensureInit = async () => {
  if (!app) {
    await initPromise;
  }
  return { app, auth, db };
};

// Collection reference - now async
export const getOrdersCollection = async () => {
  await ensureInit();
  return collection(db, 'orders');
};

/**
 * Save a new order to Firestore after successful API order placement
 */
export const saveOrderToFirestore = async (userId: string, orderData: any) => {
  await ensureInit();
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
  await ensureInit();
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
 * Update an order's status from SMM API response
 */
export const updateOrderStatus = async (orderDocId: string, statusData: any) => {
  await ensureInit();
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
  await ensureInit();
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
  await ensureInit();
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
  await ensureInit();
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
  await ensureInit();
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
