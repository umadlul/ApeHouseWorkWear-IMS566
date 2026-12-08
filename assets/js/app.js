/* ==========================================================================
   APE HOUSE — shared application script
   Handles: site header/footer rendering, authentication, cart, wishlist,
   notifications and small UI helpers used by every page.
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     1. Tiny helpers
     ------------------------------------------------------------------------ */
  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));

  // Admin pages live one folder deep, so asset links need a ../ prefix.
  const BASE = location.pathname.includes("/admin/") ? "../" : "";

  const money = (n) =>
    "RM " +
    Number(n).toLocaleString("en-MY", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  const esc = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const staff = (n) => Number(n).toLocaleString("en-MY");

  const read = (key, fallback) => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (err) {
      return fallback;
    }
  };

  const write = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* storage might be full or blocked — fail quietly */
    }
  };

  /* ------------------------------------------------------------------------
     2. Auth (hardcoded demo accounts + localStorage sign-ups)
     ------------------------------------------------------------------------ */
  const ACCOUNTS_KEY = "ape_accounts";
  const SESSION_KEY = "ape_session";

  const DEFAULT_ACCOUNTS = [
    {
      username: "user1",
      password: "user123",
      role: "user",
      name: "Hafiz Salim",
      email: "user1@apehouse.example",
      joined: "2025-02-14",
      phone: "+60 12-345 6789",
      city: "Kuala Lumpur",
    },
    {
      username: "admin1",
      password: "admin123",
      role: "admin",
      name: "Store Manager",
      email: "admin1@apehouse.example",
      joined: "2024-11-01",
      phone: "+60 19-876 5432",
      city: "Kuala Lumpur",
    },
  ];

  function accounts() {
    const saved = read(ACCOUNTS_KEY, null);
    if (!saved || !Array.isArray(saved) || !saved.length) {
      write(ACCOUNTS_KEY, DEFAULT_ACCOUNTS);
      return DEFAULT_ACCOUNTS.slice();
    }
    // Always keep the two demo logins available even if storage was tampered with.
    let changed = false;
    DEFAULT_ACCOUNTS.forEach((demo) => {
      const existing = saved.find((a) => a.username.toLowerCase() === demo.username);
      if (!existing) {
        saved.push(demo);
        changed = true;
      } else if (existing.name !== demo.name || existing.email !== demo.email) {
        // Keep stored demo profiles in sync when the demo data changes.
        existing.name = demo.name;
        existing.email = demo.email;
        changed = true;
      }
    });
    if (changed) write(ACCOUNTS_KEY, saved);
    return saved;
  }

  function login(username, password) {
    const found = accounts().find(
      (a) => a.username.toLowerCase() === String(username).trim().toLowerCase()
    );
    if (!found) return { ok: false, message: "No account found with that username." };
    if (found.password !== password)
      return { ok: false, message: "Incorrect password. Check caps lock and try again." };

    const session = {
      username: found.username,
      name: found.name,
      email: found.email,
      role: found.role,
      loginAt: new Date().toISOString(),
    };
    write(SESSION_KEY, session);
    return { ok: true, session };
  }

  function register(data) {
    const list = accounts();
    if (list.some((a) => a.username.toLowerCase() === data.username.toLowerCase()))
      return { ok: false, message: "That username is already taken. Try another." };
    if (list.some((a) => a.email.toLowerCase() === data.email.toLowerCase()))
      return { ok: false, message: "An account with that email already exists." };

    const account = {
      username: data.username,
      password: data.password,
      role: "user",
      name: data.name,
      email: data.email,
      joined: new Date().toISOString().slice(0, 10),
      phone: data.phone || "",
      city: data.city || "",
    };
    list.push(account);
    write(ACCOUNTS_KEY, list);
    const session = {
      username: account.username,
      name: account.name,
      email: account.email,
      role: account.role,
      loginAt: new Date().toISOString(),
    };
    write(SESSION_KEY, session);
    return { ok: true, session };
  }

  const currentUser = () => read(SESSION_KEY, null);

  function logout() {
    localStorage.removeItem(SESSION_KEY);
    const onAdmin = location.pathname.includes("/admin/");
    location.href = onAdmin ? "../index.html" : "index.html";
  }

  /* ------------------------------------------------------------------------
     3. Cart
     ------------------------------------------------------------------------ */
  const CART_KEY = "ape_cart";

  const cart = {
    all: () => read(CART_KEY, []),
    save(items) {
      write(CART_KEY, items);
      paintCartCount();
      renderCart();
    },
    count() {
      return cart.all().reduce((sum, line) => sum + line.qty, 0);
    },
    subtotal() {
      return cart.all().reduce((sum, line) => {
        const p = APE_PRODUCTS.find((x) => x.id === line.id);
        return sum + (p ? p.price * line.qty : 0);
      }, 0);
    },
    add(id, size, qty) {
      const items = cart.all();
      const key = id + "-" + (size || "M");
      const existing = items.find((l) => l.id + "-" + l.size === key);
      if (existing) existing.qty += qty || 1;
      else items.push({ id: id, size: size || "M", qty: qty || 1 });
      cart.save(items);
    },
    setQty(index, qty) {
      const items = cart.all();
      if (!items[index]) return;
      items[index].qty = Math.max(1, Math.min(20, qty));
      cart.save(items);
    },
    remove(index) {
      const items = cart.all();
      items.splice(index, 1);
      cart.save(items);
    },
    clear() {
      cart.save([]);
    },
  };

  /* ------------------------------------------------------------------------
     4. Wishlist
     ------------------------------------------------------------------------ */
  const WISH_KEY = "ape_wishlist";
  const wishlist = {
    all: () => read(WISH_KEY, []),
    toggle(id) {
      const list = wishlist.all();
      const at = list.indexOf(id);
      if (at > -1) list.splice(at, 1);
      else list.push(id);
      write(WISH_KEY, list);
      return at === -1;
    },
    has: (id) => wishlist.all().includes(id),
  };

  /* ------------------------------------------------------------------------
     5. Notifications (lightweight toasts)
     ------------------------------------------------------------------------ */
  function toast(message, kind) {
    let stack = $(".toast-stack");
    if (!stack) {
      stack = document.createElement("div");
      stack.className = "toast-stack";
      document.body.appendChild(stack);
    }
    const el = document.createElement("div");
    el.className = "ape-toast " + (kind === "ok" ? "ok" : "");
    el.innerHTML =
      '<i class="bi ' +
      (kind === "ok" ? "bi-patch-check" : "bi-exclamation-diamond") +
      '"></i><div>' +
      esc(message) +
      "</div>";
    stack.appendChild(el);
    setTimeout(() => {
      el.classList.add("out");
      setTimeout(() => el.remove(), 300);
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     6. Cart count + drawer rendering
     ------------------------------------------------------------------------ */
  function paintCartCount() {
    const count = cart.count();
    $$("[data-cart-count]").forEach((el) => {
      el.textContent = count;
      el.classList.toggle("is-empty", count === 0);
    });
  }

  function renderCart() {
    const body = $("#cart-drawer-body");
    const foot = $("#cart-drawer-foot");
    if (!body || !foot) return;

    const items = cart.all();
    if (!items.length) {
      body.innerHTML =
        '<div class="cart-empty"><i class="bi bi-bag"></i><p class="mb-3">Nothing in the basket yet.</p>' +
        '<a class="btn-ape sm" href="' + BASE + 'shop.html">Start shopping</a></div>';
      foot.innerHTML = "";
      return;
    }

    body.innerHTML = items
      .map((line, index) => {
        const p = APE_PRODUCTS.find((x) => x.id === line.id);
        if (!p) return "";
        return (
          '<div class="cart-line">' +
          '<img src="' + BASE + p.img + '" alt="' + esc(p.name) + '">' +
          "<div>" +
          '<p class="cart-line__name">' + esc(p.name) + "</p>" +
          '<div class="cart-line__meta">SIZE ' + esc(line.size) + " · " + esc(p.sku) + "</div>" +
          '<div class="qty">' +
          '<button type="button" data-cart-dec="' + index + '" aria-label="Decrease quantity">−</button>' +
          "<span>" + line.qty + "</span>" +
          '<button type="button" data-cart-inc="' + index + '" aria-label="Increase quantity">+</button>' +
          "</div>" +
          "</div>" +
          "<div>" +
          '<div class="cart-line__price">' + money(p.price * line.qty) + "</div>" +
          '<button type="button" class="cart-line__remove" data-cart-remove="' + index + '">Remove</button>' +
          "</div>" +
          "</div>"
        );
      })
      .join("");

    foot.innerHTML =
      '<div class="d-flex justify-content-between mb-1 mono"><span>Subtotal</span><span>' +
      money(cart.subtotal()) +
      "</span></div>" +
      '<div class="d-flex justify-content-between mb-3 mono text-cream-dim"><span>Shipping</span><span>Calculated at checkout</span></div>' +
      '<a class="btn-ape block" href="' + BASE + 'cart.html">Go to checkout <i class="bi bi-arrow-right"></i></a>' +
      '<button type="button" class="btn-ape ghost block mt-2" data-bs-dismiss="offcanvas">Keep shopping</button>';
  }

  /* Global click delegation for the drawer */
  document.addEventListener("click", (e) => {
    const dec = e.target.closest("[data-cart-dec]");
    const inc = e.target.closest("[data-cart-inc]");
    const rem = e.target.closest("[data-cart-remove]");
    if (dec) {
      const i = Number(dec.dataset.cartDec);
      const line = cart.all()[i];
      if (line) cart.setQty(i, line.qty - 1);
    }
    if (inc) {
      const i = Number(inc.dataset.cartInc);
      const line = cart.all()[i];
      if (line) cart.setQty(i, line.qty + 1);
    }
    if (rem) {
      cart.remove(Number(rem.dataset.cartRemove));
      toast("Item removed from basket");
    }
  });

  /* ------------------------------------------------------------------------
     7. Add-to-basket with login gate
     ------------------------------------------------------------------------ */
  function addToBasket(id, size, qty) {
    if (!currentUser()) {
      toast("Member sign-in required — redirecting to login", "ok");
      const next = encodeURIComponent(location.pathname.split("/").pop() || "index.html");
      setTimeout(() => (location.href = BASE + "login.html?next=" + next), 700);
      return false;
    }
    cart.add(id, size, qty);
    const product = APE_PRODUCTS.find((p) => p.id === id);
    toast((product ? product.name : "Item") + " added to basket", "ok");
    const drawerEl = $("#cartDrawer");
    if (drawerEl && window.bootstrap) {
      bootstrap.Offcanvas.getOrCreateInstance(drawerEl).show();
    }
    return true;
  }

  /* ------------------------------------------------------------------------
     8. Header & footer markup
     ------------------------------------------------------------------------ */
  const NAV = [
    { label: "Home", href: "index.html", page: "home" },
    { label: "Shop", href: "shop.html", page: "shop" },
    { label: "Our Story", href: "story.html", page: "story" },
    { label: "Contact", href: "contact.html", page: "contact" },
    { label: "Account", href: "account.html", page: "account" },
  ];

  function headerMarkup(page) {
    const user = currentUser();
    const links = NAV.map(
      (item) =>
        '<li><a href="' + BASE + item.href + '" class="' + (page === item.page ? "active" : "") + '">' + item.label + "</a></li>"
    ).join("");

    const adminLink = user && user.role === "admin"
      ? '<li><a href="' + BASE + 'admin/index.html">Admin Panel</a></li>'
      : "";

    const accountArea = user
      ? '<div class="dropdown">' +
        '<button class="auth-chip" data-bs-toggle="dropdown" aria-expanded="false" type="button">' +
        '<span class="auth-chip__avatar">' + esc(user.name.charAt(0).toUpperCase()) + "</span>" +
        "<span>" + esc(user.name.split(" ")[0]) + "</span>" +
        '<i class="bi bi-chevron-down" style="font-size:.65rem"></i>' +
        "</button>" +
        '<ul class="dropdown-menu dropdown-menu-end" style="background:#191a1d;border-color:rgba(242,234,216,.15)">' +
        '<li><a class="dropdown-item" href="' + BASE + 'account.html" style="color:#f2ead8">My Account</a></li>' +
        (user.role === "admin"
          ? '<li><a class="dropdown-item" href="' + BASE + 'admin/index.html" style="color:#f2ead8">Admin Dashboard</a></li>'
          : "") +
        '<li><hr class="dropdown-divider"></li>' +
        '<li><button class="dropdown-item" type="button" data-logout style="color:#e4182f">Sign out</button></li>' +
        "</ul></div>"
      : '<a class="btn-ape sm" href="' + BASE + 'login.html">Sign in</a>';

    return (
      '<div class="ticker"><div class="ticker__track">' +
      Array(2)
        .fill(
          '<span class="ticker__item">Built tough · Built to last <i class="bi bi-asterisk"></i></span>' +
            '<span class="ticker__item">Free shipping over RM 250 <i class="bi bi-asterisk"></i></span>' +
            '<span class="ticker__item">2-year stitch warranty <i class="bi bi-asterisk"></i></span>' +
            '<span class="ticker__item">Selvedge denim from Okayama <i class="bi bi-asterisk"></i></span>'
        )
        .join("") +
      "</div></div>" +
      '<header class="site-header"><div class="container">' +
      '<div class="navbar-ape">' +
      '<a class="brand-lockup" href="' + BASE + 'index.html" aria-label="Ape House home">' +
      '<img src="' + BASE + 'assets/img/logo.webp" alt="Ape House Workwear Co. logo"></a>' +
      '<ul class="nav-links">' + links + adminLink + "</ul>" +
      '<div class="nav-tools">' +
      '<a class="icon-btn desktop-only" href="' + BASE + 'shop.html" aria-label="Search products"><i class="bi bi-search"></i></a>' +
      '<a class="icon-btn desktop-only" href="' + BASE + 'account.html#wishlist" aria-label="Wishlist"><i class="bi bi-heart"></i></a>' +
      '<button class="icon-btn" type="button" data-bs-toggle="offcanvas" data-bs-target="#cartDrawer" aria-label="Open basket">' +
      '<i class="bi bi-bag"></i><span class="cart-count is-empty" data-cart-count>0</span></button>' +
      '<span class="d-none d-lg-inline-flex ms-1">' + accountArea + "</span>" +
      '<button class="icon-btn nav-toggle" type="button" data-bs-toggle="collapse" data-bs-target="#mobileMenu" aria-label="Toggle menu"><i class="bi bi-list"></i></button>' +
      "</div></div>" +
      '<div class="collapse mobile-menu" id="mobileMenu"><div class="container px-0">' +
      links +
      adminLink +
      '<a href="' + BASE + 'login.html">' + (user ? "Switch account" : "Login / Sign up") + "</a>" +
      "</div></div>" +
      "</div></header>" +
      '<div class="offcanvas offcanvas-end offcanvas-ape" tabindex="-1" id="cartDrawer" aria-labelledby="cartDrawerLabel">' +
      '<div class="offcanvas-header"><h5 id="cartDrawerLabel" class="display">Your Basket</h5>' +
      '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="offcanvas" aria-label="Close"></button></div>' +
      '<div class="offcanvas-body" id="cart-drawer-body"></div>' +
      '<div class="border-top" style="border-color:rgba(242,234,216,.12)!important;padding:1rem 1.25rem" id="cart-drawer-foot"></div>' +
      "</div>"
    );
  }

  function footerMarkup() {
    const user = currentUser();
    const authBlock = user
      ? '<span class="label">Signed in · ' + esc(user.role) + '</span>' +
        '<a class="btn-ape ghost sm" href="' + BASE + 'account.html">My Account</a>' +
        '<button class="btn-ape sm" type="button" data-logout>Sign out</button>'
      : '<span class="label">Member access</span>' +
        '<a class="btn-ape ghost sm" href="' + BASE + 'login.html">Login</a>' +
        '<a class="btn-ape sm" href="' + BASE + 'login.html#register">Sign Up</a>';

    return (
      '<footer class="site-footer"><div class="footer-topbar"><div class="container">' +
      '<div class="footer-topbar__inner">' +
      '<p class="footer-topbar__note">Est. 2019 · Kuala Lumpur · Built by people who actually work</p>' +
      '<div class="footer-auth">' + authBlock + "</div>" +
      "</div></div></div>" +
      '<div class="footer-main"><div class="container"><div class="row g-4">' +
      '<div class="col-lg-4 col-md-6 footer-brand">' +
      '<img src="' + BASE + 'assets/img/logo.webp" alt="Ape House Workwear Co.">' +
      "<p>Heavyweight workwear and masculine accessories for the people who build, fix and haul. Honest materials, fair prices, no fashion markup.</p>" +
      '<div class="social-row">' +
      '<a href="https://www.instagram.com/" target="_blank" rel="noopener" aria-label="Instagram"><i class="bi bi-instagram"></i></a>' +
      '<a href="https://www.tiktok.com/" target="_blank" rel="noopener" aria-label="TikTok"><i class="bi bi-tiktok"></i></a>' +
      '<a href="https://www.facebook.com/" target="_blank" rel="noopener" aria-label="Facebook"><i class="bi bi-facebook"></i></a>' +
      '<a href="https://www.youtube.com/" target="_blank" rel="noopener" aria-label="YouTube"><i class="bi bi-youtube"></i></a>' +
      "</div></div>" +
      '<div class="col-lg-2 col-md-3 col-6 footer-col"><h5>Shop</h5><ul>' +
      '<li><a href="' + BASE + 'shop.html?cat=Outerwear">Outerwear</a></li>' +
      '<li><a href="' + BASE + 'shop.html?cat=Shirts">Work Shirts</a></li>' +
      '<li><a href="' + BASE + 'shop.html?cat=Work%20Pants">Work Pants</a></li>' +
      '<li><a href="' + BASE + 'shop.html?cat=Denim">Selvedge Denim</a></li>' +
      '<li><a href="' + BASE + 'shop.html?cat=Accessories">Accessories</a></li>' +
      "</ul></div>" +
      '<div class="col-lg-2 col-md-3 col-6 footer-col"><h5>Help</h5><ul>' +
      '<li><a href="#" data-bs-toggle="modal" data-bs-target="#sizeGuideModal">Size guide</a></li>' +
      '<li><a href="#" data-bs-toggle="modal" data-bs-target="#shippingModal">Shipping &amp; returns</a></li>' +
      '<li><a href="#" data-bs-toggle="modal" data-bs-target="#warrantyModal">Stitch warranty</a></li>' +
      '<li><a href="' + BASE + 'account.html">Track my order</a></li>' +
      '<li><a href="' + BASE + 'contact.html">Contact us</a></li>' +
      "</ul></div>" +
      '<div class="col-lg-4 col-md-12 footer-col"><h5>The Dispatch</h5>' +
      '<p class="text-cream-dim" style="font-size:.88rem">New drops, restocks and workshop notes. One email a month, no noise.</p>' +
      '<form class="newsletter-form" data-newsletter novalidate>' +
      '<input class="form-control-ape" type="email" placeholder="you@workmail.com" aria-label="Email address" required>' +
      '<button class="btn-ape sm" type="submit">Join</button>' +
      "</form>" +
      '<p class="mono mt-3 mb-0 text-cream-dim">Mon–Sat · 10:00–19:00<br>12 Jalan Industri, Kuala Lumpur</p>' +
      "</div></div></div></div>" +
      '<div class="container"><div class="footer-bottom">' +
      "<span>© " + new Date().getFullYear() + " Ape House Workwear Co. — demo project for IMS566</span>" +
      "<span>Privacy · Terms · Cookies</span>" +
      "</div></div></footer>"
    );
  }

  /* ------------------------------------------------------------------------
     Help content — size guide, shipping & returns and stitch warranty are
     modals injected on every storefront page so the footer links always work.
     ------------------------------------------------------------------------ */
  const SIZE_GUIDE_ROWS = [
    ["S", 96, 44, 68, 76],
    ["M", 102, 46, 70, 81],
    ["L", 108, 48, 72, 86],
    ["XL", 114, 50, 74, 91],
    ["2XL", 120, 52, 76, 97],
  ];

  function modalShell(id, title, body) {
    return (
      '<div class="modal fade" id="' + id + '" tabindex="-1" aria-labelledby="' + id + 'Label" aria-hidden="true">' +
      '<div class="modal-dialog modal-lg modal-dialog-centered"><div class="modal-content" ' +
      'style="background:#141416;border:1px solid rgba(242,234,216,.15);border-radius:2px">' +
      '<div class="modal-header" style="border-color:rgba(242,234,216,.12)">' +
      '<h5 class="modal-title display" id="' + id + 'Label" style="font-size:1.4rem">' + title + "</h5>" +
      '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button>' +
      '</div><div class="modal-body">' + body + "</div></div></div></div>"
    );
  }

  function mountInfoModals() {
    if ($("#sizeGuideModal")) return;

    const sizeRows = SIZE_GUIDE_ROWS.map(
      (row) =>
        "<tr><td>" + row[0] + "</td>" +
        row.slice(1).map((n) => '<td class="num">' + n + "</td>").join("") +
        "</tr>"
    ).join("");

    const sizeBody =
      '<p class="text-cream-dim" style="font-size:.9rem">Measurements in centimetres, taken flat. Our jackets run generous — size down if you want a fitted look. Pants use the same waist column.</p>' +
      '<div class="table-responsive"><table class="table-ape"><thead><tr>' +
      '<th>Size</th><th class="num">Chest</th><th class="num">Shoulder</th><th class="num">Length</th><th class="num">Waist</th>' +
      "</tr></thead><tbody>" + sizeRows + "</tbody></table></div>" +
      '<p class="mono text-cream-dim mt-3 mb-0" style="font-size:.68rem">TIP · SET YOUR WAIST IN YOUR PROFILE AND WE WILL SUGGEST YOUR SIZE.</p>';

    const shippingBody =
      '<p class="text-cream-dim" style="font-size:.9rem">Everything ships from our Kuala Lumpur workshop — no drop-shipping, no waiting on a container from overseas.</p>' +
      '<ul class="policy-list">' +
      "<li><strong>Peninsular Malaysia</strong> — RM 8, 2–4 working days.</li>" +
      "<li><strong>East Malaysia</strong> — RM 15, 4–7 working days.</li>" +
      "<li><strong>Free delivery</strong> on every order above RM 250.</li>" +
      "<li><strong>30-day returns</strong> — unworn with tags on. We refund the item price; postage is on you unless the piece arrived faulty.</li>" +
      "<li><strong>Size exchanges</strong> — the first swap is free. Start it from My Account, or email your order number to hello@apehouse.example.</li>" +
      "</ul>" +
      '<p class="mono text-cream-dim mb-0" style="font-size:.68rem">DEMO SITE · SAMPLE POLICY COPY.</p>';

    const warrantyBody =
      '<p class="text-cream-dim" style="font-size:.9rem">Every Ape House piece carries a two-year stitch warranty. If a seam, rivet or bar-tack lets go while you are working, we repair it free.</p>' +
      '<ul class="policy-list">' +
      "<li><strong>Covered</strong> — blown seams, failed bar-tacks, broken rivets, snaps pulling through the fabric.</li>" +
      "<li><strong>Not covered</strong> — normal fading and patina, wear from cutting or welding, damage from a fall, or alterations by another tailor.</li>" +
      "<li><strong>How to claim</strong> — email hello@apehouse.example with your order number and a photo of the damage. We reply within two working days with a prepaid return label.</li>" +
      "<li><strong>Turnaround</strong> — ten working days in the workshop, then it ships back to you free.</li>" +
      "</ul>" +
      '<p class="mono text-cream-dim mb-0" style="font-size:.68rem">DEMO SITE · SAMPLE POLICY COPY.</p>';

    document.body.insertAdjacentHTML(
      "beforeend",
      modalShell("sizeGuideModal", "Size guide", sizeBody) +
        modalShell("shippingModal", "Shipping &amp; returns", shippingBody) +
        modalShell("warrantyModal", "Stitch warranty", warrantyBody)
    );
  }

  /* Back-to-top button, mounted on every page (storefront + admin) */
  function mountBackToTop() {
    if ($("#backToTop")) return;
    const btn = document.createElement("button");
    btn.id = "backToTop";
    btn.type = "button";
    btn.className = "back-to-top";
    btn.setAttribute("aria-label", "Back to top");
    btn.innerHTML = '<i class="bi bi-arrow-up"></i>';
    document.body.appendChild(btn);

    const toggle = () => btn.classList.toggle("show", window.scrollY > 320);
    window.addEventListener("scroll", toggle, { passive: true });
    btn.addEventListener("click", () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    });
    toggle();
  }

  /* Inject chrome into every page */
  function mountChrome() {
    const page = document.body.dataset.page || "";
    const headerSlot = $("#site-header");
    const footerSlot = $("#site-footer");
    if (headerSlot) headerSlot.innerHTML = headerMarkup(page);
    if (footerSlot) footerSlot.innerHTML = footerMarkup();
    if (footerSlot) mountInfoModals();

    mountBackToTop();
    paintCartCount();
    renderCart();

    // Sticky shadow
    const hdr = $(".site-header");
    if (hdr) {
      const onScroll = () => hdr.classList.toggle("is-stuck", window.scrollY > 24);
      window.addEventListener("scroll", onScroll, { passive: true });
      onScroll();
    }

    // Logout buttons injected dynamically
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-logout]")) {
        e.preventDefault();
        logout();
      }
    });

    // Newsletter demo
    document.addEventListener("submit", (e) => {
      const form = e.target.closest("[data-newsletter]");
      if (!form) return;
      e.preventDefault();
      const input = form.querySelector("input");
      if (!input.value || !input.value.includes("@")) {
        toast("Enter a valid email address to join The Dispatch");
        return;
      }
      toast("You're on the list — welcome to The Dispatch", "ok");
      form.reset();
    });

    // Contact form demo
    document.addEventListener("submit", (e) => {
      const form = e.target.closest("[data-contact-form]");
      if (!form) return;
      e.preventDefault();
      const name = form.querySelector("[name='name']");
      const email = form.querySelector("[name='email']");
      const message = form.querySelector("[name='message']");
      if (!name.value.trim() || !email.value.includes("@") || !message.value.trim()) {
        toast("Add your name, a valid email and a message");
        return;
      }
      toast("Message sent — we reply within one working day", "ok");
      form.reset();
    });
  }

  /* ------------------------------------------------------------------------
     9. Reveal-on-scroll
     ------------------------------------------------------------------------ */
  function initReveal() {
    const items = $$(".reveal");
    if (!items.length || !("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    items.forEach((el) => io.observe(el));
  }

  /* Animated counters (elements with data-count) */
  function initCounters() {
    const counters = $$("[data-count]");
    if (!counters.length) return;
    const run = (el) => {
      const target = Number(el.dataset.count);
      const suffix = el.dataset.suffix || "";
      const start = performance.now();
      const dur = 1400;
      const tick = (now) => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.innerHTML = Math.round(target * eased).toLocaleString("en-MY") +
          (suffix ? '<span class="suffix">' + suffix + "</span>" : "");
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    if (!("IntersectionObserver" in window)) {
      counters.forEach(run);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            run(entry.target);
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach((el) => io.observe(el));
  }

  /* ------------------------------------------------------------------------
     10. Build a product card (shared by home + shop)
     ------------------------------------------------------------------------ */
  function productCard(p) {
    const badge = p.badge
      ? '<span class="product-card__badge ' + (p.badge === "Sale" || p.badge === "Limited" ? "" : "dark") + '">' + esc(p.badge) + "</span>"
      : "";
    return (
      '<article class="product-card reveal">' +
      '<div class="product-card__media">' + badge +
      '<a href="#" data-quick="' + p.id + '" aria-label="Quick view ' + esc(p.name) + '">' +
      '<img src="' + BASE + p.img + '" alt="' + esc(p.name) + '" loading="lazy"></a>' +
      '<div class="product-card__quick">' +
      '<button class="btn-ape sm flex-fill" type="button" data-add="' + p.id + '">Add to basket</button>' +
      '<button class="btn-ape ghost sm" type="button" data-quick="' + p.id + '" aria-label="Quick view"><i class="bi bi-arrows-angle-expand"></i></button>' +
      "</div></div>" +
      '<div class="product-card__body">' +
      '<span class="product-card__cat">' + esc(p.category) + " · " + esc(p.sku) + "</span>" +
      '<h3 class="product-card__name"><a href="#" data-quick="' + p.id + '">' + esc(p.name) + "</a></h3>" +
      '<div class="d-flex align-items-center gap-2">' +
      '<span class="stars">' + "★".repeat(Math.round(p.rating)) + "</span>" +
      '<span class="mono text-cream-dim">' + p.rating.toFixed(1) + " (" + p.reviews + ")</span></div>" +
      '<div class="product-card__price">' + money(p.price) +
      (p.oldPrice ? "<del>" + money(p.oldPrice) + "</del>" : "") +
      "</div></div></article>"
    );
  }

  /* Quick-view modal for a product id */
  function quickView(id) {
    const p = APE_PRODUCTS.find((x) => x.id === id);
    if (!p) return;
    let modal = $("#quickViewModal");
    if (!modal) {
      modal = document.createElement("div");
      modal.className = "modal fade";
      modal.id = "quickViewModal";
      modal.tabIndex = -1;
      modal.innerHTML =
        '<div class="modal-dialog modal-lg modal-dialog-centered"><div class="modal-content" style="background:#141416;border:1px solid rgba(242,234,216,.15);border-radius:2px">' +
        '<div class="modal-body p-0" id="quickViewBody"></div></div></div>';
      document.body.appendChild(modal);
    }
    $("#quickViewBody").innerHTML =
      '<div class="row g-0">' +
      '<div class="col-md-6"><img src="' + BASE + p.img + '" alt="' + esc(p.name) + '" style="width:100%;height:100%;object-fit:cover;min-height:320px"></div>' +
      '<div class="col-md-6 p-4">' +
      '<div class="d-flex justify-content-between align-items-start">' +
      '<span class="eyebrow plain">' + esc(p.category) + "</span>" +
      '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="Close"></button></div>' +
      '<h2 class="mt-2 mb-1" style="font-size:2rem">' + esc(p.name) + "</h2>" +
      '<div class="mono text-cream-dim mb-2">' + esc(p.sku) + " · " + esc(p.material) + "</div>" +
      '<div class="stars mb-2">' + "★".repeat(Math.round(p.rating)) + ' <span class="mono text-cream-dim">' + p.rating + " / 5 · " + p.reviews + " reviews</span></div>" +
      '<div class="product-card__price mb-3" style="font-size:1.35rem">' + money(p.price) +
      (p.oldPrice ? "<del>" + money(p.oldPrice) + "</del>" : "") + "</div>" +
      '<p style="font-size:.92rem">' + esc(p.desc) + "</p>" +
      '<label class="form-label-ape mt-2">Size</label>' +
      '<div class="d-flex flex-wrap gap-2 mb-3" data-size-group>' +
      p.sizes.map((s, i) => '<button type="button" class="btn-ape ghost sm ' + (i === 0 ? "active-size" : "") + '" data-size="' + esc(s) + '">' + esc(s) + "</button>").join("") +
      "</div>" +
      '<div class="d-flex gap-2 align-items-center">' +
      '<button class="btn-ape flex-fill" type="button" data-add="' + p.id + '" data-modal-add>Add to basket</button>' +
      '<button class="icon-btn" type="button" data-wish="' + p.id + '" aria-label="Save to wishlist"><i class="bi ' + (wishlist.has(p.id) ? "bi-heart-fill" : "bi-heart") + '"></i></button>' +
      "</div>" +
      '<div class="mono text-cream-dim mt-3">' + (p.stock > 10 ? "In stock" : "Only " + p.stock + " left") + " · Ships in 24 hours</div>" +
      "</div></div>";
    bootstrap.Modal.getOrCreateInstance(modal).show();
  }

  /* Size chips + add/wishlist inside modal */
  document.addEventListener("click", (e) => {
    const sizeBtn = e.target.closest("[data-size-group] [data-size]");
    if (sizeBtn) {
      $$("[data-size-group] [data-size]").forEach((b) => b.classList.remove("active-size"));
      sizeBtn.classList.add("active-size");
      sizeBtn.style.background = "#c8102e";
      sizeBtn.style.borderColor = "#c8102e";
      sizeBtn.style.color = "#fff";
    }

    const quick = e.target.closest("[data-quick]");
    if (quick) {
      e.preventDefault();
      quickView(quick.dataset.quick);
    }

    const add = e.target.closest("[data-add]");
    if (add) {
      e.preventDefault();
      const modal = add.closest(".modal");
      let size = "M";
      if (modal) {
        const chosen = modal.querySelector(".active-size");
        size = chosen ? chosen.dataset.size : "M";
      }
      const ok = addToBasket(add.dataset.add, size, 1);
      if (ok && modal) bootstrap.Modal.getInstance(modal)?.hide();
    }

    const wish = e.target.closest("[data-wish]");
    if (wish) {
      e.preventDefault();
      const added = wishlist.toggle(wish.dataset.wish);
      wish.innerHTML = '<i class="bi ' + (added ? "bi-heart-fill" : "bi-heart") + '"></i>';
      toast(added ? "Saved to wishlist" : "Removed from wishlist", "ok");
    }
  });

  /* Reset size chips styling when modal opens */
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-quick]")) {
      setTimeout(() => {
        $$("[data-size-group] [data-size]").forEach((b, i) => {
          b.style.background = i === 0 ? "#c8102e" : "";
          b.style.borderColor = i === 0 ? "#c8102e" : "";
          b.style.color = i === 0 ? "#fff" : "";
          b.classList.toggle("active-size", i === 0);
        });
      }, 30);
    }
  });

  /* ------------------------------------------------------------------------
     11. Public API + boot
     ------------------------------------------------------------------------ */
  window.AH = {
    $, $$, money, staff, esc, BASE,
    login: login, register: register, logout: logout, user: currentUser, accounts: accounts,
    cart: cart, wishlist: wishlist, addToBasket: addToBasket,
    toast: toast, productCard: productCard, quickView: quickView,
    refreshChrome: function () {
      mountChrome();
    },
  };

  document.addEventListener("DOMContentLoaded", function () {
    mountChrome();
    initReveal();
    initCounters();
    // Late-loaded images may shift layout; re-observe new reveal nodes once.
    setTimeout(initReveal, 400);
  });
})();
