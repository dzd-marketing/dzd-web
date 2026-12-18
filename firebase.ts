import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { 
  getFirestore, 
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
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: (import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyC28aF8yv5f0jEOP2XnnYbQkkdj8ehUpxo"),
  authDomain: (import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "dzd-marketing.firebaseapp.com"),
  projectId: (import.meta.env.VITE_FIREBASE_PROJECT_ID || "dzd-marketing"),
  storageBucket: (import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "dzd-marketing.firebasestorage.app"),
  messagingSenderId: (import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "784291112534"),
  appId: (import.meta.env.VITE_FIREBASE_APP_ID || "1:784291112534:web:1c499259b8bcb82faafdf7"),
  measurementId: (import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-46S7J6JFP5")
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Services
export const auth = getAuth(app);
export const db = getFirestore(app);

// ============================================
// FIRESTORE ORDERS HELPER FUNCTIONS
// ============================================

// Collection reference
export const ordersCollection = collection(db, 'orders');

/**
 * Save a new order to Firestore after successful API order placement
 * FIXED: Added provider field to save
 */
export const saveOrderToFirestore = async (userId: string, orderData: any) => {
  try {
    const orderPayload = {
      userId: userId,
      orderId: orderData.orderId,           // from SMM API
      provider: orderData.provider || 'default', // ✅ FIXED: Added provider field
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

    console.log('💾 Saving order with provider:', orderPayload.provider); // Debug log
    
    const docRef = await addDoc(ordersCollection, orderPayload);
    return { id: docRef.id, ...orderPayload };
  } catch (error) {
    console.error("Error saving order to Firestore:", error);
    throw error;
  }
};

/**
 * Get all orders for a specific user
 * FIXED: Ensure provider field exists with fallback
 */
export const getUserOrders = async (userId: string) => {
  try {
    const q = query(
      ordersCollection,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const orders: any[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      orders.push({
        id: doc.id,
        ...data,
        // ✅ FIXED: Add fallback for orders missing provider field
        provider: data.provider || 'default',
        // Convert Firestore timestamps to ISO strings for easy display
        createdAt: data.createdAt?.toDate?.().toISOString() || null,
        updatedAt: data.updatedAt?.toDate?.().toISOString() || null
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
 * FIXED: Never update the charge field - preserve original website charge
 */
export const updateOrderStatus = async (orderDocId: string, statusData: any) => {
  try {
    const orderRef = doc(db, 'orders', orderDocId);
    
    // Get current order data first to preserve original charge
    const orderSnap = await getDoc(orderRef);
    const originalCharge = orderSnap.exists() ? orderSnap.data().charge : null;
    
    const updatePayload: any = {
      status: statusData.status,
      updatedAt: serverTimestamp()
    };
    
    // Only update these fields if they exist in the response
    if (statusData.remains !== undefined) updatePayload.remains = statusData.remains;
    if (statusData.start_count !== undefined) updatePayload.start_count = statusData.start_count;
    if (statusData.currency !== undefined) updatePayload.currency = statusData.currency;
    if (statusData.refundedAmount !== undefined) updatePayload.refundedAmount = statusData.refundedAmount;
    
    // ✅ IMPORTANT: NEVER update charge - preserve the original website charge
    // if (statusData.charge !== undefined) updatePayload.charge = statusData.charge; // ❌ REMOVED
    
    // Ensure charge is preserved
    if (originalCharge) updatePayload.charge = originalCharge;
    
    // Ensure provider is preserved
    const currentProvider = orderSnap.exists() ? orderSnap.data().provider : null;
    if (currentProvider) updatePayload.provider = currentProvider;
    
    await updateDoc(orderRef, updatePayload);
    return true;
  } catch (error) {
    console.error("Error updating order status:", error);
    throw error;
  }
};

/**
 * Delete an order (if needed - refund/cancel scenario)
 */
export const deleteOrder = async (orderDocId: string) => {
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
  try {
    const orderRef = doc(db, 'orders', orderDocId);
    const orderSnap = await getDoc(orderRef);
    
    if (orderSnap.exists()) {
      const data = orderSnap.data();
      return {
        id: orderSnap.id,
        ...data,
        provider: data.provider || 'default', // ✅ Fallback for missing provider
        createdAt: data.createdAt?.toDate?.().toISOString() || null,
        updatedAt: data.updatedAt?.toDate?.().toISOString() || null
      };
    }
    return null;
  } catch (error) {
    console.error("Error fetching order:", error);
    throw error;
  }
};

/**
 * Get orders by status (for filtering)
 */
export const getUserOrdersByStatus = async (userId: string, status: string) => {
  try {
    const q = query(
      ordersCollection,
      where('userId', '==', userId),
      where('status', '==', status),
      orderBy('createdAt', 'desc')
    );
    
    const querySnapshot = await getDocs(q);
    const orders: any[] = [];
    
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      orders.push({
        id: doc.id,
        ...data,
        provider: data.provider || 'default', // ✅ Fallback for missing provider
        createdAt: data.createdAt?.toDate?.().toISOString() || null,
        updatedAt: data.updatedAt?.toDate?.().toISOString() || null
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
  try {
    // Using Promise.all for parallel updates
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
