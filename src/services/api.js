const API_BASE_URL = import.meta.env.VITE_API_URL || 'https://api.dzd-marketing.site/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return token ? { 'Authorization': `Bearer ${token}` } : {};
};

export const api = {
  // ── Auth ──────────────────────────────────────────────────────────────────
  signup: async (userData) => {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    return response.json();
  },
  
  login: async (credentials) => {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    return response.json();
  },

  googleAuth: async ({ code, redirect_uri }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/auth/google`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          code,
          redirect_uri: redirect_uri || 'postmessage'
        }),
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Google auth error:', error);
      return {
        success: false,
        message: 'Google authentication failed'
      };
    }
  },
  
  // ── Password Reset ────────────────────────────────────────────────────────
  forgotPassword: async (email) => {
    const response = await fetch(`${API_BASE_URL}/password-reset/send-reset-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email })
    });
    return response.json();
  },
  
  verifyResetCode: async (email, code) => {
    const response = await fetch(`${API_BASE_URL}/password-reset/verify-reset-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code })
    });
    return response.json();
  },
  
  resetPassword: async (email, code, newPassword) => {
    const response = await fetch(`${API_BASE_URL}/password-reset/update-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, code, newPassword })
    });
    return response.json();
  },
  
  // ── Account ──────────────────────────────────────────────────────────────
  updateProfile: async (data) => {
    const response = await fetch(`${API_BASE_URL}/account/profile`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify(data)
    });
    return response.json();
  },
  
  changePassword: async (data) => {
    const response = await fetch(`${API_BASE_URL}/account/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      },
      body: JSON.stringify(data)
    });
    return response.json();
  },
  
  uploadProfilePhoto: async (formData) => {
    const photoFile = formData.get('photo');
    if (!photoFile) {
      throw new Error('No photo file provided');
    }
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = async function(e) {
        try {
          const photoURL = e.target.result;
          const response = await fetch(`${API_BASE_URL}/account/photo`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              ...getAuthHeaders()
            },
            body: JSON.stringify({ photoURL })
          });
          const data = await response.json();
          resolve(data);
        } catch (error) {
          reject(error);
        }
      };
      reader.onerror = reject;
      reader.readAsDataURL(photoFile);
    });
  },
  
  // ── API Key Management ──────────────────────────────────────────────────
  getApiKey: async () => {
    const response = await fetch(`${API_BASE_URL}/account/api-key`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      }
    });
    return response.json();
  },
  
  generateApiKey: async () => {
    const response = await fetch(`${API_BASE_URL}/account/api-key/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      }
    });
    return response.json();
  },
  
  revokeApiKey: async () => {
    const response = await fetch(`${API_BASE_URL}/account/api-key/revoke`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeaders()
      }
    });
    return response.json();
  }
};
