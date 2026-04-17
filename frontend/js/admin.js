/**
 * ShopEasy Admin Module
 * Handles admin panel for product CRUD operations.
 */

document.addEventListener('DOMContentLoaded', () => {
    const adminContainer = document.getElementById('admin-container');
    if (adminContainer) {
        checkAdminAccess();
    }
});


/**
 * Check if user has admin access
 */
function checkAdminAccess() {
    if (!API.isLoggedIn()) {
        window.location.href = 'login.html';
        return;
    }

    if (!API.isAdmin()) {
        document.getElementById('admin-container').innerHTML = `
            <div style="text-align:center;padding:60px;grid-column:1/-1;">
                <div style="font-size:4rem;margin-bottom:16px;">🔒</div>
                <h2>Access Denied</h2>
                <p style="color:var(--text-muted);margin:16px 0;">You don't have admin privileges.</p>
                <a href="index.html" class="btn btn-primary">Back to Shop</a>
            </div>
        `;
        return;
    }

    loadAdminPanel();
}


/**
 * Load admin panel with product list and form
 */
async function loadAdminPanel() {
    const container = document.getElementById('admin-container');
    if (!container) return;

    try {
        const data = await API.getProducts();
        const products = data.products;

        const productListHtml = products.map(p => `
            <div class="admin-product-item" id="admin-product-${p.id}">
                <div class="item-thumb">
                    <img src="${getImageUrl(p.image)}" alt="${p.name}"
                         onerror="this.parentElement.innerHTML='📦'">
                </div>
                <div class="item-details">
                    <h3>${p.name}</h3>
                    <p>${formatPrice(p.price)} • ${p.category} • Stock: ${p.stock}</p>
                </div>
                <div class="item-actions">
                    <button class="btn btn-sm btn-outline" onclick="editProduct(${p.id})" title="Edit">✏️</button>
                    <button class="btn btn-sm btn-danger" onclick="deleteProduct(${p.id})" title="Delete">🗑️</button>
                </div>
            </div>
        `).join('');

        container.innerHTML = `
            <div class="admin-form-card">
                <h2 id="form-title">➕ Add New Product</h2>
                <div id="admin-form-error" class="alert alert-error" style="display:none;"></div>
                <div id="admin-form-success" class="alert alert-success" style="display:none;"></div>
                <form id="admin-product-form" onsubmit="handleProductSubmit(event)">
                    <input type="hidden" id="product-edit-id" value="">
                    <div class="form-group">
                        <label for="product-name">Product Name *</label>
                        <input type="text" id="product-name" placeholder="Enter product name" required>
                    </div>
                    <div class="form-group">
                        <label for="product-description">Description</label>
                        <textarea id="product-description" rows="3" placeholder="Product description" style="width:100%;padding:12px;border:2px solid var(--gray-200);border-radius:var(--radius-md);font-family:inherit;resize:vertical;"></textarea>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="product-price">Price (₹) *</label>
                            <input type="number" id="product-price" step="0.01" min="1" placeholder="0.00" required>
                        </div>
                        <div class="form-group">
                            <label for="product-stock">Stock *</label>
                            <input type="number" id="product-stock" min="0" value="100" required>
                        </div>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="product-category">Category</label>
                            <select id="product-category">
                                <option value="Electronics">Electronics</option>
                                <option value="Clothing">Clothing</option>
                                <option value="Home">Home</option>
                                <option value="Books">Books</option>
                                <option value="Sports">Sports</option>
                                <option value="General">General</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label for="product-image">Image Filename</label>
                            <input type="text" id="product-image" value="default.jpg" placeholder="image.jpg">
                        </div>
                    </div>
                    <div style="display:flex;gap:10px;">
                        <button type="submit" class="btn btn-primary btn-block" id="submit-btn">Add Product</button>
                        <button type="button" class="btn btn-outline" onclick="resetForm()" style="display:none;" id="cancel-btn">Cancel</button>
                    </div>
                </form>
            </div>

            <div>
                <h2 style="margin-bottom:16px;">📦 Products (${products.length})</h2>
                <div class="admin-product-list">
                    ${productListHtml}
                </div>
            </div>
        `;

    } catch (error) {
        container.innerHTML = `
            <div style="grid-column:1/-1;text-align:center;padding:40px;color:var(--danger);">
                <h3>Failed to load admin panel</h3>
                <button class="btn btn-primary" onclick="loadAdminPanel()">Retry</button>
            </div>
        `;
    }
}


/**
 * Handle product form submission (add or edit)
 */
async function handleProductSubmit(event) {
    event.preventDefault();

    const editId = document.getElementById('product-edit-id').value;
    const errorDiv = document.getElementById('admin-form-error');
    const successDiv = document.getElementById('admin-form-success');
    const submitBtn = document.getElementById('submit-btn');

    const productData = {
        name: document.getElementById('product-name').value.trim(),
        description: document.getElementById('product-description').value.trim(),
        price: parseFloat(document.getElementById('product-price').value),
        stock: parseInt(document.getElementById('product-stock').value),
        category: document.getElementById('product-category').value,
        image: document.getElementById('product-image').value.trim() || 'default.jpg',
    };

    if (!productData.name || !productData.price) {
        errorDiv.textContent = 'Name and price are required.';
        errorDiv.style.display = 'block';
        return;
    }

    submitBtn.disabled = true;
    errorDiv.style.display = 'none';
    successDiv.style.display = 'none';

    try {
        if (editId) {
            await API.updateProduct(editId, productData);
            showToast('Product updated successfully!', 'success');
        } else {
            await API.addProduct(productData);
            showToast('Product added successfully!', 'success');
        }

        resetForm();
        loadAdminPanel(); // Reload list
    } catch (error) {
        errorDiv.textContent = error.error || 'Operation failed.';
        errorDiv.style.display = 'block';
    } finally {
        submitBtn.disabled = false;
    }
}


/**
 * Edit a product - populate form with product data
 */
async function editProduct(productId) {
    try {
        const data = await API.getProduct(productId);
        const product = data.product;

        document.getElementById('product-edit-id').value = product.id;
        document.getElementById('product-name').value = product.name;
        document.getElementById('product-description').value = product.description;
        document.getElementById('product-price').value = product.price;
        document.getElementById('product-stock').value = product.stock;
        document.getElementById('product-category').value = product.category;
        document.getElementById('product-image').value = product.image;

        document.getElementById('form-title').textContent = '✏️ Edit Product';
        document.getElementById('submit-btn').textContent = 'Update Product';
        document.getElementById('cancel-btn').style.display = 'block';

        // Scroll to form
        document.getElementById('admin-product-form').scrollIntoView({ behavior: 'smooth' });
    } catch (error) {
        showToast('Failed to load product data', 'error');
    }
}


/**
 * Delete a product
 */
async function deleteProduct(productId) {
    if (!confirm('Are you sure you want to delete this product?')) return;

    try {
        await API.deleteProduct(productId);
        showToast('Product deleted successfully!', 'success');
        loadAdminPanel(); // Reload list
    } catch (error) {
        showToast(error.error || 'Failed to delete product', 'error');
    }
}


/**
 * Reset the admin form
 */
function resetForm() {
    document.getElementById('admin-product-form').reset();
    document.getElementById('product-edit-id').value = '';
    document.getElementById('product-image').value = 'default.jpg';
    document.getElementById('product-stock').value = '100';
    document.getElementById('form-title').textContent = '➕ Add New Product';
    document.getElementById('submit-btn').textContent = 'Add Product';
    document.getElementById('cancel-btn').style.display = 'none';
    document.getElementById('admin-form-error').style.display = 'none';
    document.getElementById('admin-form-success').style.display = 'none';
}
