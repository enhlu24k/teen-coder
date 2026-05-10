const products = [
  { id: 1, name: 'Multi Colour Bundle', desc: 'Smooth PLA finish, great for beginners. 6 colours included.', price: 18.99, badge: 'Hot', badgeClass: 'badge-hot', img: 'https://images.unsplash.com/photo-1609710228159-0fa9bd7c0827?w=400&q=80' },
  { id: 2, name: 'Custom Fila Bundle', desc: 'Choose your own colours and filament type. Low warp, high strength.', price: 18.99, badge: 'New', badgeClass: 'badge-new', img: 'https://images.unsplash.com/photo-1633270943049-1acacff9b890?w=400&q=80' },
  { id: 3, name: 'ABS Bundle', price: 19.99, oldPrice: 24.99, desc: 'Heat resistant and durable. Ideal for functional parts.', badge: 'Sale', badgeClass: 'badge-sale', img: 'https://images.unsplash.com/photo-1581092580497-e0d23cbdf1dc?w=400&q=80' },
  { id: 4, name: 'Safe Bundle', desc: 'Food safe PETG filament. Flexible, tough, great layer adhesion.', price: 22.99, badge: 'New', badgeClass: 'badge-new', img: 'https://images.unsplash.com/photo-1612462766564-7d5e6b8a3e0d?w=400&q=80' },
  { id: 5, name: 'Starter Pack', desc: 'Everything a beginner needs. 4 spools, easy-print PLA.', price: 26.99, badge: 'Hot', badgeClass: 'badge-hot', img: 'https://images.unsplash.com/photo-1600267175161-cfaa711b4a81?w=400&q=80' },
  { id: 6, name: 'Wood Bundle', desc: 'Matte wood effect filament. Eye catching decorative prints.', price: 21.99, badge: 'New', badgeClass: 'badge-new', img: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80' }
];

function getCart() {
  return JSON.parse(sessionStorage.getItem('fl_cart') || '[]');
}
function saveCart(cart) {
  sessionStorage.setItem('fl_cart', JSON.stringify(cart));
}
function clearCart() {
  sessionStorage.removeItem('fl_cart');
}

function addToCart(btn, id) {
  const product = products.find(p => p.id === id);
  if (!product) return;
  const cart = getCart();
  const uid = Date.now();
  cart.push({ uid, ...product });
  saveCart(cart);
  btn.textContent = 'In cart ✓';
  btn.classList.add('in-cart');
  btn.disabled = true;
  updateCartUI();
  renderDrawer();
}

function removeFromCart(uid) {
  let cart = getCart().filter(i => i.uid !== uid);
  saveCart(cart);
  updateCartUI();
  renderDrawer();
  document.querySelectorAll('.add-btn').forEach(btn => {
    btn.textContent = 'Add to cart';
    btn.classList.remove('in-cart');
    btn.disabled = false;
  });
  getCart().forEach(item => {
    const btn = document.querySelector(`.add-btn[data-id="${item.id}"]`);
    if (btn) { btn.textContent = 'In cart ✓'; btn.classList.add('in-cart'); btn.disabled = true; }
  });
}

function updateCartUI() {
  const cart = getCart();
  document.querySelectorAll('#cart-count').forEach(el => el.textContent = cart.length);
  const total = cart.reduce((s, i) => s + i.price, 0);
  const totalEl = document.getElementById('drawer-total');
  if (totalEl) totalEl.textContent = '$' + total.toFixed(2);
}

function renderDrawer() {
  const cart = getCart();
  const container = document.getElementById('drawer-items');
  if (!container) return;
  if (cart.length === 0) {
    container.innerHTML = '<p class="drawer-empty">Your cart is empty</p>';
    return;
  }
  container.innerHTML = cart.map(item => `
    <div class="drawer-item">
      <img src="${item.img}" class="drawer-item-img" alt="${item.name}" />
      <div class="drawer-item-info">
        <span class="drawer-item-name">${item.name}</span>
        <span class="drawer-item-price">$${item.price.toFixed(2)}</span>
      </div>
      <button class="delete-btn" onclick="removeFromCart(${item.uid})">✕</button>
    </div>
  `).join('');
}

function openCart() {
  document.getElementById('cart-drawer').classList.add('open');
  document.getElementById('overlay').classList.add('open');
  renderDrawer();
}

function closeCart() {
  document.getElementById('cart-drawer').classList.remove('open');
  document.getElementById('overlay').classList.remove('open');
}

function productCard(p) {
  const cart = getCart();
  const inCart = cart.some(i => i.id === p.id);
  const priceHtml = p.oldPrice
    ? `<span class="price-old">$${p.oldPrice.toFixed(2)}</span><span class="price">$${p.price.toFixed(2)}</span>`
    : `<span class="price">$${p.price.toFixed(2)}</span>`;
  return `
    <div class="card">
      <div class="card-img"><img src="${p.img}" alt="${p.name}" /></div>
      <div class="card-body">
        <div class="card-top">
          <span class="card-name">${p.name}</span>
          <span class="badge ${p.badgeClass}">${p.badge}</span>
        </div>
        <p class="card-desc">${p.desc}</p>
        <div class="card-footer">${priceHtml}</div>
      </div>
      <button class="add-btn ${inCart ? 'in-cart' : ''}" data-id="${p.id}"
        onclick="addToCart(this, ${p.id})" ${inCart ? 'disabled' : ''}>
        ${inCart ? 'In cart ✓' : 'Add to cart'}
      </button>
    </div>`;
}

document.addEventListener('DOMContentLoaded', () => {
  updateCartUI();
  renderDrawer();
});