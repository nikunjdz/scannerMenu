/**
 * Gusto Bistro - Client Web Application
 * Core Business Logic, State Management, and UI Integration
 */

// 1. Menu Database (Reusing the custom-generated assets)
const MENU_ITEMS = [
  {
    id: 'truffle-burger',
    name: 'Signature Truffle Burger',
    category: 'Main Course',
    price: 18.99,
    image: 'assets/burger.png',
    description: 'Prime beef patty, black truffle aioli, melted swiss cheese, caramelized balsamic onions, toasted brioche bun.',
    attributes: { veg: false, spicy: false, gf: false }
  },
  {
    id: 'caprese-salad',
    name: 'Heirloom Caprese Salad',
    category: 'Appetizers',
    price: 12.49,
    image: 'assets/salad.png',
    description: 'Slices of vine-ripened heirloom tomatoes, fresh buffalo mozzarella, sweet basil, drizzled with organic extra virgin olive oil and thick aged balsamic reduction.',
    attributes: { veg: true, spicy: false, gf: true }
  },
  {
    id: 'lava-cake',
    name: 'Chocolate Lava Cake',
    category: 'Desserts',
    price: 9.99,
    image: 'assets/dessert.png',
    description: 'Decadent dark chocolate cake with a molten, gooey liquid center. Dusted with powdered sugar and served with vanilla bean gelato.',
    attributes: { veg: true, spicy: false, gf: false }
  },
  {
    id: 'hibiscus-mocktail',
    name: 'Artisan Hibiscus Mocktail',
    category: 'Drinks',
    price: 7.49,
    image: 'assets/drink.png',
    description: 'Freshly brewed organic hibiscus tea infused with crushed mint, freshly squeezed lime, and sparkling soda water, served over ice.',
    attributes: { veg: true, spicy: false, gf: true }
  },
  {
    id: 'spicy-burger',
    name: 'Spicy Firehouse Slider Set',
    category: 'Main Course',
    price: 16.99,
    image: 'assets/burger.png',
    description: 'Mini beef patties, spicy ghost pepper jack, fresh jalapeño rings, cilantro, and signature hot aioli.',
    attributes: { veg: false, spicy: true, gf: false }
  },
  {
    id: 'mediterranean-salad',
    name: 'Citrus Olive Salad Bowl',
    category: 'Appetizers',
    price: 11.99,
    image: 'assets/salad.png',
    description: 'Tossed greens, kalamata olives, marinated feta cheese, cucumbers, cherry tomatoes, and red onion, with citrus herb vinaigrette.',
    attributes: { veg: true, spicy: false, gf: true }
  },
  {
    id: 'raspberry-brownie',
    name: 'Double Fudge Brownie Set',
    category: 'Desserts',
    price: 8.49,
    image: 'assets/dessert.png',
    description: 'Soft double dark chocolate brownie, roasted hazelnut crunch, served warm with rich raspberry sauce.',
    attributes: { veg: true, spicy: false, gf: false }
  },
  {
    id: 'citrus-herb-fizz',
    name: 'Citrus Mint Mocktail',
    category: 'Drinks',
    price: 6.99,
    image: 'assets/drink.png',
    description: 'Sparkling mineral water infused with freshly muddled ginger, lemon peel, rosemary sprigs, and raw honey.',
    attributes: { veg: true, spicy: false, gf: true }
  }
];

// 2. Application State
let currentTable = null;
let cart = [];
let activeOrder = null;
let filterCategory = 'all';
let filterDietary = 'all';
let searchQuery = '';

// DOM Elements Cache
const menuGrid = document.getElementById('menu-grid');
const categoryTabs = document.getElementById('category-tabs');
const searchInput = document.getElementById('search-input');
const floatingCartBar = document.getElementById('floating-cart-bar');
const cartBarCount = document.getElementById('cart-bar-count');
const cartBarTotal = document.getElementById('cart-bar-total');
const cartItemsList = document.getElementById('cart-items-list');

// Dialog elements
const checkoutDialog = document.getElementById('checkout-dialog');
const statusDialog = document.getElementById('status-dialog');
const checkoutForm = document.getElementById('checkout-form');

// Initialize Application
document.addEventListener('DOMContentLoaded', () => {
  parseTableParam();
  loadCart();
  setupEventListeners();
  renderMenu();
  checkActiveOrderStatusOnLoad();
  lucide.createIcons();
});

// Parse URL Parameters (e.g. ?table=3)
function parseTableParam() {
  const urlParams = new URLSearchParams(window.location.search);
  const table = urlParams.get('table');
  const label = document.getElementById('header-table-label');
  const formTableGroup = document.getElementById('form-group-table');
  const selectTable = document.getElementById('checkout-table');
  
  if (table && !isNaN(table) && parseInt(table) > 0) {
    currentTable = parseInt(table);
    label.innerText = `Table ${currentTable}`;
    label.parentElement.style.borderColor = 'var(--accent-gold)';
    
    // Hide table selector in checkout form since it's already set
    if (formTableGroup) formTableGroup.style.display = 'none';
    if (selectTable) {
      selectTable.value = currentTable;
      selectTable.removeAttribute('required');
    }
  } else {
    currentTable = null;
    label.innerText = 'No Table Selected';
    label.parentElement.style.borderColor = 'var(--accent-red)';
    
    // Show table selector in checkout form
    if (formTableGroup) formTableGroup.style.display = 'flex';
    if (selectTable) selectTable.setAttribute('required', 'true');
  }
}

// State Management: Cart
function loadCart() {
  const savedCart = localStorage.getItem('gusto_cart');
  if (savedCart) {
    try {
      cart = JSON.parse(savedCart);
      updateCartUI();
    } catch (e) {
      cart = [];
    }
  }
}

function saveCart() {
  localStorage.setItem('gusto_cart', JSON.stringify(cart));
  updateCartUI();
}

function addToCart(itemId) {
  const item = MENU_ITEMS.find(i => i.id === itemId);
  if (!item) return;
  
  const existing = cart.find(c => c.id === itemId);
  if (existing) {
    existing.quantity += 1;
  } else {
    cart.push({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: 1,
      options: {} // Customizations can be added here
    });
  }
  saveCart();
  triggerButtonAnimation(itemId);
}

function updateQuantity(itemId, delta) {
  const itemIndex = cart.findIndex(c => c.id === itemId);
  if (itemIndex === -1) return;
  
  cart[itemIndex].quantity += delta;
  if (cart[itemIndex].quantity <= 0) {
    cart.splice(itemIndex, 1);
  }
  saveCart();
}

function getCartCount() {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

function getCartTotal() {
  return cart.reduce((total, item) => total + (item.price * item.quantity), 0);
}

// UI Rendering: Cart
function updateCartUI() {
  const count = getCartCount();
  const total = getCartTotal().toFixed(2);
  
  // Floating Cart Bar display
  if (count > 0) {
    floatingCartBar.classList.add('active');
    cartBarCount.innerText = `${count} Dish${count > 1 ? 'es' : ''} Selected`;
    cartBarTotal.innerText = `$${total}`;
  } else {
    floatingCartBar.classList.remove('active');
    if (checkoutDialog.open) {
      checkoutDialog.close();
    }
  }
  
  // Update details inside Dialog
  if (checkoutDialog.open) {
    renderCartItems();
  }
}

function renderCartItems() {
  cartItemsList.innerHTML = '';
  
  if (cart.length === 0) {
    cartItemsList.innerHTML = `<div style="text-align:center; padding: 2rem; color:var(--text-muted);">Your order list is empty.</div>`;
    document.getElementById('btn-submit-order').disabled = true;
    return;
  }
  
  document.getElementById('btn-submit-order').disabled = false;
  
  cart.forEach(item => {
    const original = MENU_ITEMS.find(m => m.id === item.id);
    const itemEl = document.createElement('div');
    itemEl.className = 'cart-item';
    itemEl.innerHTML = `
      <div class="cart-item-info">
        <span class="cart-item-name">${item.name}</span>
        <span class="cart-item-price">$${(item.price * item.quantity).toFixed(2)} ($${item.price} each)</span>
      </div>
      <div class="cart-item-controls">
        <button class="quantity-btn" onclick="updateQuantity('${item.id}', -1)" aria-label="Decrease quantity">-</button>
        <span class="quantity-val">${item.quantity}</span>
        <button class="quantity-btn" onclick="updateQuantity('${item.id}', 1)" aria-label="Increase quantity">+</button>
      </div>
    `;
    cartItemsList.appendChild(itemEl);
  });
  
  const subtotal = getCartTotal().toFixed(2);
  document.getElementById('summary-subtotal').innerText = `$${subtotal}`;
  document.getElementById('summary-total').innerText = `$${subtotal}`;
}

// UI Rendering: Menu Grid
function renderMenu() {
  menuGrid.innerHTML = '';
  
  const filtered = MENU_ITEMS.filter(item => {
    // Category Filter
    if (filterCategory !== 'all' && item.category !== filterCategory) return false;
    
    // Dietary Filter
    if (filterDietary !== 'all') {
      if (filterDietary === 'veg' && !item.attributes.veg) return false;
      if (filterDietary === 'spicy' && !item.attributes.spicy) return false;
      if (filterDietary === 'gf' && !item.attributes.gf) return false;
    }
    
    // Search Query
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const nameMatch = item.name.toLowerCase().includes(q);
      const descMatch = item.description.toLowerCase().includes(q);
      const catMatch = item.category.toLowerCase().includes(q);
      if (!nameMatch && !descMatch && !catMatch) return false;
    }
    
    return true;
  });
  
  if (filtered.length === 0) {
    menuGrid.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 4rem 1rem; color: var(--text-muted);">
        <i data-lucide="info" style="margin: 0 auto 0.75rem; display: block; width: 32px; height: 32px;"></i>
        <p style="font-weight:600; color:var(--text-primary);">No dishes found</p>
        <p style="font-size:0.85rem; margin-top:0.25rem;">Try adjusting your filters or search keywords.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  filtered.forEach(item => {
    const card = document.createElement('article');
    card.className = 'menu-card';
    
    // Build badges
    let badgeHtml = '';
    if (item.attributes.veg) {
      badgeHtml += `<span class="menu-card-badge badge-veg"><i data-lucide="leaf" style="width: 10px; height: 10px;"></i> Veg</span>`;
    } else if (item.attributes.spicy) {
      badgeHtml += `<span class="menu-card-badge badge-spicy"><i data-lucide="flame" style="width: 10px; height: 10px;"></i> Spicy</span>`;
    }
    
    if (item.attributes.gf) {
      badgeHtml += `<span class="menu-card-badge badge-gf" style="${item.attributes.veg || item.attributes.spicy ? 'left: 4.8rem;' : ''}"><i data-lucide="award" style="width: 10px; height: 10px;"></i> GF</span>`;
    }
    
    card.innerHTML = `
      <img src="${item.image}" alt="${item.name}" class="menu-card-image" loading="lazy">
      ${badgeHtml}
      <div class="menu-card-content">
        <div class="menu-card-title-row">
          <h3 class="menu-card-title">${item.name}</h3>
          <span class="menu-card-price">$${item.price.toFixed(2)}</span>
        </div>
        <p class="menu-card-description">${item.description}</p>
        <div class="menu-card-footer">
          <span style="font-size: 0.75rem; color: var(--text-muted); font-weight: 500; text-transform: uppercase; letter-spacing:0.02em;">${item.category}</span>
          <button class="btn-add" id="add-btn-${item.id}" onclick="addToCart('${item.id}')" aria-label="Add ${item.name} to order">
            <i data-lucide="plus" style="width: 16px; height: 16px;"></i>
          </button>
        </div>
      </div>
    `;
    menuGrid.appendChild(card);
  });
  
  lucide.createIcons();
}

// Micro-animation for order buttons
function triggerButtonAnimation(itemId) {
  const btn = document.getElementById(`add-btn-${itemId}`);
  if (!btn) return;
  
  btn.style.transform = 'scale(0.8)';
  btn.style.backgroundColor = 'var(--accent-emerald)';
  btn.style.borderColor = 'var(--accent-emerald)';
  btn.style.color = 'var(--bg-primary)';
  
  btn.innerHTML = `<i data-lucide="check" style="width: 16px; height: 16px;"></i>`;
  lucide.createIcons();
  
  setTimeout(() => {
    btn.style.transform = '';
    btn.style.backgroundColor = '';
    btn.style.borderColor = '';
    btn.style.color = '';
    btn.innerHTML = `<i data-lucide="plus" style="width: 16px; height: 16px;"></i>`;
    lucide.createIcons();
  }, 800);
}

// Setup Event Handlers
function setupEventListeners() {
  // Category tabs click
  categoryTabs.addEventListener('click', (e) => {
    const tab = e.target.closest('.category-tab');
    if (!tab) return;
    
    document.querySelectorAll('.category-tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    filterCategory = tab.dataset.category;
    renderMenu();
  });
  
  // Dietary filter pills click
  document.querySelector('.filters-wrapper').addEventListener('click', (e) => {
    const pill = e.target.closest('.filter-pill');
    if (!pill) return;
    
    document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
    pill.classList.add('active');
    filterDietary = pill.dataset.filter;
    renderMenu();
  });
  
  // Search input typing
  searchInput.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    renderMenu();
  });
  
  // Dialog Open/Close Event Listeners
  document.getElementById('btn-open-cart').addEventListener('click', () => {
    renderCartItems();
    checkoutDialog.showModal();
  });
  
  document.getElementById('btn-close-cart').addEventListener('click', () => {
    checkoutDialog.close();
  });
  
  document.getElementById('btn-close-status').addEventListener('click', () => {
    statusDialog.close();
  });
  
  // Outside-Click (Light Dismiss) Fallback for older browsers
  const handleLightDismiss = (dialog) => {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      dialog.addEventListener('click', (event) => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const isInside = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!isInside) {
          dialog.close();
        }
      });
    }
  };
  
  handleLightDismiss(checkoutDialog);
  handleLightDismiss(statusDialog);
  
  // Checkout Form Submission
  checkoutForm.addEventListener('submit', (e) => {
    e.preventDefault();
    placeOrder();
  });
  
  // Real-Time Sync: Listen for orders database updates from merchant console
  window.addEventListener('storage', (e) => {
    if (e.key === 'gusto_orders' && activeOrder) {
      syncActiveOrderStatus();
    }
  });
}

// Order Operations
function placeOrder() {
  const nameInput = document.getElementById('checkout-name');
  const notesInput = document.getElementById('checkout-notes');
  const selectTable = document.getElementById('checkout-table');
  
  const orderTable = currentTable || parseInt(selectTable.value);
  const customerName = nameInput.value.trim();
  const notes = notesInput.value.trim();
  
  if (!orderTable || !customerName) return;
  
  const orderId = `GB-${Math.floor(1000 + Math.random() * 9000)}`;
  
  const newOrder = {
    id: orderId,
    table: orderTable,
    customerName: customerName,
    notes: notes,
    items: cart.map(item => ({
      name: item.name,
      quantity: item.quantity,
      price: item.price
    })),
    total: getCartTotal(),
    timestamp: new Date().toISOString(),
    status: 'received'
  };
  
  // Write to central orders list in localStorage
  let ordersList = [];
  const existingOrders = localStorage.getItem('gusto_orders');
  if (existingOrders) {
    try {
      ordersList = JSON.parse(existingOrders);
    } catch(e) {
      ordersList = [];
    }
  }
  
  ordersList.unshift(newOrder); // Add to beginning of list
  localStorage.setItem('gusto_orders', JSON.stringify(ordersList));
  
  // Set current active order key for tracking
  localStorage.setItem('gusto_active_order_id', orderId);
  activeOrder = newOrder;
  
  // Reset Cart
  cart = [];
  localStorage.removeItem('gusto_cart');
  updateCartUI();
  
  // Reset Form
  nameInput.value = '';
  notesInput.value = '';
  
  // Close Checkout Modal, Open Order Tracker
  checkoutDialog.close();
  openOrderStatusTracker();
  
  // Setup simulated progress auto-update in case merchant tab is not open
  simulateKitchenUpdates(orderId);
}

// Load active order on page refresh if one exists
function checkActiveOrderStatusOnLoad() {
  const activeId = localStorage.getItem('gusto_active_order_id');
  if (!activeId) return;
  
  const orders = getSavedOrders();
  const found = orders.find(o => o.id === activeId);
  
  if (found && found.status !== 'served') {
    activeOrder = found;
    // Show tracking link or float button? Let's add a button in header if they refresh
    const label = document.getElementById('header-table-label');
    label.innerHTML = `Table ${found.table} &bull; <a href="#" id="track-order-link" style="color:var(--accent-gold); text-decoration:underline;">Track Order</a>`;
    
    document.getElementById('track-order-link').addEventListener('click', (e) => {
      e.preventDefault();
      openOrderStatusTracker();
    });
  }
}

function getSavedOrders() {
  const ordersJson = localStorage.getItem('gusto_orders');
  if (!ordersJson) return [];
  try {
    return JSON.parse(ordersJson);
  } catch (e) {
    return [];
  }
}

// Order Status Tracker Dialogue rendering
function openOrderStatusTracker() {
  if (!activeOrder) return;
  
  document.getElementById('status-table-number').innerText = activeOrder.table;
  document.getElementById('status-order-id').innerText = activeOrder.id;
  document.getElementById('status-customer-name').innerText = activeOrder.customerName;
  
  syncActiveOrderStatus();
  statusDialog.showModal();
}

function syncActiveOrderStatus() {
  if (!activeOrder) return;
  
  const orders = getSavedOrders();
  const found = orders.find(o => o.id === activeOrder.id);
  if (!found) return;
  
  activeOrder = found; // Update references
  
  const stepReceived = document.getElementById('step-received');
  const stepPreparing = document.getElementById('step-preparing');
  const stepServed = document.getElementById('step-served');
  
  const timeReceived = document.getElementById('time-received');
  const timePreparing = document.getElementById('time-preparing');
  const timeServed = document.getElementById('time-served');
  
  // Clean classes
  [stepReceived, stepPreparing, stepServed].forEach(el => {
    el.classList.remove('completed', 'current');
  });
  
  const formatTime = (isoString) => {
    const date = new Date(isoString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };
  
  if (found.status === 'received') {
    stepReceived.classList.add('current');
    timeReceived.innerText = `Sent at ${formatTime(found.timestamp)}`;
    timePreparing.innerText = 'Waiting for kitchen';
    timeServed.innerText = 'Pending';
  } else if (found.status === 'preparing') {
    stepReceived.classList.add('completed');
    stepPreparing.classList.add('current');
    timeReceived.innerText = `Sent at ${formatTime(found.timestamp)}`;
    timePreparing.innerText = 'Cooking in progress';
    timeServed.innerText = 'Pending';
  } else if (found.status === 'served') {
    stepReceived.classList.add('completed');
    stepPreparing.classList.add('completed');
    stepServed.classList.add('completed');
    timeReceived.innerText = `Sent at ${formatTime(found.timestamp)}`;
    timePreparing.innerText = 'Completed';
    timeServed.innerText = `Delivered!`;
    
    // Clear active order once served and dialog closed
    localStorage.removeItem('gusto_active_order_id');
    
    // Restore default header table display after order is successfully served
    setTimeout(() => {
      parseTableParam();
    }, 5000);
  }
}

// Fallback kitchen simulator (triggers only if merchant panel is not currently active)
let simulationTimeout1 = null;
let simulationTimeout2 = null;

function simulateKitchenUpdates(orderId) {
  // Clear any existing simulation timeouts
  if (simulationTimeout1) clearTimeout(simulationTimeout1);
  if (simulationTimeout2) clearTimeout(simulationTimeout2);
  
  // We check if the merchant page is currently opened. If not, we simulate the kitchen.
  // We can write a flag in localStorage that the merchant page sets to declare itself active.
  const isMerchantActive = localStorage.getItem('gusto_merchant_active') === 'true';
  
  if (isMerchantActive) {
    console.log("Merchant dashboard is active, letting the merchant drive order updates.");
    return;
  }
  
  console.log("Simulating order progress locally in background...");
  
  // Phase 1: Preparing after 12 seconds
  simulationTimeout1 = setTimeout(() => {
    updateOrderStatusInStorage(orderId, 'preparing');
  }, 12000);
  
  // Phase 2: Served after 28 seconds
  simulationTimeout2 = setTimeout(() => {
    updateOrderStatusInStorage(orderId, 'served');
  }, 28000);
}

function updateOrderStatusInStorage(orderId, nextStatus) {
  const orders = getSavedOrders();
  const orderIndex = orders.findIndex(o => o.id === orderId);
  if (orderIndex === -1) return;
  
  // Double check that it wasn't already changed by something else
  if (orders[orderIndex].status === 'served') return;
  
  orders[orderIndex].status = nextStatus;
  localStorage.setItem('gusto_orders', JSON.stringify(orders));
  
  // Since storage event doesn't trigger on the same window that wrote it,
  // we trigger syncActiveOrderStatus manually here.
  if (activeOrder && activeOrder.id === orderId) {
    syncActiveOrderStatus();
  }
}
