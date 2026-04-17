/**
 * ShopEasy Cart Module
 * Handles cart display, quantity updates, and remove operations.
 */

document.addEventListener('DOMContentLoaded', () => {
    const cartContainer = document.getElementById('cart-container');
    if (cartContainer) {
        loadCart();
    }
});


/**
 * Load and display cart items
 */
async function loadCart() {
    const container = document.getElementById('cart-container');
    if (!container) return;

    if (!API.isLoggedIn()) {
        container.innerHTML = `
            <div class="cart-empty" style="grid-column: 1/-1;">
                <div class="empty-icon">🔒</div>
                <h2>Please login to view your cart</h2>
                <p>You need to be logged in to manage your cart.</p>
                <a href="login.html" class="btn btn-primary btn-lg">Sign In</a>
            </div>
        `;
        return;
    }

    container.innerHTML = '<div class="spinner" style="grid-column:1/-1;"></div>';

    try {
        const data = await API.getCart();

        if (data.items.length === 0) {
            container.innerHTML = `
                <div class="cart-empty" style="grid-column: 1/-1;">
                    <div class="empty-icon">🛒</div>
                    <h2>Your cart is empty</h2>
                    <p>Looks like you haven't added any items to your cart yet.</p>
                    <a href="index.html" class="btn btn-primary btn-lg">Start Shopping</a>
                </div>
            `;
            return;
        }

        const itemsHtml = data.items.map(item => createCartItemHtml(item)).join('');
        
        container.innerHTML = `
            <div class="cart-items">
                <h2 style="margin-bottom: 16px;">Shopping Cart (${data.count} items)</h2>
                ${itemsHtml}
            </div>
            <div class="cart-summary">
                <h2>Order Summary</h2>
                <div class="summary-row">
                    <span>Subtotal (${data.count} items)</span>
                    <span>${formatPrice(data.total)}</span>
                </div>
                <div class="summary-row">
                    <span>Shipping</span>
                    <span style="color: var(--success);">Free</span>
                </div>
                <div class="summary-row">
                    <span>Tax</span>
                    <span>${formatPrice(data.total * 0.18)}</span>
                </div>
                <div class="summary-row total">
                    <span>Total</span>
                    <span>${formatPrice(data.total * 1.18)}</span>
                </div>
                <a href="checkout.html" class="btn btn-accent btn-lg btn-block" style="margin-top: 20px;">
                    Proceed to Checkout →
                </a>
                <a href="index.html" class="btn btn-outline btn-block" style="margin-top: 10px;">
                    ← Continue Shopping
                </a>
            </div>
        `;

    } catch (error) {
        console.error('Failed to load cart:', error);
        container.innerHTML = `
            <div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--danger);">
                <h3>Failed to load cart</h3>
                <p>Please make sure the server is running.</p>
                <button class="btn btn-primary" onclick="loadCart()">Retry</button>
            </div>
        `;
    }
}


/**
 * Create cart item HTML
 */
function createCartItemHtml(item) {
    return `
        <div class="cart-item" id="cart-item-${item.id}">
            <div class="item-image">
                <a href="product.html?id=${item.product.id}">
                    <img src="${getImageUrl(item.product.image)}" alt="${item.product.name}"
                         onerror="this.src=''; this.parentElement.innerHTML='📦'">
                </a>
            </div>
            <div class="item-info">
                <h3><a href="product.html?id=${item.product.id}">${item.product.name}</a></h3>
                <p>${item.product.category}</p>
            </div>
            <div class="item-price">${formatPrice(item.product.price)}</div>
            <div class="quantity-input">
                <button onclick="updateCartQuantity(${item.id}, ${item.quantity - 1})">−</button>
                <input type="number" value="${item.quantity}" readonly>
                <button onclick="updateCartQuantity(${item.id}, ${item.quantity + 1})">+</button>
            </div>
            <div class="item-subtotal">${formatPrice(item.subtotal)}</div>
            <button class="btn btn-icon btn-outline" onclick="removeCartItem(${item.id})" title="Remove">
                🗑️
            </button>
        </div>
    `;
}


/**
 * Update quantity of a cart item
 */
async function updateCartQuantity(itemId, newQuantity) {
    if (newQuantity < 1) {
        removeCartItem(itemId);
        return;
    }

    try {
        await API.updateCartItem(itemId, newQuantity);
        loadCart(); // Reload cart
        updateNavbar();
    } catch (error) {
        showToast(error.error || 'Failed to update cart', 'error');
    }
}


/**
 * Remove an item from cart
 */
async function removeCartItem(itemId) {
    try {
        await API.removeCartItem(itemId);
        showToast('Item removed from cart', 'info');
        loadCart(); // Reload cart
        updateNavbar();
    } catch (error) {
        showToast(error.error || 'Failed to remove item', 'error');
    }
}
