/**
 * Gusto Bistro - Merchant Console & QR Code Engine
 * Controls Active Order Fulfillment and QR Tabletop Tag Generator
 */

// Declare merchant tab active for cross-tab customer state sync
localStorage.setItem('gusto_merchant_active', 'true');
window.addEventListener('beforeunload', () => {
  localStorage.setItem('gusto_merchant_active', 'false');
});

document.addEventListener('DOMContentLoaded', () => {
  setupDefaultURL();
  renderOrders();
  generateQRCode();
  setupEventListeners();
  lucide.createIcons();
});

// Setup Default URL for QR Generator based on current location
function setupDefaultURL() {
  const urlInput = document.getElementById('qr-base-url');
  
  // If running locally, build correct address pointing to index.html
  const origin = window.location.origin;
  const path = window.location.pathname;
  const directory = path.substring(0, path.lastIndexOf('/'));
  
  // E.g., http://localhost:3000/index.html
  urlInput.value = `${origin}${directory}/index.html`;
}

// Setup Event Listeners
function setupEventListeners() {
  // Regenerate QR when inputs change
  document.getElementById('qr-base-url').addEventListener('input', generateQRCode);
  document.getElementById('qr-table-num').addEventListener('change', generateQRCode);
  
  // Print button click
  document.getElementById('btn-print-qr').addEventListener('click', () => {
    window.print();
  });
  
  // Clear all orders click
  document.getElementById('btn-clear-orders').addEventListener('click', () => {
    if (confirm("Are you sure you want to clear all history and orders?")) {
      localStorage.removeItem('gusto_orders');
      localStorage.removeItem('gusto_active_order_id');
      renderOrders();
    }
  });
  
  // Storage event listener - refreshes live order list instantly when a customer places an order
  window.addEventListener('storage', (e) => {
    if (e.key === 'gusto_orders') {
      renderOrders();
    }
  });
}

// Generate QR Code
function generateQRCode() {
  const baseUrl = document.getElementById('qr-base-url').value.trim();
  const tableNum = document.getElementById('qr-table-num').value;
  const container = document.getElementById('qr-graphics-container');
  const targetUrlText = document.getElementById('qr-target-url');
  const previewLabel = document.getElementById('qr-preview-label');
  
  if (!baseUrl) {
    container.innerHTML = '<span style="color:var(--text-muted); font-size:0.85rem;">Input URL to generate</span>';
    return;
  }
  
  // Create table-specific link
  const finalUrl = `${baseUrl}?table=${tableNum}`;
  
  // Update UI Labels
  targetUrlText.innerText = finalUrl;
  previewLabel.innerText = `Table ${tableNum}`;
  
  try {
    // Generate QR using CDN library: qrcode(TypeNumber, ErrorCorrectionLevel)
    // TypeNumber: 1 to 40. 4 works great for typical URL lengths.
    const qr = qrcode(4, 'M');
    qr.addData(finalUrl);
    qr.make();
    
    // Create SVG vector image tag
    // cellSize = 6px, margin = 4px
    const svgTag = qr.createSvgTag(6, 4);
    
    container.innerHTML = svgTag;
  } catch (err) {
    console.error("QR Code generation error:", err);
    container.innerHTML = `<span style="color:var(--accent-red); font-size:0.8rem;">Generation failed</span>`;
  }
}

// Read Orders from localStorage
function getOrders() {
  const ordersJson = localStorage.getItem('gusto_orders');
  if (!ordersJson) return [];
  try {
    return JSON.parse(ordersJson);
  } catch(e) {
    return [];
  }
}

// Save Orders back to localStorage
function saveOrders(ordersList) {
  localStorage.setItem('gusto_orders', JSON.stringify(ordersList));
  renderOrders();
}

// Render Orders List
function renderOrders() {
  const ordersListEl = document.getElementById('merchant-orders-list');
  const orders = getOrders();
  
  // Filter out served/completed orders that are older than 10 mins if list grows, 
  // but for mockup we show all active orders.
  if (orders.length === 0) {
    ordersListEl.innerHTML = `
      <div style="text-align: center; padding: 4rem 1rem; color: var(--text-muted);">
        <i data-lucide="inbox" style="margin: 0 auto 0.75rem; display: block; width: 36px; height: 36px;"></i>
        <p style="font-weight: 600; color: var(--text-primary);">No active orders</p>
        <p style="font-size: 0.85rem; margin-top: 0.25rem;">Tabletop checkouts will appear here instantly.</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }
  
  ordersListEl.innerHTML = '';
  
  orders.forEach(order => {
    const card = document.createElement('div');
    card.className = 'merchant-order-card';
    
    // Status color badge
    let statusClass = 'status-received';
    let statusLabel = 'Received';
    let actionBtnText = 'Start Preparing';
    let nextStatus = 'preparing';
    
    if (order.status === 'preparing') {
      statusClass = 'status-preparing';
      statusLabel = 'Cooking';
      actionBtnText = 'Serve Order';
      nextStatus = 'served';
    } else if (order.status === 'served') {
      statusClass = 'status-served';
      statusLabel = 'Served';
    }
    
    // Format timestamp
    const date = new Date(order.timestamp);
    const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    
    // Item items text list
    const itemsText = order.items.map(item => `${item.quantity}x ${item.name}`).join(', ');
    
    card.innerHTML = `
      <div class="merchant-order-header">
        <div class="merchant-order-meta">
          <span class="merchant-order-table">Table ${order.table}</span>
          <span class="merchant-order-customer">Guest: ${order.customerName} &bull; ID: ${order.id}</span>
        </div>
        <div style="display:flex; flex-direction:column; align-items:flex-end;">
          <span class="merchant-order-status ${statusClass}">${statusLabel}</span>
          <span class="merchant-order-time">${timeStr}</span>
        </div>
      </div>
      
      <div class="merchant-order-items">
        <strong>Order:</strong> ${itemsText}
        ${order.notes ? `<div style="margin-top:0.25rem; font-style:italic; color:var(--accent-gold);">Notes: "${order.notes}"</div>` : ''}
      </div>
      
      <div class="merchant-order-footer">
        <span class="merchant-order-total">Total: $${parseFloat(order.total).toFixed(2)}</span>
        <div class="merchant-order-actions">
          ${order.status !== 'served' ? `
            <button class="btn-merchant-action btn-merchant-next" onclick="updateStatus('${order.id}', '${nextStatus}')">
              ${actionBtnText}
            </button>
          ` : ''}
          <button class="btn-merchant-action btn-merchant-cancel" onclick="cancelOrder('${order.id}')">
            ${order.status === 'served' ? 'Remove' : 'Cancel'}
          </button>
        </div>
      </div>
    `;
    ordersListEl.appendChild(card);
  });
  
  lucide.createIcons();
}

// Advance Order Status
window.updateStatus = function(orderId, newStatus) {
  const orders = getOrders();
  const orderIndex = orders.findIndex(o => o.id === orderId);
  if (orderIndex === -1) return;
  
  orders[orderIndex].status = newStatus;
  saveOrders(orders);
};

// Cancel or Remove Order
window.cancelOrder = function(orderId) {
  if (confirm("Remove this order from console?")) {
    const orders = getOrders();
    const filtered = orders.filter(o => o.id !== orderId);
    saveOrders(filtered);
  }
};
