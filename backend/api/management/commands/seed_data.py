"""
Management command to seed the database with sample products and users.
Run: python manage.py seed_data
"""
from django.core.management.base import BaseCommand
from django.contrib.auth.models import User
from api.models import Product


class Command(BaseCommand):
    help = 'Seed database with sample products and users'

    def handle(self, *args, **options):
        self.stdout.write('Seeding database...\n')

        # Create admin user
        if not User.objects.filter(email='admin@shopeasy.com').exists():
            admin = User.objects.create_superuser(
                username='admin@shopeasy.com',
                email='admin@shopeasy.com',
                password='admin123',
                first_name='Admin',
                last_name='User',
            )
            self.stdout.write(self.style.SUCCESS(f'Created admin user: admin@shopeasy.com / admin123'))
        else:
            self.stdout.write('Admin user already exists.')

        # Create test user
        if not User.objects.filter(email='user@shopeasy.com').exists():
            user = User.objects.create_user(
                username='user@shopeasy.com',
                email='user@shopeasy.com',
                password='user123',
                first_name='Test',
                last_name='User',
            )
            self.stdout.write(self.style.SUCCESS(f'Created test user: user@shopeasy.com / user123'))
        else:
            self.stdout.write('Test user already exists.')

        # Create products
        products = [
            # Electronics
            {
                'name': 'Wireless Bluetooth Headphones',
                'description': 'Premium noise-cancelling wireless headphones with 30-hour battery life. Features deep bass, crystal clear audio, and comfortable over-ear design.',
                'price': 2499.00,
                'image': 'headphones.jpg',
                'category': 'Electronics',
                'stock': 50,
            },
            {
                'name': 'Smart Watch Pro',
                'description': 'Advanced fitness tracker with heart rate monitor, GPS, sleep tracking, and 7-day battery life. Water resistant up to 50 meters.',
                'price': 3999.00,
                'image': 'smartwatch.jpg',
                'category': 'Electronics',
                'stock': 35,
            },
            {
                'name': 'Portable Bluetooth Speaker',
                'description': 'Waterproof portable speaker with 360-degree surround sound. 12-hour playtime with built-in microphone for calls.',
                'price': 1799.00,
                'image': 'speaker.jpg',
                'category': 'Electronics',
                'stock': 60,
            },
            {
                'name': 'USB-C Fast Charger',
                'description': 'Ultra-fast 65W GaN charger compatible with laptops, tablets, and phones. Compact foldable design with dual ports.',
                'price': 1299.00,
                'image': 'charger.jpg',
                'category': 'Electronics',
                'stock': 100,
            },
            # Clothing
            {
                'name': 'Classic Cotton T-Shirt',
                'description': 'Premium 100% organic cotton t-shirt with a modern slim fit. Available in multiple colors. Breathable and comfortable for everyday wear.',
                'price': 599.00,
                'image': 'tshirt.jpg',
                'category': 'Clothing',
                'stock': 200,
            },
            {
                'name': 'Denim Jacket',
                'description': 'Vintage-style denim jacket with a modern twist. Features button closure, chest pockets, and adjustable waist tabs. Perfect for layering.',
                'price': 2199.00,
                'image': 'jacket.jpg',
                'category': 'Clothing',
                'stock': 40,
            },
            {
                'name': 'Running Shoes',
                'description': 'Lightweight performance running shoes with responsive cushioning and breathable mesh upper. Ideal for daily training and races.',
                'price': 3499.00,
                'image': 'shoes.jpg',
                'category': 'Clothing',
                'stock': 75,
            },
            {
                'name': 'Aviator Sunglasses',
                'description': 'Classic aviator sunglasses with UV400 protection and polarized lenses. Lightweight metal frame with spring hinges.',
                'price': 899.00,
                'image': 'sunglasses.jpg',
                'category': 'Clothing',
                'stock': 90,
            },
            # Home & Living
            {
                'name': 'Ceramic Coffee Mug Set',
                'description': 'Set of 4 handcrafted ceramic mugs in earthy tones. Microwave and dishwasher safe. 350ml capacity each.',
                'price': 799.00,
                'image': 'mugs.jpg',
                'category': 'Home',
                'stock': 80,
            },
            {
                'name': 'LED Desk Lamp',
                'description': 'Adjustable LED desk lamp with 5 brightness levels and 3 color temperatures. USB charging port and touch controls.',
                'price': 1499.00,
                'image': 'lamp.jpg',
                'category': 'Home',
                'stock': 55,
            },
            {
                'name': 'Scented Candle Collection',
                'description': 'Luxury soy wax candle set with 3 fragrances: Vanilla Bean, Fresh Lavender, and Ocean Breeze. 40-hour burn time each.',
                'price': 999.00,
                'image': 'candles.jpg',
                'category': 'Home',
                'stock': 120,
            },
            {
                'name': 'Indoor Plant Pot Set',
                'description': 'Modern geometric plant pots in matte finish. Set of 3 with bamboo trays. Perfect for succulents and small plants.',
                'price': 649.00,
                'image': 'plantpots.jpg',
                'category': 'Home',
                'stock': 65,
            },
            # Books
            {
                'name': 'The Art of Programming',
                'description': 'Comprehensive guide to modern software development practices. Covers algorithms, data structures, and clean code principles. 450 pages.',
                'price': 499.00,
                'image': 'book1.jpg',
                'category': 'Books',
                'stock': 150,
            },
            {
                'name': 'Mindful Living',
                'description': 'A practical guide to mindfulness and meditation for busy professionals. Learn stress management and improve focus. Bestseller.',
                'price': 349.00,
                'image': 'book2.jpg',
                'category': 'Books',
                'stock': 200,
            },
            {
                'name': 'World Cuisine Cookbook',
                'description': 'Explore 200+ recipes from around the world. Full-color photographs, step-by-step instructions, and tips from master chefs.',
                'price': 799.00,
                'image': 'book3.jpg',
                'category': 'Books',
                'stock': 85,
            },
            {
                'name': 'Space Exploration',
                'description': 'Journey through the cosmos with stunning photography and accessible explanations of the latest discoveries in astronomy.',
                'price': 599.00,
                'image': 'book4.jpg',
                'category': 'Books',
                'stock': 110,
            },
            # Sports & Fitness
            {
                'name': 'Yoga Mat Premium',
                'description': 'Extra-thick 6mm yoga mat with non-slip surface. Eco-friendly TPE material with alignment guides. Includes carry strap.',
                'price': 1299.00,
                'image': 'yogamat.jpg',
                'category': 'Sports',
                'stock': 70,
            },
            {
                'name': 'Stainless Steel Water Bottle',
                'description': 'Double-walled vacuum insulated bottle. Keeps drinks cold 24hrs or hot 12hrs. BPA-free, 750ml capacity.',
                'price': 699.00,
                'image': 'bottle.jpg',
                'category': 'Sports',
                'stock': 150,
            },
            {
                'name': 'Resistance Band Set',
                'description': 'Complete set of 5 resistance bands with different tension levels. Includes door anchor, handles, and ankle straps. With carry bag.',
                'price': 899.00,
                'image': 'bands.jpg',
                'category': 'Sports',
                'stock': 95,
            },
            {
                'name': 'Digital Jump Rope',
                'description': 'Smart jump rope with LCD display showing calories, count, and time. Adjustable length, weighted handles, and cordless mode option.',
                'price': 599.00,
                'image': 'jumprope.jpg',
                'category': 'Sports',
                'stock': 80,
            },
        ]

        created_count = 0
        for product_data in products:
            _, created = Product.objects.get_or_create(
                name=product_data['name'],
                defaults=product_data,
            )
            if created:
                created_count += 1

        self.stdout.write(self.style.SUCCESS(f'Created {created_count} products ({len(products) - created_count} already existed)'))
        self.stdout.write(self.style.SUCCESS('Database seeding complete!'))
