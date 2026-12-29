(() => {
  const body = document.body;
  const stage = document.querySelector('.stage');
  const beforeAfter = document.querySelector('.before-after');
  const beforeBtn = document.getElementById('beforeBtn');
  const afterBtn = document.getElementById('afterBtn');
  const swatches = [...document.querySelectorAll('.swatch')];
  const toast = document.getElementById('detailToast');
  const wishlistBtn = document.getElementById('wishlistBtn');
  const addToBagBtn = document.getElementById('addToBag');
  const sizeModal = document.getElementById('sizeModal');
  const cartBackdrop = document.getElementById('cartBackdrop');
  const productWrap = document.getElementById('productWrap');
  const sneakerImage = document.getElementById('sneaker');
  const shoeSize = document.getElementById('shoeSize');

  const variants = [
    { name: 'Carbon / Lime', stage: '#46524b', dark: '#29372f', light: '#87977b', rgb: '70, 82, 75', tint: 'hue-rotate(92deg) saturate(1.5) contrast(1.02)', shoe: '#39483d', shoeLight: '#a0ad78', image: 'assets/shoe.webp' },
    { name: 'Olive / Black', stage: '#797442', dark: '#494b2e', light: '#c0b76c', rgb: '121, 116, 66', tint: 'hue-rotate(65deg) saturate(1.25)', shoe: '#4e5232', shoeLight: '#a9a15c', image: 'assets/shoe.webp' },
    { name: 'Stone / Graphite', stage: '#777678', dark: '#4a494d', light: '#aaa5a0', rgb: '119, 118, 120', tint: 'grayscale(.8) saturate(.2)', shoe: '#55545a', shoeLight: '#b7b3ae', image: 'assets/shoe.webp' },
    { name: 'Chalk / Ember', stage: '#b84b38', dark: '#91382d', light: '#e28a6e', rgb: '184, 75, 56', tint: 'saturate(1.05)', shoe: '#91362c', shoeLight: '#dc7963', image: 'assets/shoe.webp' },
    { name: 'Blush / Rose', stage: '#b7777c', dark: '#8d505a', light: '#e1a8a4', rgb: '183, 119, 124', tint: 'hue-rotate(-13deg) saturate(.7) brightness(1.06)', shoe: '#a65768', shoeLight: '#e2a2a2', image: 'assets/shoe.webp' },
    { name: 'Lilac / Plum', stage: '#807184', dark: '#51475e', light: '#b8a4c1', rgb: '128, 113, 132', tint: 'hue-rotate(228deg) saturate(.9)', shoe: '#5e4e6c', shoeLight: '#a58eb0', image: 'assets/shoe.webp' },
    { name: 'Sage / Moss', stage: '#777e68', dark: '#454e40', light: '#b5bd91', rgb: '119, 126, 104', tint: 'hue-rotate(75deg) saturate(.75)', shoe: '#566146', shoeLight: '#9ca77a', image: 'assets/shoe.webp' }
  ];

  const storageKey = 'aerodrift-store-state-v1';
  function readSavedState() {
    try { return JSON.parse(window.localStorage.getItem(storageKey) || '{}') || {}; }
    catch (_) { return {}; }
  }
  const savedState = readSavedState();
  let activeVariant = Number.isInteger(savedState.activeVariant) && savedState.activeVariant >= 0 && savedState.activeVariant < variants.length ? savedState.activeVariant : 3;
  let selectedSize = typeof savedState.selectedSize === 'string' ? savedState.selectedSize : '';
  let pendingAdd = false;
  let quantity = Number.isInteger(savedState.quantity) && savedState.quantity > 0 ? Math.min(10, savedState.quantity) : 1;
  let toastTimer;
  let cartHasItem = Boolean(savedState.cartHasItem);
  function persistState() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify({
        activeVariant, selectedSize, quantity, cartHasItem,
        wishlisted: wishlistBtn.getAttribute('aria-pressed') === 'true'
      }));
    } catch (_) { /* Private browsing or storage restrictions: keep the session usable. */ }
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('show'), 2400);
  }

  function setMode(mode) {
    const isBefore = mode === 'before';
    body.classList.toggle('is-before', isBefore);
    beforeAfter.classList.toggle('after-active', !isBefore);
    beforeBtn.classList.toggle('active', isBefore);
    afterBtn.classList.toggle('active', !isBefore);
    beforeBtn.setAttribute('aria-pressed', String(isBefore));
    afterBtn.setAttribute('aria-pressed', String(!isBefore));
  }
  beforeBtn.addEventListener('click', () => setMode('before'));
  afterBtn.addEventListener('click', () => setMode('after'));

  function applyVariant(index, notify = true) {
    activeVariant = (index + variants.length) % variants.length;
    const variant = variants[activeVariant];
    document.documentElement.style.setProperty('--stage', variant.stage);
    document.documentElement.style.setProperty('--stage-dark', variant.dark);
    document.documentElement.style.setProperty('--stage-light', variant.light);
    document.documentElement.style.setProperty('--stage-rgb', variant.rgb);
    document.documentElement.style.setProperty('--shoe-tint', variant.tint);
    stage.style.setProperty('--shoe-accent', variant.shoe);
    stage.style.setProperty('--shoe-light', variant.shoeLight);
    if (sneakerImage && sneakerImage.getAttribute('src') !== variant.image) {
      sneakerImage.classList.add('changing');
      const nextImage = new Image();
      nextImage.onload = () => {
        sneakerImage.src = variant.image;
        sneakerImage.alt = `AeroDrift ${variant.name} running sneaker`;
        requestAnimationFrame(() => sneakerImage.classList.remove('changing'));
      };
      nextImage.onerror = () => sneakerImage.classList.remove('changing');
      nextImage.src = variant.image;
    }
    swatches.forEach((button, i) => {
      const active = i === activeVariant;
      button.classList.toggle('selected', active);
      button.setAttribute('aria-pressed', String(active));
    });
    if (notify) showToast(`${variant.name} selected`);
    if (cartHasItem) document.getElementById('cartVariant').textContent = variant.name;
    persistState();
  }

  swatches.forEach(button => button.addEventListener('click', () => applyVariant(Number(button.dataset.index))));
  document.getElementById('prevColor').addEventListener('click', () => applyVariant(activeVariant - 1));
  document.getElementById('nextColor').addEventListener('click', () => applyVariant(activeVariant + 1));

  document.querySelectorAll('.feature-row').forEach(row => {
    row.addEventListener('click', () => {
      document.querySelectorAll('.feature-row').forEach(item => item.classList.remove('active'));
      row.classList.add('active');
      showToast(`${row.dataset.feature} — ${row.dataset.detail}`);
    });
  });

  wishlistBtn.addEventListener('click', () => {
    const saved = wishlistBtn.getAttribute('aria-pressed') !== 'true';
    wishlistBtn.setAttribute('aria-pressed', String(saved));
    wishlistBtn.querySelector('.heart').textContent = saved ? '♥' : '♡';
    showToast(saved ? 'AeroDrift added to your wishlist' : 'Removed from your wishlist');
    persistState();
  });

  function openModal() {
    sizeModal.classList.add('open');
    sizeModal.setAttribute('aria-hidden', 'false');
    window.setTimeout(() => shoeSize.focus(), 100);
  }
  function closeModal() {
    sizeModal.classList.remove('open');
    sizeModal.setAttribute('aria-hidden', 'true');
  }
  document.getElementById('openSizeGuide').addEventListener('click', () => {
    pendingAdd = false;
    openModal();
  });
  sizeModal.addEventListener('click', event => {
    if (event.target === sizeModal || event.target.closest('[data-close-modal]')) closeModal();
  });
  document.querySelector('[data-close-modal]').addEventListener('click', closeModal);

  function openCart() {
    cartBackdrop.classList.add('open');
    cartBackdrop.setAttribute('aria-hidden', 'false');
  }
  function closeCart() {
    cartBackdrop.classList.remove('open');
    cartBackdrop.setAttribute('aria-hidden', 'true');
  }
  document.querySelector('[data-open-cart]')?.addEventListener('click', openCart);
  document.querySelector('[data-close-cart]').addEventListener('click', closeCart);
  cartBackdrop.addEventListener('click', event => {
    if (event.target === cartBackdrop) closeCart();
  });

  function renderCart() {
    document.getElementById('cartCount').textContent = `(${cartHasItem ? quantity : 0})`;
    document.getElementById('cartEmpty').classList.toggle('hidden', cartHasItem);
    document.getElementById('cartItem').classList.toggle('hidden', !cartHasItem);
    document.getElementById('cartSummary').classList.toggle('hidden', !cartHasItem);
    if (cartHasItem) {
      document.getElementById('quantity').textContent = String(quantity);
      document.getElementById('cartVariant').textContent = variants[activeVariant].name;
      document.getElementById('cartSize').textContent = selectedSize ? `Size ${selectedSize}` : 'Size not selected';
      document.getElementById('subtotal').textContent = `$${(140 * quantity).toFixed(2)}`;
    }
  }
  function addItem() {
    if (!selectedSize) {
      pendingAdd = true;
      openModal();
      showToast('Choose your size to add this pair');
      return;
    }
    cartHasItem = true;
    quantity = Math.max(1, quantity);
    renderCart();
    openCart();
    showToast('AeroDrift added to your bag');
    persistState();
  }
  addToBagBtn.addEventListener('click', addItem);

  document.getElementById('saveSize').addEventListener('click', () => {
    if (!shoeSize.value) {
      showToast('Please choose a size first');
      shoeSize.focus();
      return;
    }
    selectedSize = shoeSize.value;
    closeModal();
    showToast(`Your size is set to ${selectedSize}`);
    if (pendingAdd) {
      pendingAdd = false;
      cartHasItem = true;
      quantity = 1;
      renderCart();
      openCart();
      persistState();
    } else if (cartHasItem) {
      renderCart();
    }
    persistState();
  });

  document.getElementById('removeItem').addEventListener('click', () => {
    cartHasItem = false;
    quantity = 1;
    renderCart();
    showToast('Item removed from your bag');
    persistState();
  });
  document.getElementById('minusQty').addEventListener('click', () => {
    quantity = Math.max(1, quantity - 1);
    renderCart();
    persistState();
  });
  document.getElementById('plusQty').addEventListener('click', () => {
    quantity = Math.min(10, quantity + 1);
    renderCart();
    persistState();
  });
  document.getElementById('checkoutBtn').addEventListener('click', () => {
    document.dispatchEvent(new CustomEvent('aerodrift:checkout', {
      detail: { variant: variants[activeVariant].name, size: selectedSize, quantity }
    }));
  });

  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    stage.addEventListener('pointermove', event => {
      const bounds = stage.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - .5;
      const y = (event.clientY - bounds.top) / bounds.height - .5;
      productWrap.style.transform = `translate3d(${x * 8}px, ${y * 6}px, 0) rotateX(${-y * 1.8}deg) rotateY(${x * 2.2}deg)`;
    });
    stage.addEventListener('pointerleave', () => { productWrap.style.transform = ''; });
  }

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      closeModal();
      closeCart();
    }
    if (event.key === 'ArrowLeft' && !sizeModal.classList.contains('open') && !cartBackdrop.classList.contains('open')) applyVariant(activeVariant - 1, false);
    if (event.key === 'ArrowRight' && !sizeModal.classList.contains('open') && !cartBackdrop.classList.contains('open')) applyVariant(activeVariant + 1, false);
  });

  const productPreload = new Image();
  productPreload.src = 'assets/shoe.webp';
  applyVariant(activeVariant, false);
  if (savedState.wishlisted) {
    wishlistBtn.setAttribute('aria-pressed', 'true');
    wishlistBtn.querySelector('.heart').textContent = '♥';
  }
  if (selectedSize) shoeSize.value = selectedSize;
  renderCart();
  persistState();
})();