// Global variables
let currentUser = null;
let products = [];
let farmers = [];
let orders = []; // Add orders array

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    loadSampleData();
    getWeatherData();
});

// Initialize the application
function initializeApp() {
    // Check if user is logged in
    const savedUser = localStorage.getItem('marketMateUser');
    if (savedUser) {
        currentUser = JSON.parse(savedUser);
    }
    
    // Load products from localStorage or use sample data
    const savedProducts = localStorage.getItem('marketMateProducts');
    if (savedProducts) {
        products = JSON.parse(savedProducts);
    } else {
        loadSampleData();
    }
    
    // Load orders from localStorage
    const savedOrders = localStorage.getItem('marketMateOrders');
    if (savedOrders) {
        orders = JSON.parse(savedOrders);
    } else {
        orders = []; // Initialize empty orders array if none exist
    }
    
    createDefaultAccounts();
    updateUIForLoggedInUser();
    updateLocationFilter();
    displayProducts(products);
    displayFarmers();
    getWeatherData();
}

// Setup event listeners
function setupEventListeners() {
    // Navigation
    document.getElementById('loginBtn').addEventListener('click', () => showAuthModal('login'));
    document.getElementById('registerBtn').addEventListener('click', () => showAuthModal('register'));
    
    // Modal close
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', closeModal);
    });
    
    // Click outside modal to close
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            closeModal();
        }
    });
    
    // Auth tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => switchAuthTab(e.target.dataset.tab));
    });
    
    // Forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    
    // Search and filters
    document.getElementById('searchInput').addEventListener('input', filterProducts);
    document.getElementById('categoryFilter').addEventListener('change', filterProducts);
    document.getElementById('locationFilter').addEventListener('change', filterProducts);
    document.getElementById('priceFilter').addEventListener('change', filterProducts);
    
    // User type change for registration
    document.getElementById('registerUserType').addEventListener('change', toggleFarmerFields);
    
    // Mobile navigation
    document.getElementById('nav-toggle').addEventListener('click', toggleMobileNav);
    
    // Mobile close button
    document.getElementById('mobile-close').addEventListener('click', closeMobileMenu);
    
    // Close mobile menu when navigation links are clicked
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });
}

// Show authentication modal
function showAuthModal(tab = 'login') {
    document.getElementById('authModal').style.display = 'block';
    switchAuthTab(tab);
}

// Close modal
function closeModal() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.style.display = 'none';
    });
}

// Switch between login and register tabs
function switchAuthTab(tab) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
    
    // Show/hide forms
    document.getElementById('loginForm').style.display = tab === 'login' ? 'block' : 'none';
    document.getElementById('registerForm').style.display = tab === 'register' ? 'block' : 'none';
    
    // Update tab button text
    if (tab === 'login') {
        event.target.textContent = 'Login';
    } else {
        event.target.textContent = 'Register';
    }
}

// Toggle farmer fields in registration
function toggleFarmerFields() {
    const userType = document.getElementById('registerUserType').value;
    const farmerFields = document.querySelector('.farmer-fields');
    
    if (userType === 'farmer') {
        farmerFields.style.display = 'block';
        document.getElementById('farmLocation').required = true;
        document.getElementById('farmDescription').required = true;
    } else {
        farmerFields.style.display = 'none';
        document.getElementById('farmLocation').required = false;
        document.getElementById('farmDescription').required = false;
    }
}

// Handle login
function handleLogin(e) {
    e.preventDefault();
    
    const loginInput = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const userType = document.getElementById('loginUserType').value;
    
    // Simple validation (in real app, this would be server-side)
    if (loginInput && password) {
        // Check if user exists by phone or email
        const users = JSON.parse(localStorage.getItem('marketMateUsers') || '[]');
        const user = users.find(u => 
            (u.phone === loginInput || u.email === loginInput) && 
            u.password === password && 
            u.userType === userType
        );
        
        if (user) {
            currentUser = user;
            localStorage.setItem('marketMateUser', JSON.stringify(user));
            updateUIForLoggedInUser();
            closeModal();
            showNotification('Login successful!', 'success');
        } else {
            showNotification('Invalid credentials!', 'error');
        }
    }
}

// Handle registration
function handleRegister(e) {
    e.preventDefault();
    
    const userType = document.getElementById('registerUserType').value;
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const phone = document.getElementById('registerPhone').value;
    const password = document.getElementById('registerPassword').value;
    const confirmPassword = document.getElementById('registerConfirmPassword').value;
    
    if (password !== confirmPassword) {
        showNotification('Passwords do not match!', 'error');
        return;
    }
    
    // Check if user already exists (by phone or email)
    const users = JSON.parse(localStorage.getItem('marketMateUsers') || '[]');
    if (users.find(u => u.phone === phone || (email && u.email === email))) {
        showNotification('User already exists!', 'error');
        return;
    }
    
    // Create new user
    const newUser = {
        id: Date.now().toString(),
        name,
        phone,
        password,
        userType,
        createdAt: new Date().toISOString()
    };
    
    // Add email if provided
    if (email) {
        newUser.email = email;
    }
    
    // Add farmer-specific fields
    if (userType === 'farmer') {
        newUser.farmLocation = document.getElementById('farmLocation').value;
        newUser.farmDescription = document.getElementById('farmDescription').value;
        newUser.verified = false; // Farmers need verification
        newUser.products = [];
    }
    
    // Save user
    users.push(newUser);
    localStorage.setItem('marketMateUsers', JSON.stringify(users));
    
    showNotification('Registration successful! Please login.', 'success');
    switchAuthTab('login');
}

// Update UI for logged in user
function updateUIForLoggedInUser() {
    const authButtons = document.querySelector('.auth-buttons');
    const navMenu = document.querySelector('.nav-menu');
    
    // Remove existing user-specific menu items
    const existingMenuItems = navMenu.querySelectorAll('.nav-link[href="#dashboard"], .nav-link[href="#cart"]');
    existingMenuItems.forEach(item => item.remove());
    
    if (currentUser) {
        authButtons.innerHTML = `
            <span class="user-info">Welcome, ${currentUser.name}</span>
            <button class="btn btn-outline" onclick="logout()">Logout</button>
        `;
        
        // Add user-specific menu items
        if (currentUser.userType === 'farmer') {
            const farmerMenu = document.createElement('a');
            farmerMenu.href = '#dashboard';
            farmerMenu.className = 'nav-link';
            farmerMenu.textContent = 'Dashboard';
            navMenu.insertBefore(farmerMenu, authButtons);
        }
        
        if (currentUser.userType === 'buyer') {
            const cartMenu = document.createElement('a');
            cartMenu.href = '#cart';
            cartMenu.className = 'nav-link';
            cartMenu.textContent = 'Cart';
            navMenu.insertBefore(cartMenu, authButtons);
        }
        
        // Show appropriate sections
        showUserSpecificSections();
    } else {
        authButtons.innerHTML = `
            <button class="btn btn-outline" id="loginBtn">Login</button>
            <button class="btn btn-primary" id="registerBtn">Register</button>
        `;
        
        // Reattach event listeners
        document.getElementById('loginBtn').addEventListener('click', () => showAuthModal('login'));
        document.getElementById('registerBtn').addEventListener('click', () => showAuthModal('register'));
        
        // Hide all user-specific sections
        showUserSpecificSections();
    }
}

// Logout
function logout() {
    currentUser = null;
    localStorage.removeItem('marketMateUser');
    updateUIForLoggedInUser();
    showNotification('Logged out successfully!', 'success');
}

// Load sample data
function loadSampleData() {
    // Sample farmers
    farmers = [
        {
            id: 'demo-farmer-1',
            name: 'Kwame Asante',
            phone: '+233 24 123 4567',
            farmLocation: 'Kumasi, Ashanti Region',
            farmDescription: 'Traditional yam and cassava farm with over 15 years of experience',
            verified: true,
            rating: 4.8
        },
        {
            id: 'demo-farmer-2',
            name: 'Ama Osei',
            phone: '+233 20 987 6543',
            farmLocation: 'Tamale, Northern Region',
            farmDescription: 'Organic maize and groundnut farm specializing in local varieties',
            verified: true,
            rating: 4.9
        },
        {
            id: 'demo-farmer-3',
            name: 'Kofi Mensah',
            phone: '+233 26 555 1234',
            farmLocation: 'Cape Coast, Central Region',
            farmDescription: 'Cocoa and plantain farm with sustainable farming practices',
            verified: true,
            rating: 4.7
        }
    ];

    // Sample products
    products = [
        {
            id: '1',
            name: 'Fresh Yams',
            category: 'tubers',
            price: 25.00,
            quantity: 100,
            unit: 'kg',
            location: 'Kumasi, Ashanti Region',
            farmerId: 'demo-farmer-1',
            farmerName: 'Kwame Asante',
            description: 'Fresh, locally grown yams perfect for traditional dishes',
            image: '🥔',
            stock: 100
        },
        {
            id: '2',
            name: 'Organic Cassava',
            category: 'tubers',
            price: 18.50,
            quantity: 80,
            unit: 'kg',
            location: 'Kumasi, Ashanti Region',
            farmerId: 'demo-farmer-1',
            farmerName: 'Kwame Asante',
            description: 'High-quality cassava for fufu and gari production',
            image: '🥔',
            stock: 80
        },
        {
            id: '3',
            name: 'Fresh Maize',
            category: 'grains',
            price: 12.00,
            quantity: 150,
            unit: 'kg',
            location: 'Tamale, Northern Region',
            farmerId: 'demo-farmer-2',
            farmerName: 'Ama Osei',
            description: 'Sweet corn and field maize for various uses',
            image: '🌽',
            stock: 150
        },
        {
            id: '4',
            name: 'Groundnuts',
            category: 'legumes',
            price: 35.00,
            quantity: 60,
            unit: 'kg',
            location: 'Tamale, Northern Region',
            farmerId: 'demo-farmer-2',
            farmerName: 'Ama Osei',
            description: 'Premium quality groundnuts for cooking and snacks',
            image: '🥜',
            stock: 60
        },
        {
            id: '5',
            name: 'Plantains',
            category: 'fruits',
            price: 15.00,
            quantity: 40,
            unit: 'bunch',
            location: 'Cape Coast, Central Region',
            farmerId: 'demo-farmer-3',
            farmerName: 'Kofi Mensah',
            description: 'Ripe plantains perfect for kelewele and other local dishes',
            image: '🍌',
            stock: 40
        },
        {
            id: '6',
            name: 'Cocoa Beans',
            category: 'cash_crops',
            price: 45.00,
            quantity: 25,
            unit: 'kg',
            location: 'Cape Coast, Central Region',
            farmerId: 'demo-farmer-3',
            farmerName: 'Kofi Mensah',
            description: 'Premium Ghanaian cocoa beans for chocolate production',
            image: '🍫',
            stock: 25
        }
    ];
    
    // Update location filter
    updateLocationFilter();
    
    // Display products
    displayProducts(products);
    
    // Display farmers
    displayFarmers();
}

// Update location filter options
function updateLocationFilter() {
    const locationFilter = document.getElementById('locationFilter');
    const locations = [...new Set(products.map(p => p.location))];
    
    locationFilter.innerHTML = '<option value="">All Locations</option>';
    locations.forEach(location => {
        const option = document.createElement('option');
        option.value = location;
        option.textContent = location;
        locationFilter.appendChild(option);
    });
}

// Display products
function displayProducts(productsToShow) {
    const productsGrid = document.getElementById('productsGrid');
    productsGrid.innerHTML = '';
    
    productsToShow.forEach(product => {
        const productCard = createProductCard(product);
        productsGrid.appendChild(productCard);
    });
}

// Create product card
function createProductCard(product) {
    const card = document.createElement('div');
    card.className = 'product-card glass-card';
    
    // Handle image display - check if it's a base64 image or emoji
    let imageContent = '';
    if (product.image && product.image.startsWith('data:image/')) {
        // It's a base64 image
        imageContent = `<img src="${product.image}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 15px;">`;
    } else {
        // It's an emoji or fallback
        imageContent = `<div style="font-size: 3rem; display: flex; align-items: center; justify-content: center; height: 100%;">${product.image || '🌾'}</div>`;
    }
    
    card.innerHTML = `
        <div class="product-image">
            ${imageContent}
        </div>
        <div class="product-info">
            <div class="product-name">${product.name}</div>
            <div class="product-price">₵${product.price.toFixed(2)}/${product.unit}</div>
            <div class="product-location">
                <i class="fas fa-map-marker-alt"></i> ${product.location}
            </div>
            <div class="product-farmer">
                <i class="fas fa-user"></i> ${product.farmerName}
            </div>
            <div class="product-stock">
                <i class="fas fa-boxes"></i> ${product.stock} ${product.unit} available
            </div>
        </div>
        <div class="product-actions">
            <button class="btn btn-outline" onclick="showProductModal('${product.id}')">View Details</button>
            ${currentUser && currentUser.userType === 'buyer' ? 
                `<button class="btn btn-primary" onclick="addToCart('${product.id}')">Add to Cart</button>` : 
                ''
            }
        </div>
    `;
    
    return card;
}

// Display farmers
function displayFarmers() {
    const farmersGrid = document.getElementById('farmersGrid');
    if (!farmersGrid) return;
    
    farmersGrid.innerHTML = '';
    
    farmers.forEach(farmer => {
        const farmerCard = createFarmerCard(farmer);
        farmersGrid.appendChild(farmerCard);
    });
}

// Create farmer card
function createFarmerCard(farmer) {
    const card = document.createElement('div');
    card.className = 'farmer-card';
    
    const stars = '★'.repeat(Math.floor(farmer.rating)) + '☆'.repeat(5 - Math.floor(farmer.rating));
    
    card.innerHTML = `
        <div class="farmer-avatar">
            ${farmer.name.charAt(0)}
        </div>
        <div class="farmer-name">${farmer.name}</div>
        <div class="farmer-location">
            <i class="fas fa-map-marker-alt"></i> ${farmer.farmLocation}
        </div>
        <div class="farmer-description">${farmer.farmDescription}</div>
        <div class="farmer-rating">
            <span class="stars">${stars}</span>
            <span>${farmer.rating}</span>
        </div>
        <div class="farmer-verified">
            <i class="fas fa-check-circle"></i> Verified Farmer
        </div>
    `;
    
    return card;
}

// Filter products
function filterProducts() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const category = document.getElementById('categoryFilter').value;
    const location = document.getElementById('locationFilter').value;
    const priceRange = document.getElementById('priceFilter').value;
    
    let filteredProducts = products.filter(product => {
        // Search term
        if (searchTerm && !product.name.toLowerCase().includes(searchTerm) && 
            !product.description.toLowerCase().includes(searchTerm) &&
            !product.farmerName.toLowerCase().includes(searchTerm)) {
            return false;
        }
        
        // Category
        if (category && product.category !== category) {
            return false;
        }
        
        // Location
        if (location && product.location !== location) {
            return false;
        }
        
        // Price range
        if (priceRange) {
            const [min, max] = priceRange.split('-').map(Number);
            if (max && (product.price < min || product.price > max)) {
                return false;
            } else if (!max && product.price < min) {
                return false;
            }
        }
        
        return true;
    });
    
    displayProducts(filteredProducts);
}

// Show product modal
function showProductModal(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    const modal = document.getElementById('productModal');
    const productDetails = document.getElementById('productDetails');
    
    // Handle image display in modal
    let imageContent = '';
    if (product.image && product.image.startsWith('data:image/')) {
        // It's a base64 image
        imageContent = `<img src="${product.image}" alt="${product.name}" style="width: 100%; height: 200px; object-fit: cover; border-radius: 15px; margin-bottom: 1rem;">`;
    } else {
        // It's an emoji or fallback
        imageContent = `<div style="font-size: 4rem; text-align: center; margin-bottom: 1rem;">${product.image || '🌾'}</div>`;
    }
    
    productDetails.innerHTML = `
        <h2>${product.name}</h2>
        <div class="product-modal-image">
            ${imageContent}
        </div>
        <div class="product-modal-info">
            <p><strong>Price:</strong> ₵${product.price.toFixed(2)}/${product.unit}</p>
            <p><strong>Available:</strong> ${product.stock} ${product.unit}</p>
            <p><strong>Location:</strong> ${product.location}</p>
            <p><strong>Farmer:</strong> ${product.farmerName}</p>
            <p><strong>Description:</strong> ${product.description}</p>
        </div>
        <div class="product-modal-actions">
            ${currentUser && currentUser.userType === 'buyer' ? `
                <input type="number" id="quantityInput" min="1" max="${product.stock}" value="1" class="quantity-input">
                <button class="btn btn-primary" onclick="addToCart('${product.id}')">Add to Cart</button>
            ` : `
                <p class="buyer-only-message">Login as a buyer to purchase this product</p>
            `}
        </div>
    `;
    
    modal.style.display = 'block';
}

// Add to cart
function addToCart(productId) {
    if (!currentUser || currentUser.userType !== 'buyer') {
        showNotification('Please login as a buyer to add items to cart!', 'error');
        return;
    }
    
    const quantity = parseInt(document.getElementById('quantityInput').value) || 1;
    const product = products.find(p => p.id === productId);
    
    if (!product) {
        showNotification('Product not found!', 'error');
        return;
    }
    
    if (quantity > product.stock) {
        showNotification('Not enough stock available!', 'error');
        return;
    }
    
    let cart = getUserCart();
    
    // Check if product already in cart
    const existingItem = cart.find(item => item.productId === productId);
    if (existingItem) {
        existingItem.quantity += quantity;
        showNotification('Quantity increased in cart!', 'success');
    } else {
        cart.push({
            productId: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            quantity,
            unit: product.unit,
            farmerName: product.farmerName
        });
        showNotification('Product added to cart!', 'success');
    }
    
    saveUserCart(cart);
    closeModal();
    
    // Update cart display if visible
    if (currentUser && currentUser.userType === 'buyer') {
        displayCart();
    }
}

// Get weather data
async function getWeatherData() {
    try {
        // Using OpenWeatherMap API with coordinates
        const apiKey = 'd55a2c5567e89073a7dc4e2e70ad9175'; // OpenWeatherMap API key
        
        // Default coordinates for Accra, Ghana (you can change this)
        const lat = 5.5600;
        const lon = -0.2057;
        
        const response = await fetch(`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`);
        const data = await response.json();
        
        if (data.cod === 200) {
            displayWeather(data);
        } else {
            displayWeatherError();
        }
    } catch (error) {
        console.error('Error fetching weather:', error);
        displayWeatherError();
    }
}

// Display weather
function displayWeather(data) {
    const weatherInfo = document.getElementById('weather-info');
    weatherInfo.innerHTML = `
        <div class="weather-main">
            <div class="weather-temp">${Math.round(data.main.temp)}°C</div>
            <div class="weather-desc">${data.weather[0].description}</div>
            <div class="weather-details">
                <span>Humidity: ${data.main.humidity}%</span>
                <span>Wind: ${data.wind.speed} m/s</span>
            </div>
        </div>
    `;
}

// Display weather error
function displayWeatherError() {
    const weatherInfo = document.getElementById('weather-info');
    weatherInfo.innerHTML = `
        <div class="weather-error">
            <p>Weather data unavailable</p>
            <p>Please check your API key</p>
        </div>
    `;
}

// Show notification
function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Add styles
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        border-radius: 10px;
        color: white;
        font-weight: 500;
        z-index: 3000;
        animation: slideIn 0.3s ease;
        background: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#3498db'};
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.remove();
    }, 3000);
}

// Toggle mobile navigation
function toggleMobileNav() {
    const navMenu = document.querySelector('.nav-menu');
    const navToggle = document.getElementById('nav-toggle');
    const navbar = document.querySelector('.navbar');
    const navLinks = document.querySelectorAll('.nav-link');
    
    navMenu.classList.toggle('active');
    navToggle.classList.toggle('active');
    navbar.classList.toggle('menu-active');
    
    // Prevent body scroll when menu is open
    if (navMenu.classList.contains('active')) {
        document.body.style.overflow = 'hidden';
        
        // Animate nav links with staggered delay
        navLinks.forEach((link, index) => {
            link.style.animationDelay = `${index * 0.1}s`;
            link.style.animation = 'fadeInUp 0.6s ease-out forwards';
        });

        // Add subtle vibration effect for mobile devices
        if ('vibrate' in navigator) {
            navigator.vibrate(50);
        }
    } else {
        document.body.style.overflow = '';
        
        // Reset animations
        navLinks.forEach(link => {
            link.style.animation = '';
        });
    }
}

// Close mobile menu when clicking on a link
function closeMobileMenu() {
    const navMenu = document.querySelector('.nav-menu');
    const navToggle = document.getElementById('nav-toggle');
    const navbar = document.querySelector('.navbar');
    
    navMenu.classList.remove('active');
    navToggle.classList.remove('active');
    navbar.classList.remove('menu-active');
    document.body.style.overflow = '';
}

// Close mobile menu when clicking outside
document.addEventListener('click', function(e) {
    const navMenu = document.querySelector('.nav-menu');
    const navToggle = document.getElementById('nav-toggle');
    
    if (!navMenu.contains(e.target) && !navToggle.contains(e.target)) {
        if (navMenu.classList.contains('active')) {
            closeMobileMenu();
        }
    }
});

// Close mobile menu when window is resized to desktop
window.addEventListener('resize', function() {
    if (window.innerWidth > 768) {
        closeMobileMenu();
    }
});

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    .product-modal-image {
        text-align: center;
        margin: 1rem 0;
    }
    
    .product-modal-info {
        margin: 1rem 0;
    }
    
    .product-modal-info p {
        margin: 0.5rem 0;
    }
    
    .product-modal-actions {
        display: flex;
        gap: 1rem;
        align-items: center;
        margin-top: 1rem;
    }
    
    .quantity-input {
        width: 80px;
        padding: 8px;
        border: 2px solid #eee;
        border-radius: 8px;
    }
    
    .user-info {
        color: #fff;
        margin-right: 1rem;
    }
    
    .weather-main {
        text-align: center;
    }
    
    .weather-temp {
        font-size: 2rem;
        font-weight: 700;
        margin-bottom: 0.5rem;
    }
    
    .weather-desc {
        font-size: 1.1rem;
        margin-bottom: 1rem;
        text-transform: capitalize;
    }
    
    .weather-details {
        display: flex;
        justify-content: space-around;
        font-size: 0.9rem;
    }
    
    .weather-error {
        text-align: center;
        opacity: 0.8;
    }
`;
document.head.appendChild(style);

// Create default test accounts for easy testing
function createDefaultAccounts() {
    const users = JSON.parse(localStorage.getItem('marketMateUsers') || '[]');
    
    // Only create default accounts if none exist
    if (users.length === 0) {
        const defaultUsers = [
            {
                id: 'demo-farmer-1',
                name: 'Kwame Asante',
                phone: '+233 24 123 4567',
                email: 'kwame@demo.com',
                password: 'demo123',
                userType: 'farmer',
                farmLocation: 'Kumasi, Ashanti Region',
                farmDescription: 'Traditional yam and cassava farm with over 15 years of experience',
                verified: true,
                products: [],
                rating: 4.8,
                createdAt: new Date().toISOString()
            },
            {
                id: 'demo-buyer-1',
                name: 'Ama Osei',
                phone: '+233 20 987 6543',
                email: 'ama@demo.com',
                password: 'demo123',
                userType: 'buyer',
                createdAt: new Date().toISOString()
            }
        ];
        
        localStorage.setItem('marketMateUsers', JSON.stringify(defaultUsers));
        console.log('Default test accounts created!');
        console.log('Farmer: kwame@demo.com / +233 24 123 4567 (password: demo123)');
        console.log('Buyer: ama@demo.com / +233 20 987 6543 (password: demo123)');
        
        // Show notification with test credentials
        setTimeout(() => {
            showNotification('Test accounts created! Check console for credentials or use: Farmer: kwame@demo.com / Buyer: ama@demo.com (password: demo123)', 'info');
        }, 1000);
    }
}

// Demo login function
function loginAsDemo(userType) {
    const users = JSON.parse(localStorage.getItem('marketMateUsers') || '[]');
    let demoUser;
    
    if (userType === 'farmer') {
        demoUser = users.find(u => u.userType === 'farmer');
    } else {
        demoUser = users.find(u => u.userType === 'buyer');
    }
    
    if (demoUser) {
        // Auto-fill the form
        document.getElementById('loginUserType').value = userType;
        document.getElementById('loginEmail').value = demoUser.email || demoUser.phone;
        document.getElementById('loginPassword').value = 'demo123';
        
        // Auto-login
        currentUser = demoUser;
        localStorage.setItem('marketMateUser', JSON.stringify(demoUser));
        updateUIForLoggedInUser();
        closeModal();
        showNotification(`Logged in as ${demoUser.name} (${userType})!`, 'success');
    } else {
        showNotification('Demo account not found. Please refresh the page.', 'error');
    }
}

// Show/Hide sections based on user type
function showUserSpecificSections() {
    const dashboardSection = document.getElementById('dashboard');
    const cartSection = document.getElementById('cart');
    
    if (currentUser) {
        if (currentUser.userType === 'farmer') {
            dashboardSection.style.display = 'block';
            cartSection.style.display = 'none';
            loadFarmerDashboard();
        } else if (currentUser.userType === 'buyer') {
            dashboardSection.style.display = 'none';
            cartSection.style.display = 'block';
            loadBuyerDashboard();
        }
    } else {
        dashboardSection.style.display = 'none';
        cartSection.style.display = 'none';
    }
}

// Load farmer dashboard
function loadFarmerDashboard() {
    updateFarmerStats();
    displayMyProducts();
    displayMyOrders();
    setupProductForm();
}

// Load buyer dashboard
function loadBuyerDashboard() {
    displayBuyerProducts();
    displayCart();
}

// Update farmer statistics
function updateFarmerStats() {
    const myProducts = products.filter(p => p.farmerId === currentUser.id);
    const totalProducts = myProducts.length;
    
    // Calculate orders and revenue from this farmer's products
    const myOrders = orders.filter(order => 
        order.items.some(item => {
            const product = products.find(p => p.id === item.productId);
            return product && product.farmerId === currentUser.id;
        })
    );
    
    const totalOrders = myOrders.length;
    const totalRevenue = myOrders.reduce((sum, order) => {
        const farmerItems = order.items.filter(item => {
            const product = products.find(p => p.id === item.productId);
            return product && product.farmerId === currentUser.id;
        });
        return sum + farmerItems.reduce((itemSum, item) => itemSum + (item.price * item.quantity), 0);
    }, 0);
    
    const rating = currentUser.rating || 0.0;
    
    document.getElementById('totalProducts').textContent = totalProducts;
    document.getElementById('totalOrders').textContent = totalOrders;
    document.getElementById('farmerRating').textContent = rating.toFixed(1);
    
    // Update revenue display if it exists
    const revenueElement = document.getElementById('totalRevenue');
    if (revenueElement) {
        revenueElement.textContent = '₵' + totalRevenue.toFixed(2);
    }
}

// Display farmer's own products
function displayMyProducts() {
    const myProductsGrid = document.getElementById('myProductsGrid');
    const myProducts = products.filter(p => p.farmerId === currentUser.id);
    
    if (myProducts.length === 0) {
        myProductsGrid.innerHTML = '<p class="no-products">No products added yet. Add your first product above!</p>';
        return;
    }
    
    myProductsGrid.innerHTML = myProducts.map(product => {
        // Handle image display in farmer dashboard
        let imageContent = '';
        if (product.image && product.image.startsWith('data:image/')) {
            // It's a base64 image
            imageContent = `<img src="${product.image}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 15px;">`;
        } else {
            // It's an emoji or fallback
            imageContent = `<div style="font-size: 3rem; display: flex; align-items: center; justify-content: center; height: 100%;">${product.image || '🌾'}</div>`;
        }
        
        return `
            <div class="product-card glass-card">
                <div class="product-image">${imageContent}</div>
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <p class="product-description">${product.description}</p>
                    <div class="product-meta">
                        <span class="product-category">${product.category}</span>
                        <span class="product-location">${product.location}</span>
                    </div>
                    <div class="product-price">₵${product.price.toFixed(2)}/${product.unit}</div>
                    <div class="product-stock">Stock: ${product.stock} ${product.unit}</div>
                </div>
                <div class="product-actions">
                    <button class="btn btn-outline btn-sm" onclick="editProduct('${product.id}')">Edit</button>
                    <button class="btn btn-outline btn-sm btn-danger" onclick="deleteProduct('${product.id}')">Delete</button>
                </div>
            </div>
        `;
    }).join('');
}

// Display products for buyers to browse and add to cart
function displayBuyerProducts() {
    const buyerProductsGrid = document.getElementById('buyerProductsGrid');
    
    if (products.length === 0) {
        buyerProductsGrid.innerHTML = '<p class="no-products">No products available at the moment.</p>';
        return;
    }
    
    buyerProductsGrid.innerHTML = products.map(product => {
        // Handle image display in buyer dashboard
        let imageContent = '';
        if (product.image && product.image.startsWith('data:image/')) {
            // It's a base64 image
            imageContent = `<img src="${product.image}" alt="${product.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 15px;">`;
        } else {
            // It's an emoji or fallback
            imageContent = `<div style="font-size: 3rem; display: flex; align-items: center; justify-content: center; height: 100%;">${product.image || '🌾'}</div>`;
        }
        
        return `
            <div class="product-card glass-card">
                <div class="product-image">${imageContent}</div>
                <div class="product-info">
                    <h3>${product.name}</h3>
                    <p class="product-description">${product.description}</p>
                    <div class="product-meta">
                        <span class="product-category">${product.category}</span>
                        <span class="product-location">${product.location}</span>
                    </div>
                    <div class="product-price">₵${product.price.toFixed(2)}/${product.unit}</div>
                    <div class="product-stock">Stock: ${product.stock} ${product.unit}</div>
                </div>
                <div class="product-actions">
                    <button class="btn btn-outline btn-sm" onclick="showProductModal('${product.id}')">View Details</button>
                    <button class="btn btn-primary btn-sm" onclick="addToCartDirect('${product.id}')">Add to Cart</button>
                </div>
            </div>
        `;
    }).join('');
}

// Display farmer's orders
function displayMyOrders() {
    const ordersList = document.getElementById('ordersList');
    
    // Get orders that contain this farmer's products
    const myOrders = orders.filter(order => 
        order.items.some(item => {
            const product = products.find(p => p.id === item.productId);
            return product && product.farmerId === currentUser.id;
        })
    );
    
    if (myOrders.length === 0) {
        ordersList.innerHTML = '<p class="no-orders">No orders yet. Keep promoting your products!</p>';
        return;
    }
    
    // Sort orders by date (newest first)
    const sortedOrders = myOrders.sort((a, b) => new Date(b.orderDate) - new Date(a.orderDate));
    
    ordersList.innerHTML = sortedOrders.map(order => {
        // Get only the items from this farmer
        const farmerItems = order.items.filter(item => {
            const product = products.find(p => p.id === item.productId);
            return product && product.farmerId === currentUser.id;
        });
        
        const farmerTotal = farmerItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const orderDate = new Date(order.orderDate).toLocaleDateString('en-GH');
        
        // Enhanced order display with payment information
        const paymentInfo = order.transactionId ? `
            <div class="order-payment">
                <strong>Payment:</strong> ${order.paymentMethod || 'Not specified'}
                <br><small>Transaction ID: ${order.transactionId}</small>
                <br><small>Status: ${order.paymentStatus || 'Pending'}</small>
            </div>
        ` : '';
        
        return `
            <div class="order-item">
                <div class="order-header">
                    <div class="order-id">Order #${order.id.slice(-6)}</div>
                    <div class="order-date">${orderDate}</div>
                    <div class="order-status ${order.status}">${order.status}</div>
                </div>
                <div class="order-buyer">
                    <strong>Buyer:</strong> ${order.buyerName} (${order.buyerPhone})
                </div>
                <div class="order-items">
                    ${farmerItems.map(item => `
                        <div class="order-item-detail">
                            <span class="item-name">${item.name}</span>
                            <span class="item-quantity">${item.quantity} ${item.unit}</span>
                            <span class="item-price">₵${(item.price * item.quantity).toFixed(2)}</span>
                        </div>
                    `).join('')}
                </div>
                ${paymentInfo}
                <div class="order-total">
                    <strong>Total: ₵${farmerTotal.toFixed(2)}</strong>
                </div>
            </div>
        `;
    }).join('');
}

// Setup product form
function setupProductForm() {
    const addProductForm = document.getElementById('addProductForm');
    addProductForm.addEventListener('submit', handleAddProduct);
}

// Handle adding new product
function handleAddProduct(e) {
    e.preventDefault();
    
    const imageFile = document.getElementById('productImage').files[0];
    if (!imageFile) {
        showNotification('Please select a product image', 'error');
        return;
    }
    
    // Validate file type
    if (!imageFile.type.startsWith('image/')) {
        showNotification('Please select a valid image file', 'error');
        return;
    }
    
    // Validate file size (max 5MB)
    if (imageFile.size > 5 * 1024 * 1024) {
        showNotification('Image file size must be less than 5MB', 'error');
        return;
    }
    
    // Convert image to base64
    const reader = new FileReader();
    reader.onload = function(event) {
        const imageData = event.target.result;
        
        const newProduct = {
            id: Date.now().toString(),
            name: document.getElementById('productName').value,
            category: document.getElementById('productCategory').value,
            price: parseFloat(document.getElementById('productPrice').value),
            quantity: parseInt(document.getElementById('productQuantity').value),
            unit: document.getElementById('productUnit').value,
            location: currentUser.farmLocation,
            farmerId: currentUser.id,
            farmerName: currentUser.name,
            description: document.getElementById('productDescription').value,
            image: imageData, // Store base64 image data
            stock: parseInt(document.getElementById('productQuantity').value)
        };
        
        // Add to products array
        products.push(newProduct);
        
        // Save to localStorage
        localStorage.setItem('marketMateProducts', JSON.stringify(products));
        
        // Reset form
        e.target.reset();
        
        // Update dashboard
        updateFarmerStats();
        displayMyProducts();
        
        showNotification('Product added successfully!', 'success');
    };
    
    reader.readAsDataURL(imageFile);
}

// Edit product (placeholder for future enhancement)
function editProduct(productId) {
    showNotification('Edit functionality coming soon!', 'info');
}

// Delete product
function deleteProduct(productId) {
    if (confirm('Are you sure you want to delete this product?')) {
        const index = products.findIndex(p => p.id === productId);
        if (index > -1) {
            products.splice(index, 1);
            localStorage.setItem('marketMateProducts', JSON.stringify(products));
            updateFarmerStats();
            displayMyProducts();
            displayProducts(products); // Update main products display
            showNotification('Product deleted successfully!', 'success');
        }
    }
}

// Cart functionality - user-specific carts
function getUserCart() {
    if (!currentUser) return [];
    const userCarts = JSON.parse(localStorage.getItem('marketMateUserCarts') || '{}');
    return userCarts[currentUser.id] || [];
}

function saveUserCart(cart) {
    if (!currentUser) return;
    const userCarts = JSON.parse(localStorage.getItem('marketMateUserCarts') || '{}');
    userCarts[currentUser.id] = cart;
    localStorage.setItem('marketMateUserCarts', JSON.stringify(userCarts));
}

// Add to cart
function addToCart(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    let cart = getUserCart();
    const existingItem = cart.find(item => item.productId === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
    } else {
        cart.push({
            productId: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            unit: product.unit,
            quantity: 1,
            farmerName: product.farmerName
        });
    }
    
    saveUserCart(cart);
    showNotification('Product added to cart!', 'success');
    
    // Update cart display if visible
    if (currentUser && currentUser.userType === 'buyer') {
        displayCart();
    }
}

// Add to cart directly from buyer dashboard
function addToCartDirect(productId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    
    let cart = getUserCart();
    const existingItem = cart.find(item => item.productId === productId);
    
    if (existingItem) {
        existingItem.quantity += 1;
        showNotification('Quantity increased in cart!', 'success');
    } else {
        cart.push({
            productId: product.id,
            name: product.name,
            price: product.price,
            image: product.image,
            unit: product.unit,
            quantity: 1,
            farmerName: product.farmerName
        });
        showNotification('Product added to cart!', 'success');
    }
    
    saveUserCart(cart);
    
    // Update cart display
    displayCart();
}

// Display cart
function displayCart() {
    const cartItems = document.getElementById('cartItems');
    const cartTotal = document.getElementById('cartTotal');
    
    const cart = getUserCart();
    
    if (cart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart">Your cart is empty. Start shopping!</p>';
        cartTotal.textContent = '0.00';
        return;
    }
    
    cartItems.innerHTML = cart.map(item => {
        // Handle image display in cart
        let imageContent = '';
        if (item.image && item.image.startsWith('data:image/')) {
            // It's a base64 image
            imageContent = `<img src="${item.image}" alt="${item.name}" style="width: 100%; height: 100%; object-fit: cover; border-radius: 10px;">`;
        } else {
            // It's an emoji or fallback
            imageContent = `<div style="font-size: 2rem; display: flex; align-items: center; justify-content: center; height: 100%;">${item.image || '🌾'}</div>`;
        }
        
        return `
            <div class="cart-item">
                <div class="cart-item-image">${imageContent}</div>
                <div class="cart-item-details">
                    <h4>${item.name}</h4>
                    <p>Sold by: ${item.farmerName}</p>
                    <p>Unit: ${item.unit}</p>
                </div>
                <div class="cart-item-price">₵${(item.price * item.quantity).toFixed(2)}</div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="updateQuantity('${item.productId}', -1)">-</button>
                    <input type="number" class="quantity-input" value="${item.quantity}" 
                           onchange="updateQuantity('${item.productId}', this.value, true)">
                    <button class="quantity-btn" onclick="updateQuantity('${item.productId}', 1)">+</button>
                </div>
            </div>
        `;
    }).join('');
    
    // Calculate total
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    cartTotal.textContent = total.toFixed(2);
}

// Update cart item quantity
function updateQuantity(productId, change, isDirectInput = false) {
    let cart = getUserCart();
    const item = cart.find(item => item.productId === productId);
    if (!item) return;
    
    if (isDirectInput) {
        item.quantity = parseInt(change) || 1;
    } else {
        item.quantity += change;
    }
    
    // Ensure quantity is at least 1
    if (item.quantity < 1) {
        item.quantity = 1;
    }
    
    // Remove item if quantity is 0
    if (item.quantity === 0) {
        cart = cart.filter(item => item.productId !== productId);
    }
    
    saveUserCart(cart);
    displayCart();
}

// Checkout function
function checkout() {
    const cart = getUserCart();
    if (cart.length === 0) {
        showNotification('Your cart is empty!', 'error');
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Show payment method selection
    const paymentMethod = prompt(`Select payment method:\n1. Mobile Money (MTN, Vodafone, AirtelTigo)\n2. Bank Transfer\n3. Cash on Delivery\n\nTotal: ₵${total.toFixed(2)}`);
    
    if (!paymentMethod) {
        showNotification('Payment cancelled', 'info');
        return;
    }
    
    let selectedMethod = '';
    let transactionId = '';
    
    switch(paymentMethod.trim()) {
        case '1':
            selectedMethod = 'Mobile Money';
            transactionId = 'MM' + Date.now().toString().slice(-8);
            break;
        case '2':
            selectedMethod = 'Bank Transfer';
            transactionId = 'BT' + Date.now().toString().slice(-8);
            break;
        case '3':
            selectedMethod = 'Cash on Delivery';
            transactionId = 'COD' + Date.now().toString().slice(-8);
            break;
        default:
            showNotification('Invalid payment method selected', 'error');
            return;
    }
    
    // Simulate payment processing with progress
    showNotification(`Processing ${selectedMethod} payment...`, 'info');
    
    // Simulate payment processing steps
    setTimeout(() => {
        showNotification('Validating payment details...', 'info');
        
        setTimeout(() => {
            showNotification('Processing transaction...', 'info');
            
            setTimeout(() => {
                // Generate transaction details
                const transactionDetails = {
                    transactionId: transactionId,
                    paymentMethod: selectedMethod,
                    amount: total,
                    status: 'completed',
                    timestamp: new Date().toISOString()
                };
                
                // Create order with enhanced details
                const order = {
                    id: Date.now().toString(),
                    buyerId: currentUser.id,
                    buyerName: currentUser.name,
                    buyerPhone: currentUser.phone,
                    items: [...cart], // Copy cart items
                    total: total,
                    status: 'completed',
                    orderDate: new Date().toISOString(),
                    paymentMethod: selectedMethod,
                    transactionId: transactionId,
                    paymentStatus: 'paid',
                    deliveryAddress: currentUser.farmLocation || 'Address to be confirmed'
                };
                
                // Add order to orders array
                orders.push(order);
                localStorage.setItem('marketMateOrders', JSON.stringify(orders));
                
                // Update product stock
                cart.forEach(item => {
                    const product = products.find(p => p.id === item.productId);
                    if (product) {
                        product.stock = Math.max(0, product.stock - item.quantity);
                    }
                });
                
                // Save updated products
                localStorage.setItem('marketMateProducts', JSON.stringify(products));
                
                // Clear cart
                const emptyCart = [];
                saveUserCart(emptyCart);
                
                // Update displays
                displayCart();
                displayProducts(products);
                
                // Update farmer dashboard if visible
                if (currentUser && currentUser.userType === 'farmer') {
                    updateFarmerStats();
                    displayMyProducts();
                }
                
                // Show success message with transaction details
                const successMessage = `
                    ✅ Payment Successful!
                    
                    Transaction ID: ${transactionId}
                    Payment Method: ${selectedMethod}
                    Amount: ₵${total.toFixed(2)}
                    Status: Completed
                    
                    Your order has been placed successfully!
                `;
                
                showNotification(successMessage, 'success');
                
                // Log transaction for debugging
                console.log('Transaction completed:', transactionDetails);
                console.log('Order created:', order);
                
            }, 1500); // Final processing step
            
        }, 1000); // Validation step
        
    }, 1000); // Initial processing step
}

// Clear localStorage for testing (run this in console to reset everything)
function clearLocalStorage() {
    localStorage.clear();
    console.log('LocalStorage cleared! Refresh the page to start fresh.');
    showNotification('LocalStorage cleared! Refresh the page.', 'info');
}

// Test function to create a sample order
function createTestOrder() {
    if (!currentUser || currentUser.userType !== 'buyer') {
        showNotification('Please login as a buyer first!', 'error');
        return;
    }
    
    const testOrder = {
        id: Date.now().toString(),
        buyerId: currentUser.id,
        buyerName: currentUser.name,
        buyerPhone: currentUser.phone,
        items: [
            {
                productId: '1',
                name: 'Fresh Yams',
                price: 25.00,
                quantity: 2,
                unit: 'kg',
                farmerName: 'Kwame Asante'
            }
        ],
        total: 50.00,
        status: 'completed',
        orderDate: new Date().toISOString(),
        paymentMethod: 'Mobile Money'
    };
    
    orders.push(testOrder);
    localStorage.setItem('marketMateOrders', JSON.stringify(orders));
    console.log('Test order created:', testOrder);
    showNotification('Test order created!', 'success');
}
