// --- IMPORT AUTH LOGIC ---
import { getCurrentUser } from './auth.js';

const API_BASE = 'https://api.escuelajs.co/api/v1';
let categories = [];
let products = [];
let cart = [];
let userEmail = ""; // We will store the authenticated email here

// DOM Elements
const categoryList = document.getElementById('category-list');
const productList = document.getElementById('product-list');
const cartItems = document.getElementById('cart-items');
const cartCount = document.getElementById('cart-count');
const totalPriceEl = document.getElementById('total-price');
const filterBtn = document.getElementById('filter-btn');
const minPriceInput = document.getElementById('min-price');
const maxPriceInput = document.getElementById('max-price');
const checkoutBtn = document.getElementById('checkout-btn');
const checkoutModal = document.getElementById('checkout-modal');
const checkoutForm = document.getElementById('checkout-form');
const emailInput = document.getElementById('email');
const checkoutStatus = document.getElementById('checkout-status');
const closeModal = document.querySelector('.close');
const confirmPurchaseBtn = checkoutForm.querySelector('button[type="submit"]');

// --- INITIALIZATION ---
async function init() {
    // 1. Protect the route: Check if user is logged in
    const currentUser = getCurrentUser();

    if (!currentUser) {
        alert("Please log in to access the store.");
        window.location.href = 'Login.html';
        return; // Stop executing the rest of the script
    }

    // 2. Set the user email for the checkout process
    userEmail = currentUser.email;

    // Optional: Prefill the checkout email input if you are keeping it
    if (emailInput) {
        emailInput.value = userEmail;
        emailInput.disabled = true; // Prevent them from changing the account email during checkout
    }

    // 3. Load Store Data
    await fetchCategories();
    displayCategories();
    await selectCategory(1);

    // 4. Persist cart from localStorage
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
        cart = JSON.parse(savedCart);
        updateCartUI();
    }
}

// --- CATEGORY & PRODUCT FETCHING ---
async function fetchCategories() {
    try {
        const response = await fetch(`${API_BASE}/categories?limit=5`);
        categories = await response.json();
    } catch (error) {
        console.error('Error fetching categories:', error);
    }
}

function displayCategories() {
    categoryList.innerHTML = '';
    categories.forEach(category => {
        const btn = document.createElement('button');
        btn.className = 'category-btn';
        btn.textContent = category.name;
        btn.addEventListener('click', () => selectCategory(category.id));
        categoryList.appendChild(btn);
    });
}

async function selectCategory(categoryId) {
    productList.innerHTML = '<p>Loading products...</p>';
    try {
        // Fetch 30 items to guarantee the "min 25 products" criteria
        const response = await fetch(`${API_BASE}/products?categoryId=${categoryId}&limit=30&offset=0`);
        products = await response.json();
        displayProducts(products);
    } catch (error) {
        productList.innerHTML = '<p>Error loading products.</p>';
        console.error('Error fetching products:', error);
    }
}

// Utility to fix Platzi API's broken image strings
function cleanImageUrl(imgString) {
    if (!imgString) return 'https://via.placeholder.com/150';
    let cleanUrl = imgString.replace(/[\[\]"]/g, '');
    return cleanUrl;
}

function displayProducts(prods) {
    productList.innerHTML = '';

    if (prods.length === 0) {
        productList.innerHTML = '<p>No products found in this price range.</p>';
        return;
    }

    prods.forEach(product => {
        const div = document.createElement('div');
        div.className = 'product';
        div.innerHTML = `
            <img src="${cleanImageUrl(product.images[0])}" alt="${product.title}" onerror="this.src='https://via.placeholder.com/150'">
            <h3>${product.title}</h3>
            <p>$${product.price}</p>
            <button class="add-to-cart" data-id="${product.id}" data-name="${product.title.replace(/"/g, '&quot;')}" data-price="${product.price}">Add to Cart</button>
        `;
        productList.appendChild(div);
    });

    // Event listeners for adding to cart
    document.querySelectorAll('.add-to-cart').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const id = parseInt(e.target.dataset.id);
            const name = e.target.dataset.name;
            const price = parseFloat(e.target.dataset.price);
            addToCart(id, name, price);
        });
    });
}

// --- PRICE FILTERING ---
filterBtn.addEventListener('click', () => {
    const min = parseFloat(minPriceInput.value) || 0;
    const max = parseFloat(maxPriceInput.value) || Infinity;
    const filtered = products.filter(p => p.price >= min && p.price <= max);
    displayProducts(filtered);
});

// --- STATE MANAGEMENT ---
function addToCart(id, name, price) {
    const existing = cart.find(item => item.id === id);
    if (existing) {
        existing.quantity++;
    } else {
        cart.push({ id, name, price, quantity: 1 });
    }
    updateCartUI();
    saveCart();
}

function updateCartUI() {
    cartItems.innerHTML = '';

    if (cart.length === 0) {
        cartItems.innerHTML = '<p>Your cart is empty.</p>';
        checkoutBtn.disabled = true;
    } else {
        checkoutBtn.disabled = false;
        cart.forEach(item => {
            const div = document.createElement('div');
            div.className = 'cart-item';
            div.innerHTML = `
                <span>${item.name} <br> <small>$${item.price} x</small> </span>
                <div>
                    <input type="number" value="${item.quantity}" min="1" data-id="${item.id}" class="quantity-input" style="width: 50px;">
                    <button data-id="${item.id}" class="remove-btn">Remove</button>
                </div>
            `;
            cartItems.appendChild(div);
        });
    }

    // Bind cart UI events
    document.querySelectorAll('.quantity-input').forEach(input => {
        input.addEventListener('change', (e) => updateQuantity(parseInt(e.target.dataset.id), parseInt(e.target.value)));
    });
    document.querySelectorAll('.remove-btn').forEach(btn => {
        btn.addEventListener('click', (e) => removeFromCart(parseInt(e.target.dataset.id)));
    });

    updateTotal();
    cartCount.textContent = cart.reduce((sum, item) => sum + item.quantity, 0);
}

function updateQuantity(productId, quantity) {
    const item = cart.find(item => item.id === productId);
    if (item) {
        item.quantity = quantity;
        updateCartUI();
        saveCart();
    }
}

function removeFromCart(productId) {
    cart = cart.filter(item => item.id !== productId);
    updateCartUI();
    saveCart();
}

function updateTotal() {
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    totalPriceEl.textContent = total.toFixed(2);
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// --- CHECKOUT PROCESS ---
checkoutBtn.addEventListener('click', () => {
    checkoutModal.style.display = 'block';
    checkoutStatus.textContent = ''; // Clear old messages
});

closeModal.addEventListener('click', () => {
    checkoutModal.style.display = 'none';
});

checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const email = emailInput.value;
    if (!email) return;

    // Save user email
    localStorage.setItem('email', email);

    // Build Payload (Criteria 4b)
    const payload = {
            user: { email: userEmail }, // Using the email extracted from getCurrentUser()
            cart: [...cart],
            total: parseFloat(totalPriceEl.textContent),
            date: new Date().toISOString()
        };

    // UI Loading State (Criteria 4ca)
    confirmPurchaseBtn.textContent = 'Processing...';
    confirmPurchaseBtn.disabled = true;
    checkoutStatus.textContent = 'Contacting server...';
    checkoutStatus.style.color = 'black';

    // Simulate API request (Criteria 4c)
    setTimeout(() => {
        const isSuccess = Math.random() > 0.1; // 90% success rate

        if (isSuccess) {
            checkoutStatus.textContent = 'Purchase successful!';
            checkoutStatus.style.color = 'green';

            // Save to localStorage (Criteria 5)
            const pastOrders = JSON.parse(localStorage.getItem('orders')) || [];
            pastOrders.push(payload);
            localStorage.setItem('orders', JSON.stringify(pastOrders));

            // Clear Cart
            cart = [];
            updateCartUI();
            saveCart();

            // Auto-close modal after 2 seconds
            setTimeout(() => {
                checkoutModal.style.display = 'none';
                confirmPurchaseBtn.textContent = 'Confirm Purchase';
                confirmPurchaseBtn.disabled = false;
            }, 2000);

        } else {
            checkoutStatus.textContent = 'Payment failed. Please try again.';
            checkoutStatus.style.color = 'red';
            confirmPurchaseBtn.textContent = 'Try Again';
            confirmPurchaseBtn.disabled = false;
        }
    }, 2000);
});

// Close modal on outside click
window.addEventListener('click', (e) => {
    if (e.target === checkoutModal) {
        checkoutModal.style.display = 'none';
    }
});

// Start App
init();