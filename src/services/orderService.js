const API_BASE_URL = import.meta.env.VITE_API_URL;

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const orderService = {
  // Get all orders for a user
  getUserOrders: async (userId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/orders/user/${userId}`, {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        }
      });
      if (!response.ok) throw new Error('Failed to fetch orders');
      const data = await response.json();
      
      // Map MySQL column names to React expected field names
      return data.filter((order) => order.provider !== 'checkout').map((order) => ({
        id: order.id,
        orderId: order.order_id,
        serviceName: order.service_name,
        serviceId: order.service_id,
        provider: order.provider,
        quantity: order.quantity,
        charge: order.charge,
        currency: order.currency,
        link: order.link,
        start_count: order.start_count,
        remains: order.remains,
        status: order.status,
        created_at: order.created_at,
        updated_at: order.updated_at,
        refundedAmount: order.refunded_amount
      }));
    } catch (error) {
      console.error('Error fetching orders:', error);
      return [];
    }
  },

  // Get single order by ID
  getOrderById: async (orderId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/orders/${orderId}`, {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        }
      });
      if (!response.ok) throw new Error('Failed to fetch order');
      const order = await response.json();
      return {
        id: order.id,
        orderId: order.order_id,
        serviceName: order.service_name,
        serviceId: order.service_id,
        provider: order.provider,
        quantity: order.quantity,
        charge: order.charge,
        currency: order.currency,
        link: order.link,
        start_count: order.start_count,
        remains: order.remains,
        status: order.status,
        created_at: order.created_at,
        updated_at: order.updated_at,
        refundedAmount: order.refunded_amount
      };
    } catch (error) {
      console.error('Error fetching order:', error);
      return null;
    }
  },

  // Save new order
  saveOrderToMySQL: async (userId, orderData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/orders`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify({
          userId,
          ...orderData
        })
      });
      if (!response.ok) throw new Error('Failed to save order');
      return response.json();
    } catch (error) {
      console.error('Error saving order:', error);
      throw error;
    }
  },

  // Update order status
  updateOrderStatus: async (orderId, updateData) => {
    try {
      const response = await fetch(`${API_BASE_URL}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        },
        body: JSON.stringify(updateData)
      });
      if (!response.ok) throw new Error('Failed to update order status');
      return response.json();
    } catch (error) {
      console.error('Error updating order status:', error);
      throw error;
    }
  },

  // Get order statistics
  getOrderStats: async (userId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/orders/stats/${userId}`, {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        }
      });
      if (!response.ok) throw new Error('Failed to fetch order stats');
      return response.json();
    } catch (error) {
      console.error('Error fetching order stats:', error);
      return { total: 0, active: 0, completed: 0 };
    }
  },

  // Get recent orders (limit 5)
  getRecentOrders: async (userId) => {
    try {
      const response = await fetch(`${API_BASE_URL}/orders/recent/${userId}`, {
        headers: {
          'Content-Type': 'application/json',
          ...getAuthHeaders()
        }
      });
      if (!response.ok) throw new Error('Failed to fetch recent orders');
      const data = await response.json();
      return data.filter((order) => order.provider !== 'checkout').map((order) => ({
        id: order.id,
        orderId: order.order_id,
        serviceName: order.service_name,
        serviceId: order.service_id,
        provider: order.provider,
        quantity: order.quantity,
        charge: order.charge,
        currency: order.currency,
        link: order.link,
        start_count: order.start_count,
        remains: order.remains,
        status: order.status,
        created_at: order.created_at,
        updated_at: order.updated_at,
        refundedAmount: order.refunded_amount
      }));
    } catch (error) {
      console.error('Error fetching recent orders:', error);
      return [];
    }
  }
};
