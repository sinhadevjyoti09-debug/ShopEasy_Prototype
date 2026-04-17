"""
ShopEasy API URL Configuration
"""
from django.urls import path
from . import views

urlpatterns = [
    # Authentication
    path('register/', views.register, name='register'),
    path('login/', views.login, name='login'),

    # Products
    path('products/', views.product_list, name='product_list'),
    path('products/<int:product_id>/', views.product_detail, name='product_detail'),

    # Cart
    path('cart/', views.cart_list, name='cart_list'),
    path('cart/<int:item_id>/', views.cart_item, name='cart_item'),

    # Orders
    path('checkout/', views.checkout, name='checkout'),
    path('orders/', views.order_list, name='order_list'),
    path('orders/<int:order_id>/', views.order_detail, name='order_detail'),

    # Admin
    path('admin/products/', views.admin_product_list, name='admin_product_list'),
    path('admin/products/<int:product_id>/', views.admin_product_detail, name='admin_product_detail'),
]
