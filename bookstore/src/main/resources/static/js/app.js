let currentUser = JSON.parse(localStorage.getItem("bookstore_user") || "null");
let cart = JSON.parse(localStorage.getItem("bookstore_cart") || "[]");
let allCategories = [];
let allBooks = [];
let selectedCategory = "ALL";
let selectedType = "ALL";
let isRegisterMode = false;

// --- KHỞI TẠO ---
document.addEventListener("DOMContentLoaded", async () => {
  renderAuthHeader();
  updateCartBadge();
  await loadStoreData();
});

async function loadStoreData() {
  try {
    const [categories, books] = await Promise.all([API.getCategories(), API.getBooks()]);
    allCategories = categories;
    allBooks = books;
    renderCategoryFilters();
    renderBooks();
  } catch (err) {
    showToast("Không thể kết nối Backend: " + err.message, "error");
  }
}

// --- TIỆN ÍCH ---
function isPhysical(book) {
  return book && book.stockQuantity !== undefined && book.stockQuantity !== null;
}

function formatMoney(amount) {
  return Number(amount || 0).toLocaleString("vi-VN") + " đ";
}

function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const el = document.createElement("div");
  const colors = type === "error" ? "bg-rose-600 text-white" : "bg-slate-900 text-white";
  el.className = `${colors} px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center gap-2 transition-all`;
  el.innerHTML = `<i class="fa-solid ${type === "error" ? "fa-circle-exclamation" : "fa-circle-check"}"></i><span>${message}</span>`;
  container.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function closeModal(id) {
  document.getElementById(id).classList.add("hidden");
}

// --- ĐIỀU HƯỚNG & PHÂN QUYỀN ---
function renderAuthHeader() {
  const authSection = document.getElementById("authSection");
  const navOrders = document.querySelector('[data-tab="orders"]');
  const navLibrary = document.querySelector('[data-tab="library"]');
  const navAdmin = document.querySelector('[data-tab="admin"]');

  navOrders.classList.add("hidden");
  navLibrary.classList.add("hidden");
  navAdmin.classList.add("hidden");

  if (!currentUser) {
    authSection.innerHTML = `
      <button onclick="openAuthModal(false)" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl transition">
        Đăng nhập
      </button>`;
    return;
  }

  if (currentUser.role === "CUSTOMER") {
    navOrders.classList.remove("hidden");
    navLibrary.classList.remove("hidden");
  } else if (currentUser.role === "ADMIN" || currentUser.role === "STAFF") {
    navAdmin.classList.remove("hidden");
  }

  const roleBadge =
    currentUser.role === "ADMIN"
      ? "bg-amber-100 text-amber-800"
      : currentUser.role === "STAFF"
      ? "bg-blue-100 text-blue-800"
      : "bg-emerald-100 text-emerald-800";

  authSection.innerHTML = `
    <div class="flex items-center gap-2">
      <div class="text-right hidden sm:block">
        <div class="text-xs font-bold text-slate-800">${currentUser.fullname}</div>
        <span class="text-[10px] font-bold px-2 py-0.5 rounded-full ${roleBadge}">${currentUser.role}</span>
      </div>
      <button onclick="handleLogout()" title="Đăng xuất" class="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition">
        <i class="fa-solid fa-right-from-bracket"></i>
      </button>
    </div>`;
}

function switchTab(tabName) {
  ["store", "orders", "library", "admin"].forEach((t) => {
    document.getElementById(`view-${t}`).classList.toggle("hidden", t !== tabName);
  });

  document.querySelectorAll(".nav-btn").forEach((btn) => {
    const active = btn.dataset.tab === tabName;
    btn.className = active
      ? "nav-btn px-3 py-2 rounded-lg text-sm font-semibold bg-indigo-50 text-indigo-700"
      : "nav-btn px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-100";
  });

  if (tabName === "store") loadStoreData();
  if (tabName === "orders") loadCustomerOrders();
  if (tabName === "library") loadCustomerLibrary();
  if (tabName === "admin") {
    document.getElementById("adminRoleSubtitle").textContent = `Đang đăng nhập với quyền: ${currentUser.role} (${currentUser.fullname})`;
    switchAdminSubTab("stats");
  }
}

// --- XÁC THỰC ---
function openAuthModal(register = false) {
  isRegisterMode = register;
  updateAuthModalUI();
  document.getElementById("authModal").classList.remove("hidden");
}

function toggleAuthMode() {
  isRegisterMode = !isRegisterMode;
  updateAuthModalUI();
}

function updateAuthModalUI() {
  document.getElementById("authModalTitle").textContent = isRegisterMode ? "Đăng ký tài khoản" : "Đăng nhập";
  document.getElementById("registerNameGroup").classList.toggle("hidden", !isRegisterMode);
  document.getElementById("demoQuickLogin").classList.toggle("hidden", isRegisterMode);
  document.getElementById("authSubmitBtn").textContent = isRegisterMode ? "Tạo tài khoản" : "Đăng nhập";
  document.getElementById("authSwitchText").textContent = isRegisterMode ? "Đã có tài khoản?" : "Chưa có tài khoản?";
  document.getElementById("authSwitchBtn").textContent = isRegisterMode ? "Đăng nhập" : "Đăng ký ngay";
}

function quickFillLogin(email, password) {
  document.getElementById("authEmail").value = email;
  document.getElementById("authPassword").value = password;
}

async function submitAuthForm(e) {
  e.preventDefault();
  const email = document.getElementById("authEmail").value.trim();
  const password = document.getElementById("authPassword").value;
  const fullname = document.getElementById("authFullname").value.trim();

  try {
    if (isRegisterMode) {
      await API.register(fullname, email, password);
      showToast("Đăng ký thành công! Đang tự động đăng nhập...");
    }
    const session = await API.login(email, password);
    currentUser = session;
    localStorage.setItem("bookstore_user", JSON.stringify(session));
    closeModal("authModal");
    renderAuthHeader();
    showToast(`Xin chào ${session.fullname}!`);

    if (session.role === "ADMIN" || session.role === "STAFF") {
      switchTab("admin");
    }
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function handleLogout() {
  try {
    await API.logout();
  } catch {}
  currentUser = null;
  localStorage.removeItem("bookstore_user");
  renderAuthHeader();
  switchTab("store");
  showToast("Đã đăng xuất");
}

// --- CỬA HÀNG SÁCH ---
function renderCategoryFilters() {
  const container = document.getElementById("categoryFilters");
  const buttons = [
    `<button onclick="setCategoryFilter('ALL')" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
      selectedCategory === "ALL" ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
    }">Tất cả danh mục</button>`,
    ...allCategories.map(
      (c) => `<button onclick="setCategoryFilter(${c.categoryId})" class="px-3.5 py-1.5 rounded-xl text-xs font-semibold transition ${
        selectedCategory === c.categoryId ? "bg-slate-900 text-white" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
      }">${c.name}</button>`
    ),
  ];
  container.innerHTML = buttons.join("");
}

function setCategoryFilter(catId) {
  selectedCategory = catId;
  renderCategoryFilters();
  renderBooks();
}

function setTypeFilter(type) {
  selectedType = type;
  ["ALL", "PHYSICAL", "EBOOK"].forEach((t) => {
    const btn = document.getElementById(`type-${t}`);
    btn.className =
      t === type
        ? "type-btn px-3 py-1.5 rounded-lg bg-indigo-600 text-white"
        : "type-btn px-3 py-1.5 rounded-lg text-slate-600 hover:bg-slate-100";
  });
  renderBooks();
}

async function handleSearch() {
  const keyword = document.getElementById("searchInput").value.trim();
  try {
    allBooks = keyword ? await API.searchBooks(keyword) : await API.getBooks();
    renderBooks();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function renderBooks() {
  const grid = document.getElementById("booksGrid");
  const filtered = allBooks.filter((b) => {
    const matchCat = selectedCategory === "ALL" || b.categoryId === selectedCategory;
    const physical = isPhysical(b);
    const matchType =
      selectedType === "ALL" ||
      (selectedType === "PHYSICAL" && physical) ||
      (selectedType === "EBOOK" && !physical);
    return matchCat && matchType;
  });

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center py-12 text-slate-400">Không tìm thấy cuốn sách nào phù hợp.</div>`;
    return;
  }

  grid.innerHTML = filtered
    .map((book) => {
      const physical = isPhysical(book);
      const outOfStock = physical && book.stockQuantity <= 0;
      const badge = physical
        ? `<span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800"><i class="fa-solid fa-box mr-1"></i>Sách giấy • Còn ${book.stockQuantity}</span>`
        : `<span class="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800"><i class="fa-solid fa-tablet-screen-button mr-1"></i>E-book • ${book.fileFormat}</span>`;

      const meta = physical
        ? `${book.coverType || "Bìa mềm"} • ${book.weightGram}g`
        : `Dung lượng ${book.filesizeMB} MB • Mở khóa ngay`;

      return `
        <div class="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between hover:shadow-md transition">
          <div class="space-y-2.5">
            <div class="flex items-center justify-between gap-2">
              ${badge}
              <span class="text-xs text-slate-400 font-mono">${book.bookId}</span>
            </div>
            <h3 class="font-bold text-slate-900 text-base line-clamp-2">${book.title}</h3>
            <p class="text-xs text-slate-500"><i class="fa-solid fa-pen-nib mr-1"></i>${book.author}</p>
            <p class="text-xs text-slate-500 line-clamp-2">${book.description || ""}</p>
          </div>
          <div class="pt-4 mt-4 border-t border-slate-100 space-y-3">
            <div class="flex items-baseline justify-between">
              <span class="text-lg font-extrabold text-indigo-600">${formatMoney(book.price)}</span>
              <span class="text-[11px] text-slate-400">${meta}</span>
            </div>
            <button onclick="addToCart('${book.bookId}')" ${outOfStock ? "disabled" : ""}
              class="w-full py-2.5 rounded-xl text-xs font-semibold transition ${
                outOfStock
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-indigo-600 hover:bg-indigo-700 text-white"
              }">
              ${outOfStock ? "Tạm hết hàng" : '<i class="fa-solid fa-cart-plus mr-1.5"></i>Thêm vào giỏ'}
            </button>
          </div>
        </div>`;
    })
    .join("");
}

// --- GIỎ HÀNG & CHECKOUT ---
function saveCart() {
  localStorage.setItem("bookstore_cart", JSON.stringify(cart));
  updateCartBadge();
}

function updateCartBadge() {
  const total = cart.reduce((sum, item) => sum + item.quantity, 0);
  const badge = document.getElementById("cartBadge");
  badge.textContent = total;
  badge.classList.toggle("hidden", total === 0);
}

function toggleCart(open) {
  document.getElementById("cartDrawer").classList.toggle("hidden", !open);
  if (open) renderCart();
}

function addToCart(bookId) {
  const book = allBooks.find((b) => b.bookId === bookId);
  if (!book) return;

  const physical = isPhysical(book);
  const existing = cart.find((i) => i.bookId === bookId);

  if (existing) {
    if (!physical) {
      showToast("E-book chỉ cần mua 1 bản để mở khóa vĩnh viễn!");
      return;
    }
    if (existing.quantity + 1 > book.stockQuantity) {
      showToast(`Kho chỉ còn ${book.stockQuantity} cuốn!`, "error");
      return;
    }
    existing.quantity += 1;
  } else {
    cart.push({ bookId, quantity: 1 });
  }

  saveCart();
  showToast(`Đã thêm "${book.title}" vào giỏ`);
}

function changeCartQty(bookId, delta) {
  const idx = cart.findIndex((i) => i.bookId === bookId);
  if (idx === -1) return;

  const book = allBooks.find((b) => b.bookId === bookId);
  const newQty = cart[idx].quantity + delta;

  if (newQty <= 0) {
    cart.splice(idx, 1);
  } else if (book && isPhysical(book) && newQty > book.stockQuantity) {
    showToast(`Vượt quá tồn kho (${book.stockQuantity} cuốn)`, "error");
    return;
  } else {
    cart[idx].quantity = newQty;
  }
  saveCart();
  renderCart();
}

function renderCart() {
  const container = document.getElementById("cartItemsContainer");
  const footer = document.getElementById("cartFooter");

  if (cart.length === 0) {
    container.innerHTML = `<div class="text-center py-16 text-slate-400 text-sm">Giỏ hàng đang trống.</div>`;
    footer.innerHTML = "";
    return;
  }

  let subtotal = 0;
  let hasPhysical = false;

  container.innerHTML = cart
    .map((item) => {
      const book = allBooks.find((b) => b.bookId === item.bookId);
      if (!book) return "";
      const physical = isPhysical(book);
      if (physical) hasPhysical = true;
      subtotal += Number(book.price) * item.quantity;

      return `
        <div class="flex items-start justify-between gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
          <div class="space-y-1">
            <div class="text-sm font-bold text-slate-800">${book.title}</div>
            <div class="text-xs text-slate-500">${formatMoney(book.price)} • ${physical ? "Sách giấy" : "E-book (0đ ship)"}</div>
          </div>
          <div class="flex items-center gap-2">
            ${
              physical
                ? `<button onclick="changeCartQty('${book.bookId}', -1)" class="w-7 h-7 rounded-lg bg-white border border-slate-300 text-xs font-bold">-</button>
                   <span class="text-sm font-semibold w-5 text-center">${item.quantity}</span>
                   <button onclick="changeCartQty('${book.bookId}', 1)" class="w-7 h-7 rounded-lg bg-white border border-slate-300 text-xs font-bold">+</button>`
                : `<span class="text-xs font-semibold px-2 py-1 bg-emerald-100 text-emerald-700 rounded-lg">x1 bản số</span>
                   <button onclick="changeCartQty('${book.bookId}', -1)" class="text-rose-500 text-xs ml-1"><i class="fa-solid fa-trash"></i></button>`
            }
          </div>
        </div>`;
    })
    .join("");

  footer.innerHTML = `
    ${
      hasPhysical
        ? `<div>
             <label class="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ nhận sách giấy *</label>
             <input id="checkoutAddress" type="text" placeholder="Số nhà, đường, quận/huyện, thành phố..."
               class="w-full px-3 py-2 border border-slate-300 rounded-xl text-sm bg-white" />
           </div>`
        : `<div class="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-xl">
             <i class="fa-solid fa-bolt mr-1"></i>Đơn chỉ gồm E-book: Miễn phí vận chuyển & mở khóa đọc ngay sau khi thanh toán!
           </div>`
    }
    <div class="flex justify-between text-sm font-bold text-slate-800 pt-1">
      <span>Tạm tính tiền sách:</span>
      <span class="text-indigo-600 text-base">${formatMoney(subtotal)}</span>
    </div>
    ${hasPhysical ? `<p class="text-[11px] text-slate-400">* Phí vận chuyển sách giấy sẽ được tính tự động theo trọng lượng.</p>` : ""}
    <button onclick="submitCheckout(${hasPhysical})" class="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-sm transition">
      Xác nhận đặt hàng & Thanh toán
    </button>`;
}

async function submitCheckout(hasPhysical) {
  if (!currentUser) {
    toggleCart(false);
    openAuthModal(false);
    showToast("Vui lòng đăng nhập để thanh toán!", "error");
    return;
  }
  if (currentUser.role !== "CUSTOMER") {
    showToast("Vui lòng dùng tài khoản CUSTOMER để đặt mua sách!", "error");
    return;
  }

  const shippingAddress = hasPhysical ? document.getElementById("checkoutAddress").value.trim() : null;
  if (hasPhysical && !shippingAddress) {
    showToast("Vui lòng nhập địa chỉ giao hàng!", "error");
    return;
  }

  try {
    const res = await API.checkout({
      customerId: currentUser.userId,
      shippingAddress,
      items: cart,
    });
    cart = [];
    saveCart();
    toggleCart(false);
    showToast(`Đặt hàng thành công! Mã đơn: ${res.order.orderId}`);
    switchTab(hasPhysical ? "orders" : "library");
  } catch (err) {
    showToast(err.message, "error");
  }
}

// --- ĐƠN HÀNG & TỦ E-BOOK KHÁCH HÀNG ---
async function loadCustomerOrders() {
  if (!currentUser) return;
  const container = document.getElementById("ordersList");
  try {
    const orders = await API.getCustomerOrders(currentUser.userId);
    if (orders.length === 0) {
      container.innerHTML = `<div class="bg-white p-8 rounded-2xl text-center text-slate-400 border border-slate-200">Bạn chưa có đơn hàng nào.</div>`;
      return;
    }

    container.innerHTML = orders
      .map((o) => {
        const statusColor =
          o.status === "COMPLETED"
            ? "bg-emerald-100 text-emerald-800"
            : o.status === "CANCELLED"
            ? "bg-rose-100 text-rose-800"
            : "bg-amber-100 text-amber-800";

        return `
          <div class="bg-white p-5 rounded-2xl border border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div class="space-y-1">
              <div class="flex items-center gap-2.5">
                <span class="font-mono font-bold text-slate-900">${o.orderId}</span>
                <span class="text-xs font-bold px-2.5 py-0.5 rounded-full ${statusColor}">${o.status}</span>
              </div>
              <div class="text-xs text-slate-500">
                Ngày đặt: ${new Date(o.createdAt).toLocaleString("vi-VN")} • Phí ship: ${formatMoney(o.shippingFee)}
              </div>
              ${o.shippingAddress ? `<div class="text-xs text-slate-500"><i class="fa-solid fa-location-dot mr-1"></i>${o.shippingAddress}</div>` : ""}
            </div>
            <div class="flex items-center gap-3">
              <div class="text-right mr-2">
                <div class="text-xs text-slate-400">Tổng thanh toán</div>
                <div class="font-extrabold text-indigo-600">${formatMoney(o.totalAmount)}</div>
              </div>
              <button onclick="openOrderDetail('${o.orderId}')" class="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl">
                Chi tiết
              </button>
              ${
                o.status === "PAID_PROCESSING"
                  ? `<button onclick="handleCancelOrder('${o.orderId}')" class="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold rounded-xl">
                       Hủy đơn
                     </button>`
                  : ""
              }
            </div>
          </div>`;
      })
      .join("");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function openOrderDetail(orderId) {
  try {
    const data = await API.getOrderDetails(orderId);
    const { order, items, shipment } = data;
    document.getElementById("orderDetailContent").innerHTML = `
      <div class="space-y-4 text-sm">
        <div class="bg-slate-50 p-4 rounded-xl flex justify-between items-center">
          <div>
            <div class="font-bold">Mã đơn: ${order.orderId}</div>
            <div class="text-xs text-slate-500">Trạng thái: <b>${order.status}</b></div>
          </div>
          ${
            shipment
              ? `<div class="text-right text-xs">
                   <div class="font-semibold text-indigo-600">Vận đơn: ${shipment.trackingCode}</div>
                   <div>Giao hàng: <b>${shipment.status}</b></div>
                 </div>`
              : `<span class="text-xs text-emerald-700 font-semibold">Đơn kỹ thuật số (Không giao vận)</span>`
          }
        </div>
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 text-xs text-slate-500">
              <th class="py-2">Sách</th>
              <th class="py-2">Loại</th>
              <th class="py-2 text-center">SL</th>
              <th class="py-2 text-right">Thành tiền</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${items
              .map(
                (i) => `
              <tr>
                <td class="py-2.5 font-medium">${i.title}</td>
                <td class="py-2.5 text-xs">${i.bookType}</td>
                <td class="py-2.5 text-center">${i.quantity}</td>
                <td class="py-2.5 text-right font-semibold">${formatMoney(i.subtotal)}</td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
        <div class="border-t border-slate-200 pt-3 text-right space-y-1 text-xs">
          <div>Phí vận chuyển: <b>${formatMoney(order.shippingFee)}</b></div>
          <div class="text-base font-extrabold text-indigo-600">Tổng cộng: ${formatMoney(order.totalAmount)}</div>
        </div>
      </div>`;
    document.getElementById("orderDetailModal").classList.remove("hidden");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function handleCancelOrder(orderId) {
  if (!confirm(`Xác nhận hủy đơn hàng ${orderId}? Tồn kho sách giấy sẽ được hoàn lại.`)) return;
  try {
    await API.cancelOrder(orderId);
    showToast("Đã hủy đơn hàng và hoàn tồn kho!");
    loadCustomerOrders();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadCustomerLibrary() {
  if (!currentUser) return;
  const grid = document.getElementById("libraryGrid");
  try {
    const ebooks = await API.getLibrary(currentUser.userId);
    if (ebooks.length === 0) {
      grid.innerHTML = `<div class="col-span-full bg-white p-8 rounded-2xl text-center text-slate-400 border border-slate-200">Tủ sách điện tử của bạn đang trống.</div>`;
      return;
    }

    grid.innerHTML = ebooks
      .map(
        (b) => `
        <div class="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col justify-between space-y-4">
          <div class="space-y-2">
            <span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">${b.fileFormat} • ${b.filesizeMB} MB</span>
            <h3 class="font-bold text-slate-900">${b.title}</h3>
            <p class="text-xs text-slate-500">${b.author}</p>
          </div>
          <button onclick="openEbookReader('${b.bookId}')" class="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl">
            <i class="fa-solid fa-book-open mr-1.5"></i>Đọc / Tải E-book
          </button>
        </div>`
      )
      .join("");
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function openEbookReader(bookId) {
  try {
    const res = await API.readEbook(currentUser.userId, bookId);
    document.getElementById("readerTitle").textContent = res.ebook.title;
    document.getElementById("readerBody").innerHTML = `
      <div class="bg-emerald-50 border border-emerald-200 text-emerald-800 p-3 rounded-xl text-xs font-medium">
        <i class="fa-solid fa-lock-open mr-1"></i>${res.message}
      </div>
      <div class="bg-slate-900 text-slate-200 p-5 rounded-xl font-mono text-xs space-y-2">
        <div>Tác giả: ${res.ebook.author}</div>
        <div>Định dạng: ${res.ebook.fileFormat} (${res.ebook.filesizeMB} MB)</div>
        <div>Đường dẫn lưu trữ: ${res.downloadUrl}</div>
        <hr class="border-slate-700 my-3" />
        <p class="text-slate-400 leading-relaxed">
          [Nội dung xem trước E-book "${res.ebook.title}"] — Hệ thống đã xác thực quyền sở hữu hợp lệ trong bảng digital_library.
        </p>
      </div>`;
    document.getElementById("ebookReaderModal").classList.remove("hidden");
  } catch (err) {
    showToast(err.message, "error");
  }
}

// --- QUẢN TRỊ (ADMIN / STAFF) ---
function switchAdminSubTab(subtab) {
  ["stats", "shipments", "inventory"].forEach((s) => {
    document.getElementById(`admin-panel-${s}`).classList.toggle("hidden", s !== subtab);
    const btn = document.getElementById(`subtab-${s}`);
    btn.className =
      s === subtab
        ? "admin-subtab px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-600 text-white"
        : "admin-subtab px-4 py-2 rounded-xl text-sm font-semibold bg-white border border-slate-200 text-slate-700";
  });

  if (subtab === "stats") loadAdminStats();
  if (subtab === "shipments") loadAdminShipments();
  if (subtab === "inventory") loadAdminInventory();
}

async function loadAdminStats() {
  const panel = document.getElementById("admin-panel-stats");
  try {
    const stats = await API.getStats();
    const s = stats.ordersByStatus || {};
    panel.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white p-5 rounded-2xl border border-slate-200">
          <div class="text-xs text-slate-500">Doanh thu thực tế</div>
          <div class="text-2xl font-extrabold text-indigo-600 mt-1">${formatMoney(stats.totalRevenue)}</div>
        </div>
        <div class="bg-white p-5 rounded-2xl border border-slate-200">
          <div class="text-xs text-slate-500">Tổng đơn hàng</div>
          <div class="text-2xl font-extrabold text-slate-900 mt-1">${stats.totalOrders}</div>
          <div class="text-[11px] text-slate-400 mt-1">Hoàn tất: ${s.COMPLETED || 0} • Đang xử lý: ${s.PAID_PROCESSING || 0} • Hủy: ${s.CANCELLED || 0}</div>
        </div>
        <div class="bg-white p-5 rounded-2xl border border-slate-200">
          <div class="text-xs text-slate-500">Đầu sách hệ thống</div>
          <div class="text-2xl font-extrabold text-slate-900 mt-1">${stats.totalBooks}</div>
        </div>
        <div class="bg-white p-5 rounded-2xl border border-slate-200">
          <div class="text-xs text-slate-500">Tài khoản người dùng</div>
          <div class="text-2xl font-extrabold text-slate-900 mt-1">${stats.totalUsers}</div>
        </div>
      </div>

      <div class="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
        <h3 class="font-bold text-slate-800"><i class="fa-solid fa-triangle-exclamation text-amber-500 mr-2"></i>Cảnh báo sách giấy sắp hết hàng (&lt; 5 cuốn)</h3>
        ${
          stats.lowStockBooks.length === 0
            ? `<p class="text-sm text-emerald-600">Tất cả đầu sách giấy đều còn đủ tồn kho.</p>`
            : `<div class="divide-y divide-slate-100">
                 ${stats.lowStockBooks
                   .map(
                     (b) => `
                   <div class="py-2.5 flex items-center justify-between text-sm">
                     <span><b>${b.bookId}</b> — ${b.title}</span>
                     <span class="font-bold text-rose-600">Còn ${b.stockQuantity} cuốn</span>
                   </div>`
                   )
                   .join("")}
               </div>`
        }
      </div>`;
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadAdminShipments(statusFilter = "") {
  const panel = document.getElementById("admin-panel-shipments");
  try {
    const shipments = await API.getShipments(statusFilter);
    panel.innerHTML = `
      <div class="flex flex-wrap gap-2">
        <button onclick="loadAdminShipments('')" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white border border-slate-200">Tất cả</button>
        <button onclick="loadAdminShipments('WAITING_CONFIRM')" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800">Chờ xác nhận</button>
        <button onclick="loadAdminShipments('SHIPPING')" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-blue-50 text-blue-800">Đang giao</button>
        <button onclick="loadAdminShipments('DELIVERED')" class="px-3 py-1.5 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800">Đã giao</button>
      </div>
      <div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th class="p-3.5">Mã vận đơn</th>
              <th class="p-3.5">Mã đơn</th>
              <th class="p-3.5">Địa chỉ giao</th>
              <th class="p-3.5">Trạng thái</th>
              <th class="p-3.5 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${shipments
              .map(
                (sh) => `
              <tr>
                <td class="p-3.5 font-mono text-xs font-bold">${sh.trackingCode}</td>
                <td class="p-3.5 font-mono text-xs">${sh.orderId}</td>
                <td class="p-3.5 text-xs">${sh.shipmentAddress}</td>
                <td class="p-3.5"><span class="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100">${sh.status}</span></td>
                <td class="p-3.5 text-right">
                  ${
                    sh.status === "WAITING_CONFIRM"
                      ? `<button onclick="advanceShipment('${sh.shipmentId}', 'SHIPPING')" class="px-3 py-1.5 bg-blue-600 text-white text-xs font-semibold rounded-lg">Duyệt gửi hàng</button>`
                      : sh.status === "SHIPPING"
                      ? `<button onclick="advanceShipment('${sh.shipmentId}', 'DELIVERED')" class="px-3 py-1.5 bg-emerald-600 text-white text-xs font-semibold rounded-lg">Xác nhận đã giao</button>`
                      : `<span class="text-xs text-slate-400">Hoàn tất</span>`
                  }
                </td>
              </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </div>`;
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function advanceShipment(shipmentId, nextStatus) {
  try {
    await API.updateShipmentStatus(shipmentId, nextStatus);
    showToast(`Đã cập nhật vận đơn sang ${nextStatus}`);
    loadAdminShipments();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadAdminInventory() {
  const panel = document.getElementById("admin-panel-inventory");
  const isAdmin = currentUser && currentUser.role === "ADMIN";
  try {
    const [books, categories] = await Promise.all([API.getBooks(), API.getCategories()]);
    allBooks = books;
    allCategories = categories;

    panel.innerHTML = `
      ${
        isAdmin
          ? `<div class="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-2xl border border-slate-200">
               <div class="flex items-center gap-2">
                 <input id="newCategoryName" type="text" placeholder="Tên thể loại mới..." class="px-3 py-2 border border-slate-300 rounded-xl text-xs" />
                 <button onclick="handleCreateCategory()" class="px-3.5 py-2 bg-slate-800 text-white text-xs font-semibold rounded-xl">+ Thêm thể loại</button>
               </div>
               <button onclick="openBookModal()" class="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl">
                 <i class="fa-solid fa-plus mr-1"></i>Thêm sách mới
               </button>
             </div>`
          : ""
      }
      <div class="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="bg-slate-50 border-b border-slate-200 text-xs text-slate-500">
            <tr>
              <th class="p-3.5">Mã</th>
              <th class="p-3.5">Tên sách</th>
              <th class="p-3.5">Loại</th>
              <th class="p-3.5">Giá bán</th>
              <th class="p-3.5">Tồn kho</th>
              ${isAdmin ? '<th class="p-3.5 text-right">Quản lý (Admin)</th>' : ""}
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            ${books
              .map((b) => {
                const physical = isPhysical(b);
                return `
                  <tr>
                    <td class="p-3.5 font-mono text-xs font-bold">${b.bookId}</td>
                    <td class="p-3.5 font-medium">${b.title}</td>
                    <td class="p-3.5 text-xs">${physical ? "Sách giấy" : `E-book (${b.fileFormat})`}</td>
                    <td class="p-3.5 font-semibold">${formatMoney(b.price)}</td>
                    <td class="p-3.5">
                      ${
                        physical
                          ? `<div class="flex items-center gap-1.5">
                               <input id="stock-${b.bookId}" type="number" min="0" value="${b.stockQuantity}" class="w-16 px-2 py-1 border border-slate-300 rounded-lg text-xs" />
                               <button onclick="handleSaveStock('${b.bookId}')" class="px-2.5 py-1 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-semibold">Lưu</button>
                             </div>`
                          : `<span class="text-xs text-emerald-600 font-medium">Không giới hạn</span>`
                      }
                    </td>
                    ${
                      isAdmin
                        ? `<td class="p-3.5 text-right space-x-2">
                             <button onclick="openBookModal('${b.bookId}')" class="text-xs text-blue-600 hover:underline font-semibold">Sửa</button>
                             <button onclick="handleDeleteBook('${b.bookId}')" class="text-xs text-rose-600 hover:underline font-semibold">Xóa</button>
                           </td>`
                        : ""
                    }
                  </tr>`;
              })
              .join("")}
          </tbody>
        </table>
      </div>`;
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function handleSaveStock(bookId) {
  const qty = Number(document.getElementById(`stock-${bookId}`).value);
  try {
    await API.updateStock(bookId, qty);
    showToast(`Đã cập nhật tồn kho ${bookId} thành ${qty}`);
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function handleCreateCategory() {
  const name = document.getElementById("newCategoryName").value.trim();
  if (!name) return;
  try {
    await API.createCategory(name);
    showToast(`Đã tạo thể loại "${name}"`);
    loadAdminInventory();
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function handleDeleteBook(bookId) {
  if (!confirm(`Xóa vĩnh viễn sách ${bookId}?`)) return;
  try {
    await API.deleteBook(bookId);
    showToast(`Đã xóa sách ${bookId}`);
    loadAdminInventory();
  } catch (err) {
    showToast(err.message, "error");
  }
}

function toggleBookTypeFields() {
  const type = document.getElementById("bfBookType").value;
  document.getElementById("physicalFields").classList.toggle("hidden", type !== "PHYSICAL");
  document.getElementById("ebookFields").classList.toggle("hidden", type !== "EBOOK");
}

function openBookModal(bookId = null) {
  const catSelect = document.getElementById("bfCategoryId");
  catSelect.innerHTML = allCategories.map((c) => `<option value="${c.categoryId}">${c.name}</option>`).join("");

  const isEdit = Boolean(bookId);
  document.getElementById("bfMode").value = isEdit ? "EDIT" : "CREATE";
  document.getElementById("bookFormTitle").textContent = isEdit ? `Cập nhật sách ${bookId}` : "Thêm sách mới";
  document.getElementById("bfBookId").disabled = isEdit;
  document.getElementById("bfBookType").disabled = isEdit;

  if (isEdit) {
    const b = allBooks.find((item) => item.bookId === bookId);
    const physical = isPhysical(b);
    document.getElementById("bfBookId").value = b.bookId;
    document.getElementById("bfBookType").value = physical ? "PHYSICAL" : "EBOOK";
    document.getElementById("bfCategoryId").value = b.categoryId;
    document.getElementById("bfPrice").value = b.price;
    document.getElementById("bfTitle").value = b.title;
    document.getElementById("bfAuthor").value = b.author;
    document.getElementById("bfDescription").value = b.description || "";
    if (physical) {
      document.getElementById("bfWeight").value = b.weightGram;
      document.getElementById("bfStock").value = b.stockQuantity;
      document.getElementById("bfCover").value = b.coverType || "";
    } else {
      document.getElementById("bfFormat").value = b.fileFormat;
      document.getElementById("bfFilesize").value = b.filesizeMB;
      document.getElementById("bfStoragePath").value = b.storagePath || "";
    }
  } else {
    document.getElementById("bookForm").reset();
    document.getElementById("bfBookType").value = "PHYSICAL";
  }

  toggleBookTypeFields();
  document.getElementById("bookFormModal").classList.remove("hidden");
}

async function submitBookForm(e) {
  e.preventDefault();
  const mode = document.getElementById("bfMode").value;
  const type = document.getElementById("bfBookType").value;
  const bookId = document.getElementById("bfBookId").value.trim();

  const basePayload = {
    bookId,
    categoryId: Number(document.getElementById("bfCategoryId").value),
    title: document.getElementById("bfTitle").value.trim(),
    author: document.getElementById("bfAuthor").value.trim(),
    price: Number(document.getElementById("bfPrice").value),
    description: document.getElementById("bfDescription").value.trim(),
  };

  try {
    if (type === "PHYSICAL") {
      const payload = {
        ...basePayload,
        weightGram: Number(document.getElementById("bfWeight").value),
        stockQuantity: Number(document.getElementById("bfStock").value),
        coverType: document.getElementById("bfCover").value.trim(),
      };
      if (mode === "CREATE") await API.createPhysicalBook(payload);
      else await API.updatePhysicalBook(bookId, payload);
    } else {
      const payload = {
        ...basePayload,
        fileFormat: document.getElementById("bfFormat").value,
        filesizeMB: Number(document.getElementById("bfFilesize").value),
        storagePath: document.getElementById("bfStoragePath").value.trim(),
      };
      if (mode === "CREATE") await API.createEBook(payload);
      else await API.updateEBook(bookId, payload);
    }

    closeModal("bookFormModal");
    showToast(mode === "CREATE" ? "Đã thêm sách mới!" : "Đã cập nhật sách!");
    loadAdminInventory();
  } catch (err) {
    showToast(err.message, "error");
  }
}