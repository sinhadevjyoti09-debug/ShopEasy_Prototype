/**
 * ShopEasy Checkout Module
 * Handles order summary display and order placement.
 */

document.addEventListener('DOMContentLoaded', () => {
    const checkoutContainer = document.getElementById('checkout-container');
    const confirmationContainer = document.getElementById('confirmation-container');

    if (checkoutContainer) {
        loadCheckout();
    }

    if (confirmationContainer) {
        loadConfirmation();
    }
});


/**
 * Load checkout page with order summary
 */
async function loadCheckout() {
    const container = document.getElementById('checkout-container');
    if (!container) return;

    if (!API.isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }

    container.innerHTML = '<div class="spinner" style="grid-column:1/-1;"></div>';

    try {
        const data = await API.getCart();

        if (data.items.length === 0) {
            container.innerHTML = `
                <div style="grid-column:1/-1;text-align:center;padding:60px;">
                    <h2>Your cart is empty</h2>
                    <p style="color:var(--text-muted);margin:16px 0;">Add some items before checking out.</p>
                    <a href="index.html" class="btn btn-primary btn-lg">Browse Products</a>
                </div>
            `;
            return;
        }

        const user = API.getUser();
        const tax = data.total * 0.18;
        const grandTotal = data.total + tax;

        const orderItemsHtml = data.items.map(item => `
            <div class="order-item-mini">
                <div>
                    <strong>${item.product.name}</strong>
                    <span class="item-qty"> × ${item.quantity}</span>
                </div>
                <span>${formatPrice(item.subtotal)}</span>
            </div>
        `).join('');

        container.innerHTML = `
            <div class="checkout-form">
                <h2>📍 Shipping Information</h2>
                <div id="form-error" class="alert alert-error" style="display:none;"></div>
                <form id="checkout-form" onsubmit="placeOrder(event)">
                    <div class="form-row">
                        <div class="form-group">
                            <label for="ship-name">Full Name</label>
                            <input type="text" id="ship-name" value="${user ? user.name : ''}" required>
                        </div>
                        <div class="form-group">
                            <label for="ship-phone">Phone Number</label>
                            <input type="tel" id="ship-phone" placeholder="Enter phone number" required>
                        </div>
                    </div>
                    <div class="form-group">
                        <label for="ship-address">Street Address</label>
                        <input type="text" id="ship-address" placeholder="Enter your street address" required>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="ship-city">City</label>
                            <input type="text" id="ship-city" placeholder="City" required>
                        </div>
                        <div class="form-group">
                            <label for="ship-state">State</label>
                            <input type="text" id="ship-state" placeholder="State" required>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="ship-zip">PIN Code</label>
                            <input type="text" id="ship-zip" placeholder="PIN Code" required>
                        </div>
                        <div class="form-group">
                            <label for="ship-country">Country</label>
                            <input type="text" id="ship-country" value="India" readonly>
                        </div>
                    </div>

                    <h2 style="margin-top: 24px;">💳 Payment Method</h2>
                    <div class="form-group">
                        <div style="display:flex;flex-direction:column;gap:10px;margin-top:8px;">
                            <label style="display:flex;align-items:center;gap:10px;padding:12px;border:2px solid var(--gray-200);border-radius:var(--radius-md);cursor:pointer;">
                                <input type="radio" name="payment" value="cod" checked>
                                <span>💵 Cash on Delivery</span>
                            </label>
                            <label style="display:flex;align-items:center;gap:10px;padding:12px;border:2px solid var(--gray-200);border-radius:var(--radius-md);cursor:pointer;">
                                <input type="radio" name="payment" value="upi">
                                <span>📱 UPI Payment</span>
                            </label>
                            <label style="display:flex;align-items:center;gap:10px;padding:12px;border:2px solid var(--gray-200);border-radius:var(--radius-md);cursor:pointer;">
                                <input type="radio" name="payment" value="card">
                                <span>💳 Credit/Debit Card</span>
                            </label>
                        </div>
                    </div>

                    <button type="submit" class="btn btn-accent btn-lg btn-block" id="place-order-btn">
                        🛍️ Place Order — ${formatPrice(grandTotal)}
                    </button>
                </form>
            </div>

            <div class="order-summary-card">
                <h2>Order Summary</h2>
                ${orderItemsHtml}
                <hr style="border:none;border-top:1px solid var(--gray-200);margin:16px 0;">
                <div class="summary-row">
                    <span>Subtotal</span>
                    <span>${formatPrice(data.total)}</span>
                </div>
                <div class="summary-row">
                    <span>Shipping</span>
                    <span style="color:var(--success);">Free</span>
                </div>
                <div class="summary-row">
                    <span>Tax (18% GST)</span>
                    <span>${formatPrice(tax)}</span>
                </div>
                <div class="summary-row total">
                    <span>Total</span>
                    <span>${formatPrice(grandTotal)}</span>
                </div>
            </div>
        `;

    } catch (error) {
        console.error('Error loading checkout:', error);
        container.innerHTML = `
            <div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--danger);">
                <h3>Failed to load checkout</h3>
                <button class="btn btn-primary" onclick="loadCheckout()">Retry</button>
            </div>
        `;
    }
}


/**
 * Place order
 */
async function placeOrder(event) {
    event.preventDefault();

    const btn = document.getElementById('place-order-btn');
    const errorDiv = document.getElementById('form-error');

    // Basic form validation
    const form = document.getElementById('checkout-form');
    const requiredFields = form.querySelectorAll('input[required]');
    let valid = true;

    requiredFields.forEach(field => {
        if (!field.value.trim()) {
            field.classList.add('error');
            valid = false;
        } else {
            field.classList.remove('error');
        }
    });

    if (!valid) {
        if (errorDiv) {
            errorDiv.textContent = 'Please fill in all required fields.';
            errorDiv.style.display = 'block';
        }
        return;
    }

    btn.disabled = true;
    btn.textContent = 'Processing order...';
    if (errorDiv) errorDiv.style.display = 'none';

    try {
        const data = await API.checkout();
        
        // Store order in sessionStorage for confirmation page
        sessionStorage.setItem('last_order', JSON.stringify(data.order));
        
        showToast('Order placed successfully!', 'success');
        window.location.href = 'confirmation.html';

    } catch (error) {
        const message = error.error || 'Failed to place order. Please try again.';
        if (errorDiv) {
            errorDiv.textContent = message;
            errorDiv.style.display = 'block';
        }
        showToast(message, 'error');
        btn.disabled = false;
        btn.textContent = '🛍️ Place Order';
    }
}


/**
 * Load order confirmation page
 */
function loadConfirmation() {
    const container = document.getElementById('confirmation-container');
    if (!container) return;

    const orderData = sessionStorage.getItem('last_order');
    
    if (!orderData) {
        container.innerHTML = `
            <div class="confirmation-card">
                <h2>No order found</h2>
                <p style="color:var(--text-muted);margin:16px 0;">There's no recent order to display.</p>
                <a href="index.html" class="btn btn-primary btn-lg">Go to Shop</a>
            </div>
        `;
        return;
    }

    const order = JSON.parse(orderData);

    const itemsHtml = (order.items || []).map(item => `
        <div class="detail-row">
            <span>${item.product_name || item.product?.name || 'Item'} × ${item.quantity}</span>
            <span>${formatPrice(item.subtotal || (item.price * item.quantity))}</span>
        </div>
    `).join('');

    container.innerHTML = `
        <div class="confirmation-card">
            <div class="success-icon">✓</div>
            <h1>Order Confirmed!</h1>
            <p class="order-id">Order #${order.id} • ${order.created_at || new Date().toLocaleDateString()}</p>
            <p style="color:var(--text-secondary);">
                Thank you for your purchase! Your order has been placed successfully.
            </p>
            <div class="confirmation-details">
                ${itemsHtml}
                <div class="detail-row total">
                    <span>Total</span>
                    <span>${formatPrice(order.total_price)}</span>
                </div>
                <div class="detail-row" style="margin-top:12px;">
                    <span>Status</span>
                    <span style="color:var(--success);font-weight:600;">✓ ${order.status || 'Confirmed'}</span>
                </div>
            </div>
            <div style="margin-top:24px;display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
                <a href="index.html" class="btn btn-primary btn-lg">Continue Shopping</a>
            </div>
        </div>
    `;

    // Clear the stored order
    sessionStorage.removeItem('last_order');
}
