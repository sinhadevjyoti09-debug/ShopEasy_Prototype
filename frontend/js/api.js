/**
 * ShopEasy API Helper Module
 * Centralized fetch wrapper with authentication token handling.
 */

const API = {
    BASE_URL: 'http://localhost:8000/api',

    /**
     * Get the auth token from localStorage
     */
    getToken() {
        return localStorage.getItem('shopeasy_token');
    },

    /**
     * Get the current user from localStorage
     */
    getUser() {
        const user = localStorage.getItem('shopeasy_user');
        return user ? JSON.parse(user) : null;
    },

    /**
     * Check if user is logged in
     */
    isLoggedIn() {
        return !!this.getToken();
    },

    /**
     * Check if user is admin
     */
    isAdmin() {
        const user = this.getUser();
        return user && user.is_admin;
    },

    /**
     * Save auth data to localStorage
     */
    saveAuth(token, user) {
        localStorage.setItem('shopeasy_token', token);
        localStorage.setItem('shopeasy_user', JSON.stringify(user));
    },

    /**
     * Clear auth data (logout)
     */
    clearAuth() {
        localStorage.removeItem('shopeasy_token');
        localStorage.removeItem('shopeasy_user');
    },

    /**
     * Make an API request
     */
    async request(endpoint, options = {}) {
        const url = `${this.BASE_URL}${endpoint}`;
        const headers = {
            'Content-Type': 'application/json',
            ...options.headers,
        };

        // Add auth token if available
        const token = this.getToken();
        if (token) {
            headers['Authorization'] = `Bearer ${token}`;
        }

        try {
            const response = await fetch(url, {
                ...options,
                headers,
            });

            const data = await response.json();

            if (!response.ok) {
                throw { status: response.status, ...data };
            }

            return data;
        } catch (error) {
            if (error.status === 401) {
                this.clearAuth();
                // Don't redirect if already on login/register page
                if (!window.location.pathname.includes('login') && 
                    !window.location.pathname.includes('register')) {
                    showToast('Session expired. Please login again.', 'error');
                }
            }
            throw error;
        }
    },

    // ---- AUTH ----
    async register(name, email, password) {
        return this.request('/register/', {
            method: 'POST',
            body: JSON.stringify({ name, email, password }),
        });
    },

    async login(email, password) {
        return this.request('/login/', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
    },

    // ---- PRODUCTS ----
    async getProducts(params = {}) {
        const query = new URLSearchParams(params).toString();
        return this.request(`/products/${query ? '?' + query : ''}`);
    },

    async getProduct(id) {
        return this.request(`/products/${id}/`);
    },

    // ---- CART ----
    async getCart() {
        return this.request('/cart/');
    },

    async addToCart(productId, quantity = 1) {
        return this.request('/cart/', {
            method: 'POST',
            body: JSON.stringify({ product_id: productId, quantity }),
        });
    },

    async updateCartItem(itemId, quantity) {
        return this.request(`/cart/${itemId}/`, {
            method: 'PUT',
            body: JSON.stringify({ quantity }),
        });
    },

    async removeCartItem(itemId) {
        return this.request(`/cart/${itemId}/`, {
            method: 'DELETE',
        });
    },

    // ---- ORDERS ----
    async checkout() {
        return this.request('/checkout/', {
            method: 'POST',
        });
    },

    async getOrders() {
        return this.request('/orders/');
    },

    async getOrder(id) {
        return this.request(`/orders/${id}/`);
    },

    // ---- ADMIN ----
    async addProduct(productData) {
        return this.request('/admin/products/', {
            method: 'POST',
            body: JSON.stringify(productData),
        });
    },

    async updateProduct(id, productData) {
        return this.request(`/admin/products/${id}/`, {
            method: 'PUT',
            body: JSON.stringify(productData),
        });
    },

    async deleteProduct(id) {
        return this.request(`/admin/products/${id}/`, {
            method: 'DELETE',
        });
    },
};


/* =============================================
   TOAST NOTIFICATION SYSTEM
   ============================================= */

function showToast(message, type = 'info', duration = 3000) {
    let container = document.querySelector('.toast-container');
    if (!container) {
        container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
    }

    const icons = {
        success: '✓',
        error: '✕',
        info: 'ℹ',
    };

    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span> ${message}`;
    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease forwards';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}


/* =============================================
   NAVBAR UI UPDATES
   ============================================= */

function updateNavbar() {
    const user = API.getUser();
    const cartCount = document.getElementById('cart-count');
    const authLinks = document.getElementById('auth-links');
    const userActions = document.getElementById('user-actions');

    if (authLinks && userActions) {
        if (user) {
            authLinks.style.display = 'none';
            userActions.style.display = 'flex';
            const greeting = userActions.querySelector('.user-greeting');
            if (greeting) {
                greeting.innerHTML = `Hi, <strong>${user.name.split(' ')[0]}</strong>`;
            }

            // Show admin link if admin
            const adminLink = document.getElementById('admin-link');
            if (adminLink) {
                adminLink.style.display = user.is_admin ? 'flex' : 'none';
            }
        } else {
            authLinks.style.display = 'flex';
            userActions.style.display = 'none';
        }
    }

    // Update cart count
    if (cartCount && API.isLoggedIn()) {
        API.getCart().then(data => {
            cartCount.textContent = data.count || 0;
            cartCount.style.display = data.count > 0 ? 'flex' : 'none';
        }).catch(() => {
            cartCount.style.display = 'none';
        });
    } else if (cartCount) {
        cartCount.style.display = 'none';
    }
}

/**
 * Get product image URL (with fallback)
 */
function getImageUrl(imageName) {
    return `images/${imageName}`;
}

/**
 * Format price in INR
 */
function formatPrice(price) {
    return `₹${Number(price).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/**
 * Mobile menu toggle
 */
function setupMobileMenu() {
    const toggle = document.querySelector('.menu-toggle');
    const nav = document.querySelector('.navbar-nav');

    if (toggle && nav) {
        toggle.addEventListener('click', () => {
            nav.classList.toggle('open');
        });

        // Close menu when clicking a link
        nav.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                nav.classList.remove('open');
            });
        });
    }
}

// Initialize navbar on page load
document.addEventListener('DOMContentLoaded', () => {
    updateNavbar();
    setupMobileMenu();
});
