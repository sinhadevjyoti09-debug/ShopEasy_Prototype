/**
 * ShopEasy Products Module
 * Handles product listing, search, filter, and product detail page.
 */

document.addEventListener('DOMContentLoaded', () => {
    const productGrid = document.getElementById('product-grid');
    const productDetail = document.getElementById('product-detail');

    if (productGrid) {
        loadProducts();
        setupSearchAndFilters();
    }

    if (productDetail) {
        loadProductDetail();
    }
});


/**
 * Load and display all products
 */
async function loadProducts(params = {}) {
    const grid = document.getElementById('product-grid');
    const countEl = document.getElementById('product-count');
    
    if (!grid) return;

    // Show loading skeletons
    grid.innerHTML = Array(8).fill(0).map(() => 
        '<div class="skeleton skeleton-card"></div>'
    ).join('');

    try {
        const data = await API.getProducts(params);
        const products = data.products;

        if (countEl) {
            countEl.textContent = `${products.length} products`;
        }

        if (products.length === 0) {
            grid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: var(--text-muted);">
                    <div style="font-size: 3rem; margin-bottom: 16px;">🔍</div>
                    <h3 style="color: var(--text-secondary); margin-bottom: 8px;">No products found</h3>
                    <p>Try adjusting your search or filter criteria.</p>
                </div>
            `;
            return;
        }

        grid.innerHTML = products.map(product => createProductCard(product)).join('');
    } catch (error) {
        console.error('Failed to load products:', error);
        grid.innerHTML = `
            <div style="grid-column: 1/-1; text-align: center; padding: 60px 20px; color: var(--danger);">
                <h3>Failed to load products</h3>
                <p>Please make sure the server is running on port 8000.</p>
                <button class="btn btn-primary" onclick="loadProducts()" style="margin-top: 16px;">Retry</button>
            </div>
        `;
    }
}


/**
 * Create a product card HTML
 */
function createProductCard(product) {
    const stockClass = product.stock <= 0 ? 'out' : product.stock < 10 ? 'low' : '';
    const stockText = product.stock <= 0 ? 'Out of Stock' : 
                      product.stock < 10 ? `Only ${product.stock} left` : 'In Stock';

    return `
        <div class="product-card" id="product-${product.id}">
            <a href="product.html?id=${product.id}" class="product-image">
                <img src="${getImageUrl(product.image)}" alt="${product.name}" 
                     onerror="this.parentElement.innerHTML='<div class=\\'product-image-placeholder\\'>📦</div>'">
                <span class="product-category">${product.category}</span>
            </a>
            <div class="product-info">
                <a href="product.html?id=${product.id}" class="product-name">${product.name}</a>
                <p class="product-desc">${product.description}</p>
                <div class="product-footer">
                    <span class="product-price">${formatPrice(product.price)}</span>
                    <span class="stock-info ${stockClass}">${stockText}</span>
                </div>
            </div>
            <div class="card-actions">
                <button class="btn btn-primary btn-sm btn-block" 
                        onclick="handleAddToCart(${product.id})" 
                        ${product.stock <= 0 ? 'disabled' : ''}>
                    🛒 Add to Cart
                </button>
            </div>
        </div>
    `;
}


/**
 * Handle add to cart from product listing
 */
async function handleAddToCart(productId) {
    if (!API.isLoggedIn()) {
        showToast('Please login to add items to cart', 'error');
        setTimeout(() => window.location.href = 'login.html', 1000);
        return;
    }

    try {
        await API.addToCart(productId, 1);
        showToast('Added to cart!', 'success');
        updateNavbar(); // Update cart count
    } catch (error) {
        showToast(error.error || 'Failed to add to cart', 'error');
    }
}


/**
 * Setup search and filter functionality
 */
function setupSearchAndFilters() {
    const searchInput = document.getElementById('search-input');
    const categorySelect = document.getElementById('category-filter');
    const sortSelect = document.getElementById('sort-filter');
    const minPrice = document.getElementById('min-price');
    const maxPrice = document.getElementById('max-price');
    const categoryTags = document.querySelectorAll('.category-tag');

    let searchTimeout;

    function applyFilters() {
        const params = {};

        if (searchInput && searchInput.value.trim()) {
            params.search = searchInput.value.trim();
        }
        if (categorySelect && categorySelect.value) {
            params.category = categorySelect.value;
        }
        if (sortSelect && sortSelect.value) {
            params.sort = sortSelect.value;
        }
        if (minPrice && minPrice.value) {
            params.min_price = minPrice.value;
        }
        if (maxPrice && maxPrice.value) {
            params.max_price = maxPrice.value;
        }

        // Check active category tag
        const activeTag = document.querySelector('.category-tag.active');
        if (activeTag && activeTag.dataset.category) {
            params.category = activeTag.dataset.category;
        }

        loadProducts(params);
    }

    // Search with debounce
    if (searchInput) {
        searchInput.addEventListener('input', () => {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(applyFilters, 400);
        });
    }

    // Filter selects
    if (categorySelect) categorySelect.addEventListener('change', applyFilters);
    if (sortSelect) sortSelect.addEventListener('change', applyFilters);

    // Price range
    if (minPrice) minPrice.addEventListener('change', applyFilters);
    if (maxPrice) maxPrice.addEventListener('change', applyFilters);

    // Category tags
    categoryTags.forEach(tag => {
        tag.addEventListener('click', () => {
            // Remove active from all
            categoryTags.forEach(t => t.classList.remove('active'));
            
            // If clicking same tag, deselect
            if (tag.dataset.category === (categorySelect ? categorySelect.value : '')) {
                tag.classList.remove('active');
                if (categorySelect) categorySelect.value = '';
            } else {
                tag.classList.add('active');
                if (categorySelect) categorySelect.value = tag.dataset.category;
            }
            
            applyFilters();
        });
    });
}


/**
 * Load product detail page
 */
async function loadProductDetail() {
    const container = document.getElementById('product-detail');
    if (!container) return;

    const urlParams = new URLSearchParams(window.location.search);
    const productId = urlParams.get('id');

    if (!productId) {
        container.innerHTML = '<p style="text-align:center;padding:40px;">Product not found.</p>';
        return;
    }

    container.innerHTML = '<div class="spinner"></div>';

    try {
        const data = await API.getProduct(productId);
        const product = data.product;

        const stockClass = product.stock <= 0 ? 'out-of-stock' : product.stock < 10 ? 'low-stock' : 'in-stock';
        const stockText = product.stock <= 0 ? 'Out of Stock' : 
                          product.stock < 10 ? `Only ${product.stock} left in stock` : `${product.stock} in stock`;

        container.innerHTML = `
            <div class="product-gallery">
                <img src="${getImageUrl(product.image)}" alt="${product.name}"
                     onerror="this.parentElement.innerHTML='<div class=\\'product-image-placeholder\\' style=\\'height:400px;font-size:5rem;\\'>📦</div>'">
            </div>
            <div class="product-details">
                <div class="breadcrumb">
                    <a href="index.html">Home</a> → <a href="index.html?category=${product.category}">${product.category}</a> → ${product.name}
                </div>
                <h1>${product.name}</h1>
                <span class="detail-category">${product.category}</span>
                <div class="detail-price">${formatPrice(product.price)}</div>
                <p class="detail-description">${product.description}</p>
                <div class="detail-stock ${stockClass}">
                    ${product.stock > 0 ? '✓' : '✕'} ${stockText}
                </div>
                <div class="quantity-selector">
                    <label>Quantity:</label>
                    <div class="quantity-input">
                        <button onclick="changeQuantity(-1)" id="qty-minus">−</button>
                        <input type="number" id="detail-quantity" value="1" min="1" max="${product.stock}" readonly>
                        <button onclick="changeQuantity(1)" id="qty-plus">+</button>
                    </div>
                </div>
                <div class="detail-actions">
                    <button class="btn btn-primary btn-lg" onclick="addToCartDetail(${product.id})" 
                            ${product.stock <= 0 ? 'disabled' : ''}>
                        🛒 Add to Cart
                    </button>
                    <button class="btn btn-accent btn-lg" onclick="buyNow(${product.id})"
                            ${product.stock <= 0 ? 'disabled' : ''}>
                        ⚡ Buy Now
                    </button>
                </div>
            </div>
        `;

        // Update page title
        document.title = `${product.name} — ShopEasy`;

    } catch (error) {
        container.innerHTML = `
            <div style="grid-column:1/-1;text-align:center;padding:60px;">
                <h2>Product not found</h2>
                <p style="color:var(--text-muted);margin:16px 0;">The product you're looking for doesn't exist or has been removed.</p>
                <a href="index.html" class="btn btn-primary">← Back to Shop</a>
            </div>
        `;
    }
}


/**
 * Change quantity on detail page
 */
function changeQuantity(delta) {
    const input = document.getElementById('detail-quantity');
    if (!input) return;
    
    let value = parseInt(input.value) + delta;
    const max = parseInt(input.max) || 100;
    
    if (value < 1) value = 1;
    if (value > max) value = max;
    
    input.value = value;
}


/**
 * Add to cart from detail page
 */
async function addToCartDetail(productId) {
    if (!API.isLoggedIn()) {
        showToast('Please login to add items to cart', 'error');
        setTimeout(() => window.location.href = 'login.html', 1000);
        return;
    }

    const quantity = parseInt(document.getElementById('detail-quantity').value) || 1;
    
    try {
        await API.addToCart(productId, quantity);
        showToast(`Added ${quantity} item(s) to cart!`, 'success');
        updateNavbar();
    } catch (error) {
        showToast(error.error || 'Failed to add to cart', 'error');
    }
}


/**
 * Buy now - add to cart and go to checkout
 */
async function buyNow(productId) {
    if (!API.isLoggedIn()) {
        showToast('Please login to continue', 'error');
        setTimeout(() => window.location.href = 'login.html', 1000);
        return;
    }

    const quantity = parseInt(document.getElementById('detail-quantity').value) || 1;
    
    try {
        await API.addToCart(productId, quantity);
        window.location.href = 'checkout.html';
    } catch (error) {
        showToast(error.error || 'Failed to process', 'error');
    }
}
