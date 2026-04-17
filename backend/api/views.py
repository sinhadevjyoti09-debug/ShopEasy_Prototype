"""
ShopEasy API Views
All REST API endpoints for authentication, products, cart, orders, and admin.
"""
import json
import urllib.request
import urllib.error
from decimal import Decimal

from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.contrib.auth.models import User
from django.contrib.auth.hashers import make_password, check_password
from django.db.models import Q

from .models import Product, Cart, Order, OrderItem
from .middleware import generate_token, login_required_api, admin_required_api


# =============================================
# HELPER
# =============================================

def parse_json_body(request):
    """Parse JSON body from request."""
    try:
        return json.loads(request.body.decode('utf-8'))
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


# =============================================
# AUTHENTICATION VIEWS
# =============================================

@csrf_exempt
def register(request):
    """Register a new user account."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    data = parse_json_body(request)
    if not data:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    name = data.get('name', '').strip()
    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    # Validation
    if not name or not email or not password:
        return JsonResponse({'error': 'Name, email, and password are required'}, status=400)
    if len(password) < 6:
        return JsonResponse({'error': 'Password must be at least 6 characters'}, status=400)
    if '@' not in email or '.' not in email:
        return JsonResponse({'error': 'Invalid email format'}, status=400)

    # Check if user exists
    if User.objects.filter(email=email).exists():
        return JsonResponse({'error': 'Email already registered'}, status=409)

    # Create user
    user = User.objects.create_user(
        username=email,
        email=email,
        password=password,
        first_name=name.split()[0] if name else '',
        last_name=' '.join(name.split()[1:]) if len(name.split()) > 1 else '',
    )

    token = generate_token(user)
    return JsonResponse({
        'message': 'Registration successful',
        'token': token,
        'user': {
            'id': user.id,
            'name': user.get_full_name(),
            'email': user.email,
            'is_admin': user.is_staff,
        }
    }, status=201)


@csrf_exempt
def login(request):
    """Authenticate user and return token."""
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    data = parse_json_body(request)
    if not data:
        return JsonResponse({'error': 'Invalid JSON'}, status=400)

    email = data.get('email', '').strip().lower()
    password = data.get('password', '')

    if not email or not password:
        return JsonResponse({'error': 'Email and password are required'}, status=400)

    try:
        user = User.objects.get(email=email)
    except User.DoesNotExist:
        return JsonResponse({'error': 'Invalid email or password'}, status=401)

    if not user.check_password(password):
        return JsonResponse({'error': 'Invalid email or password'}, status=401)

    token = generate_token(user)
    return JsonResponse({
        'message': 'Login successful',
        'token': token,
        'user': {
            'id': user.id,
            'name': user.get_full_name(),
            'email': user.email,
            'is_admin': user.is_staff,
        }
    })


# =============================================
# PRODUCT VIEWS
# =============================================

def product_list(request):
    """Get all products with optional search and filter."""
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    products = Product.objects.all()

    # Search by name or description
    search = request.GET.get('search', '').strip()
    if search:
        products = products.filter(
            Q(name__icontains=search) | Q(description__icontains=search)
        )

    # Filter by category
    category = request.GET.get('category', '').strip()
    if category:
        products = products.filter(category__iexact=category)

    # Filter by max price
    max_price = request.GET.get('max_price', '').strip()
    if max_price:
        try:
            products = products.filter(price__lte=Decimal(max_price))
        except Exception:
            pass

    # Filter by min price
    min_price = request.GET.get('min_price', '').strip()
    if min_price:
        try:
            products = products.filter(price__gte=Decimal(min_price))
        except Exception:
            pass

    # Sort
    sort = request.GET.get('sort', '')
    if sort == 'price_asc':
        products = products.order_by('price')
    elif sort == 'price_desc':
        products = products.order_by('-price')
    elif sort == 'name':
        products = products.order_by('name')

    return JsonResponse({
        'products': [p.to_dict() for p in products],
        'count': products.count(),
    })


def product_detail(request, product_id):
    """Get single product details."""
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({'error': 'Product not found'}, status=404)

    return JsonResponse({'product': product.to_dict()})


# =============================================
# CART VIEWS
# =============================================

@csrf_exempt
@login_required_api
def cart_list(request):
    """Get user's cart or add item to cart."""
    if request.method == 'GET':
        cart_items = Cart.objects.filter(user=request.auth_user).select_related('product')
        items = [item.to_dict() for item in cart_items]
        total = sum(item['subtotal'] for item in items)
        return JsonResponse({
            'items': items,
            'total': round(total, 2),
            'count': len(items),
        })

    elif request.method == 'POST':
        data = parse_json_body(request)
        if not data:
            return JsonResponse({'error': 'Invalid JSON'}, status=400)

        product_id = data.get('product_id')
        quantity = data.get('quantity', 1)

        if not product_id:
            return JsonResponse({'error': 'Product ID is required'}, status=400)

        try:
            product = Product.objects.get(id=product_id)
        except Product.DoesNotExist:
            return JsonResponse({'error': 'Product not found'}, status=404)

        if product.stock < quantity:
            return JsonResponse({'error': 'Insufficient stock'}, status=400)

        # Add or update cart item
        cart_item, created = Cart.objects.get_or_create(
            user=request.auth_user,
            product=product,
            defaults={'quantity': quantity}
        )
        if not created:
            cart_item.quantity += quantity
            cart_item.save()

        return JsonResponse({
            'message': 'Added to cart',
            'item': cart_item.to_dict(),
        }, status=201 if created else 200)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
@login_required_api
def cart_item(request, item_id):
    """Update or delete a cart item."""
    try:
        cart_item = Cart.objects.get(id=item_id, user=request.auth_user)
    except Cart.DoesNotExist:
        return JsonResponse({'error': 'Cart item not found'}, status=404)

    if request.method == 'PUT':
        data = parse_json_body(request)
        if not data:
            return JsonResponse({'error': 'Invalid JSON'}, status=400)

        quantity = data.get('quantity', 1)
        if quantity < 1:
            cart_item.delete()
            return JsonResponse({'message': 'Item removed from cart'})

        if quantity > cart_item.product.stock:
            return JsonResponse({'error': 'Insufficient stock'}, status=400)

        cart_item.quantity = quantity
        cart_item.save()
        return JsonResponse({
            'message': 'Cart updated',
            'item': cart_item.to_dict(),
        })

    elif request.method == 'DELETE':
        cart_item.delete()
        return JsonResponse({'message': 'Item removed from cart'})

    return JsonResponse({'error': 'Method not allowed'}, status=405)


# =============================================
# ORDER / CHECKOUT VIEWS
# =============================================

@csrf_exempt
@login_required_api
def checkout(request):
    """
    Place an order. Forwards to Java order processing service.
    Falls back to local processing if Java service is unavailable.
    """
    if request.method != 'POST':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    # Get cart items
    cart_items = Cart.objects.filter(user=request.auth_user).select_related('product')
    if not cart_items.exists():
        return JsonResponse({'error': 'Cart is empty'}, status=400)

    # Prepare order data for Java service
    order_data = {
        'user_id': request.auth_user.id,
        'items': [
            {
                'product_id': item.product.id,
                'product_name': item.product.name,
                'quantity': item.quantity,
                'price': float(item.product.price),
                'stock': item.product.stock,
            }
            for item in cart_items
        ]
    }

    # Try Java order processing service first
    try:
        java_url = 'http://localhost:8081/process-order'
        req = urllib.request.Request(
            java_url,
            data=json.dumps(order_data).encode('utf-8'),
            headers={'Content-Type': 'application/json'},
            method='POST'
        )
        with urllib.request.urlopen(req, timeout=5) as resp:
            result = json.loads(resp.read().decode('utf-8'))

        if result.get('success'):
            # Java service processed the order, clear cart
            cart_items.delete()
            return JsonResponse({
                'message': 'Order placed successfully',
                'order': result.get('order'),
            }, status=201)
        else:
            return JsonResponse({
                'error': result.get('error', 'Order processing failed')
            }, status=400)

    except (urllib.error.URLError, ConnectionError, Exception) as e:
        # Fallback: process locally if Java service is down
        return _process_order_locally(request.auth_user, cart_items)


def _process_order_locally(user, cart_items):
    """Fallback order processing when Java service is unavailable."""
    total = sum(item.product.price * item.quantity for item in cart_items)

    # Check stock
    for item in cart_items:
        if item.quantity > item.product.stock:
            return JsonResponse({
                'error': f'Insufficient stock for {item.product.name}'
            }, status=400)

    # Create order
    order = Order.objects.create(
        user=user,
        total_price=total,
        status='confirmed'
    )

    # Create order items and update stock
    for item in cart_items:
        OrderItem.objects.create(
            order=order,
            product=item.product,
            quantity=item.quantity,
            price=item.product.price,
        )
        item.product.stock -= item.quantity
        item.product.save()

    # Clear cart
    cart_items.delete()

    return JsonResponse({
        'message': 'Order placed successfully',
        'order': order.to_dict(),
    }, status=201)


@login_required_api
def order_list(request):
    """Get user's order history."""
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    orders = Order.objects.filter(user=request.auth_user).prefetch_related('items__product')
    return JsonResponse({
        'orders': [order.to_dict() for order in orders],
    })


@login_required_api
def order_detail(request, order_id):
    """Get single order details."""
    if request.method != 'GET':
        return JsonResponse({'error': 'Method not allowed'}, status=405)

    try:
        order = Order.objects.prefetch_related('items__product').get(
            id=order_id, user=request.auth_user
        )
    except Order.DoesNotExist:
        return JsonResponse({'error': 'Order not found'}, status=404)

    return JsonResponse({'order': order.to_dict()})


# =============================================
# ADMIN VIEWS
# =============================================

@csrf_exempt
@admin_required_api
def admin_product_list(request):
    """Admin: list all products or add a new product."""
    if request.method == 'GET':
        products = Product.objects.all()
        return JsonResponse({'products': [p.to_dict() for p in products]})

    elif request.method == 'POST':
        data = parse_json_body(request)
        if not data:
            return JsonResponse({'error': 'Invalid JSON'}, status=400)

        name = data.get('name', '').strip()
        description = data.get('description', '').strip()
        price = data.get('price')
        image = data.get('image', 'default.jpg')
        category = data.get('category', 'General')
        stock = data.get('stock', 100)

        if not name or price is None:
            return JsonResponse({'error': 'Name and price are required'}, status=400)

        try:
            price = Decimal(str(price))
        except Exception:
            return JsonResponse({'error': 'Invalid price'}, status=400)

        product = Product.objects.create(
            name=name,
            description=description,
            price=price,
            image=image,
            category=category,
            stock=int(stock),
        )

        return JsonResponse({
            'message': 'Product created',
            'product': product.to_dict(),
        }, status=201)

    return JsonResponse({'error': 'Method not allowed'}, status=405)


@csrf_exempt
@admin_required_api
def admin_product_detail(request, product_id):
    """Admin: update or delete a product."""
    try:
        product = Product.objects.get(id=product_id)
    except Product.DoesNotExist:
        return JsonResponse({'error': 'Product not found'}, status=404)

    if request.method == 'PUT':
        data = parse_json_body(request)
        if not data:
            return JsonResponse({'error': 'Invalid JSON'}, status=400)

        if 'name' in data:
            product.name = data['name'].strip()
        if 'description' in data:
            product.description = data['description'].strip()
        if 'price' in data:
            try:
                product.price = Decimal(str(data['price']))
            except Exception:
                return JsonResponse({'error': 'Invalid price'}, status=400)
        if 'image' in data:
            product.image = data['image']
        if 'category' in data:
            product.category = data['category']
        if 'stock' in data:
            product.stock = int(data['stock'])

        product.save()
        return JsonResponse({
            'message': 'Product updated',
            'product': product.to_dict(),
        })

    elif request.method == 'DELETE':
        product.delete()
        return JsonResponse({'message': 'Product deleted'})

    return JsonResponse({'error': 'Method not allowed'}, status=405)
