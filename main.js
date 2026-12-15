// ── 1. 요소 ──────────────────────
const productList = document.querySelector('.product-list');
const cartCounter = document.querySelector('.cart-button__count');
const cartButton = document.querySelector('.cart-button');
const cartPanel = document.querySelector('.cart-panel');
const cartDim = document.querySelector('.cart-dim');
const cartCloseButton = document.querySelector('.cart-panel__close');
const cartPanelList = document.querySelector('.cart-panel__list');
const cartPanelTotal = document.querySelector('.cart-panel__total');

// ── 2. 상태 ──────────────────────
let products = [];
let cart = [];

// ── 3. 함수 ──────────────────────
function createProductCard(product) {
    return `
         <li class="product-card" data-id="${product.id}">
            <div class="product-card__thumb">
                <img class="product-card__image"
                        src="${product.thumbnail}"
                        alt="${product.title}"
                        width="300" height="300"
                        loading="lazy" decoding="async">
            </div>

            <p class="product-card__brand">${product.brand}</p>
            <h3 class="product-card__name">${product.title}</h3>

            <div class="product-card__price-row">
                <strong class="product-card__price">$${product.price}</strong>
            </div>

            <p class="product-card__rating">
                <span class="product-card__star" aria-hidden="true">★</span>
                <span class="product-card__score">${product.rating}</span>
                <span class="product-card__review-count">리뷰 ${product.reviews.length}</span>
            </p>
            <button class="product-card__add" type="button" data-id="${product.id}">담기</button>
        </li>
    `;
}

// 장바구니 상품 Html 반환
function createCartItem(item) {
    return `
        <li class="cart-item" data-id="${item.id}">
            <img class="cart-item__thumb" src="${item.thumbnail}" alt="">
            <p class="cart-item__name">${item.title}</p>
            <p class="cart-item__price">$${item.price}</p>
            <div class="cart-item__control">
                <button class="cart-item__minus" type="button">−</button>
                <span class="cart-item__count">${item.quantity}</span>
                <button class="cart-item__plus" type="button">+</button>
            </div>
            <button class="cart-item__remove" type="button">삭제</button>
        </li>
    `;
}

// 상품 API 호출
async function loadProducts() {
    const response = await fetch('https://dummyjson.com/products');

    if (!response.ok) {
        throw new Error(`상품 목록 요청 실패 (${response.status})`);
    }

    const data = await response.json();
    return data.products;
}

// 상품 렌더링
async function render() {
    productList.innerHTML = `<li class="product-list__loading">불러오는 중...</li>`;
    try {
        products = await loadProducts();

        productList.innerHTML = products.map((product) => createProductCard(product)).join('');
    } catch (error) {
        console.error(error);
        productList.innerHTML = `<li class="product-list__error">상품 리스트를 불러올 수 없습니다.</li>`;
    }
}

// 장바구니 상품 렌더링
function renderCart() {
    if (cart.length === 0) {
        cartPanelList.innerHTML = `<li class="cart-panel__empty">장바구니가 비어 있습니다.</li>`;
    } else {
        cartPanelList.innerHTML = cart.map((item) => createCartItem(item)).join('');
    }
}

function handleProductListClick(event) {
    const clicked = event.target;

    if (clicked.classList.contains('product-card__add')) {
        const productId = Number(clicked.dataset.id);
        const product = products.find((p) => p.id === productId);
        addToCart(product);
    }
}

function handleCartListClick(event) {
    const clicked = event.target;
    const isPlus = clicked.classList.contains('cart-item__plus');
    const isMinus = clicked.classList.contains('cart-item__minus');
    const isRemove = clicked.classList.contains('cart-item__remove');

    if (isPlus || isMinus || isRemove) {
        const itemEl = clicked.closest('.cart-item');
        const productId = Number(itemEl.dataset.id);
        if (isPlus) {
            changeQuantity(productId, 1);
        } else if (isMinus) {
            changeQuantity(productId, -1);
        } else {
            removeFromCart(productId);
        }
    }
}

// 뱃지는 상품 종류 수를 표시한다. 수량은 장바구니 상세에서 품목별로 보여준다.
function updateCartCount() {
    cartCounter.textContent = cart.length;
}

// 장바구니 합계 업데이트
function updateCartTotal() {
    const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    cartPanelTotal.textContent = `$${totalPrice.toFixed(2)}`;
}

// 장바구니 저장
function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
}

// 저장된 장바구니 복원
// 쿠키 · sessionStorage 버전은 docs/NOTES.md 와 커밋 faa8c14 에 있다.
function loadCart() {
    return JSON.parse(localStorage.getItem('cart')) ?? [];
}

// 카트 열기
function openCart() {
    cartPanel.hidden = false;
    cartDim.hidden = false;
}

// 카트 닫기
function closeCart() {
    cartPanel.hidden = true;
    cartDim.hidden = true;
}

// 카트 추가
function addToCart(product) {
    const productId = product.id;
    const cartItem = cart.find((item) => item.id === productId);
    if (cartItem) {
        cartItem.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    syncCart();
}

// 장바구니 아이템 수량 증감
function changeQuantity(productId, delta) {
    const cartItem = cart.find((item) => item.id === productId);
    const nextQuantity = cartItem.quantity + delta;

    // 수량은 1 미만이 될 수 없다. 삭제 버튼이 따로 있고,
    // 실수로 눌러 상품이 사라지면 다시 찾아 담아야 하기 때문이다.
    if (nextQuantity < 1) {
        return;
    }
    cartItem.quantity = nextQuantity;
    syncCart();
}

// 장바구니 아이템 삭제
function removeFromCart(productId) {
    cart = cart.filter((item) => item.id !== productId);
    syncCart();
}

// 카트 업데이트
function syncCart() {
    saveCart();
    updateCartCount();
    renderCart();
    updateCartTotal();
}

// ── 4. 시작 ──────────────────────
function init() {
    cart = loadCart();
    updateCartCount(); //헤더 반영
    renderCart(); // 장바구니 상품 목록 그리기
    updateCartTotal();

    productList.addEventListener('click', handleProductListClick);
    cartPanelList.addEventListener('click', handleCartListClick);
    cartButton.addEventListener('click', openCart);
    cartCloseButton.addEventListener('click', closeCart);
    cartDim.addEventListener('click', closeCart);

    render(); // 상품 목록 그리기
}

init();

class Cart {
    items = [];
    init() {}

    addItem(product) {
        this.items.push(product);
    }
}

const c = new Cart();
c.init();

c.addItem({ id: 1, name: '상품1', price: 1000 });
