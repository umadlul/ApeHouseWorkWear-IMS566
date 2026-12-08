/* ==========================================================================
   APE HOUSE — storefront logic
   Home page featured grid + filters, shop catalogue (search, category, price,
   sort), wishlist and cart/checkout behaviour.
   ========================================================================== */

(function () {
  "use strict";

  const AH = window.AH;
  const { $, $$, money, productCard, toast } = AH;

  /* Members have already joined, so the join-the-crew ads are hidden for them */
  if (AH.user()) {
    ["#crewCta", "#memberPerk"].forEach((sel) => {
      const el = $(sel);
      if (el) el.classList.add("d-none");
    });
  }

  /* ------------------------------------------------------------------------
     HOME — featured products
     ------------------------------------------------------------------------ */
  const featuredGrid = $("#featuredGrid");

  function featureProducts(mode) {
    if (!featuredGrid) return;
    let list = APE_PRODUCTS.slice();
    if (mode === "new") list = list.filter((p) => p.tags.includes("new"));
    else if (mode === "bestseller") list = list.filter((p) => p.tags.includes("bestseller"));
    else list.sort((a, b) => b.sold - a.sold);

    featuredGrid.innerHTML = list
      .slice(0, 8)
      .map(productCard)
      .join("");
    // Product card markup is written after the initial reveal pass.
    $$(".reveal", featuredGrid).forEach((el) => el.classList.add("in"));
  }

  if (featuredGrid) {
    featureProducts("all");

    $$("[data-home-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        $$("[data-home-filter]").forEach((b) => {
          b.classList.add("ghost");
          b.classList.remove("active-filter");
        });
        btn.classList.remove("ghost");
        btn.classList.add("active-filter");
        featureProducts(btn.dataset.homeFilter);
      });
    });
  }

  /* ------------------------------------------------------------------------
     HOME — testimonials
     ------------------------------------------------------------------------ */
  const testimonialRow = $("#testimonialRow");
  if (testimonialRow) {
    testimonialRow.innerHTML = APE_TESTIMONIALS.map(
      (t) =>
        '<div class="col-lg-4"><div class="quote-card reveal in">' +
        '<div class="stars mb-2">★★★★★</div>' +
        "<p>“" + t.quote + "”</p>" +
        '<div class="who"><span>' + t.initials + "</span>" + t.name +
        '<span class="text-cream-dim" style="width:auto;height:auto;background:none;border-radius:0">· ' + t.role + "</span></div>" +
        "</div></div>"
    ).join("");
  }

  /* ------------------------------------------------------------------------
     SHOP page
     ------------------------------------------------------------------------ */
  const shopGrid = $("#shopGrid");
  if (shopGrid) {
    const params = new URLSearchParams(location.search);
    const state = {
      category: params.get("cat") || "All",
      query: params.get("q") || "",
      sort: "featured",
      maxPrice: 500,
      onSale: false,
      inStock: false,
    };

    const searchInput = $("#shopSearch");
    const sortSelect = $("#shopSort");
    const priceRange = $("#priceRange");
    const priceLabel = $("#priceLabel");
    const resultMeta = $("#resultMeta");

    if (searchInput && state.query) searchInput.value = state.query;

    function filtered() {
      let list = APE_PRODUCTS.filter((p) => {
        if (state.category !== "All" && p.category !== state.category) return false;
        if (p.price > state.maxPrice) return false;
        if (state.onSale && !p.oldPrice) return false;
        if (state.inStock && p.stock <= 0) return false;
        if (state.query) {
          const hay = (p.name + " " + p.category + " " + p.sku + " " + p.material + " " + p.desc).toLowerCase();
          if (!hay.includes(state.query.toLowerCase())) return false;
        }
        return true;
      });

      if (state.sort === "priceAsc") list.sort((a, b) => a.price - b.price);
      else if (state.sort === "priceDesc") list.sort((a, b) => b.price - a.price);
      else if (state.sort === "rating") list.sort((a, b) => b.rating - a.rating);
      else if (state.sort === "newest") list.sort((a, b) => Number(b.tags.includes("new")) - Number(a.tags.includes("new")));
      else list.sort((a, b) => b.sold - a.sold);
      return list;
    }

    function draw() {
      const list = filtered();
      shopGrid.innerHTML = list.length
        ? list.map(productCard).join("")
        : '<div class="col-12 text-center py-5"><p class="mono text-cream-dim">NO PRODUCTS MATCHED THOSE FILTERS</p><button class="btn-ape sm mt-2" type="button" id="resetFilters">Reset filters</button></div>';

      if (resultMeta) {
        resultMeta.textContent =
          list.length + " product" + (list.length === 1 ? "" : "s") +
          (state.category !== "All" ? " · " + state.category : "");
      }

      $$(".reveal", shopGrid).forEach((el) => el.classList.add("in"));

      const reset = $("#resetFilters");
      if (reset) reset.addEventListener("click", resetAll);

      $$("[data-cat-btn]").forEach((btn) =>
        btn.classList.toggle("active", btn.dataset.catBtn === state.category)
      );

      if (priceLabel) priceLabel.textContent = money(state.maxPrice);
    }

    function resetAll() {
      state.category = "All";
      state.query = "";
      state.sort = "featured";
      state.maxPrice = 500;
      state.onSale = false;
      state.inStock = false;
      if (searchInput) searchInput.value = "";
      if (sortSelect) sortSelect.value = "featured";
      if (priceRange) priceRange.value = "500";
      $$("[data-flag]").forEach((cb) => (cb.checked = false));
      draw();
    }

    $$("[data-cat-btn]").forEach((btn) =>
      btn.addEventListener("click", () => {
        state.category = btn.dataset.catBtn;
        draw();
      })
    );

    if (searchInput)
      searchInput.addEventListener("input", (e) => {
        state.query = e.target.value.trim();
        draw();
      });

    if (sortSelect)
      sortSelect.addEventListener("change", (e) => {
        state.sort = e.target.value;
        draw();
      });

    if (priceRange)
      priceRange.addEventListener("input", (e) => {
        state.maxPrice = Number(e.target.value);
        draw();
      });

    $$("[data-flag]").forEach((cb) =>
      cb.addEventListener("change", () => {
        if (cb.dataset.flag === "sale") state.onSale = cb.checked;
        if (cb.dataset.flag === "stock") state.inStock = cb.checked;
        draw();
      })
    );

    draw();
  }

  /* ------------------------------------------------------------------------
     CART / CHECKOUT page
     ------------------------------------------------------------------------ */
  const cartPage = $("#cartPage");
  if (cartPage) {
    const user = AH.user();
    const loginGate = $("#checkoutGate");
    const checkoutForm = $("#checkoutForm");

    if (!user && loginGate) {
      loginGate.innerHTML =
        '<div class="alert-ape"><i class="bi bi-lock"></i><div>' +
        "<strong>Sign in to check out.</strong> Browsing is open to everyone, but a member account is " +
        'needed to build a basket and place an order — anything you add now is kept once you sign in. ' +
        '<a href="login.html?next=cart.html" style="color:#ffd6dc;text-decoration:underline">Sign in</a> ' +
        "or sign up in 30 seconds.</div></div>";
    } else if (loginGate) {
      loginGate.innerHTML =
        '<div class="alert-ape ok"><i class="bi bi-person-check"></i><div>' +
        "Signed in as <strong>" + AH.esc(user.name) + "</strong> — your basket will be saved to this account.</div></div>";
      if (checkoutForm) {
        const nameField = checkoutForm.querySelector('[name="fullname"]');
        const emailField = checkoutForm.querySelector('[name="email"]');
        if (nameField) nameField.value = user.name;
        if (emailField) emailField.value = user.email;
      }
    }

    let promoDiscount = 0;

    function renderCartPage() {
      const wrap = $("#cartLines");
      const summary = $("#cartSummary");
      const items = AH.cart.all();

      if (!items.length) {
        wrap.innerHTML =
          '<div class="cart-empty"><i class="bi bi-bag"></i><p class="mb-3">Your basket is empty.</p>' +
          '<a class="btn-ape sm" href="shop.html">Shop the range</a></div>';
        if (summary) summary.innerHTML = "";
        if (checkoutForm) checkoutForm.classList.add("d-none");
        return;
      }
      if (checkoutForm) checkoutForm.classList.remove("d-none");

      wrap.innerHTML =
        '<div class="table-responsive"><table class="table-ape"><thead><tr>' +
        "<th>Product</th><th>Size</th><th>Qty</th><th class='num'>Price</th><th class='num'>Total</th><th></th>" +
        "</tr></thead><tbody>" +
        items
          .map((line, i) => {
            const p = APE_PRODUCTS.find((x) => x.id === line.id);
            if (!p) return "";
            return (
              "<tr>" +
              "<td><div class='d-flex align-items-center gap-2'><img class='thumb' src='" + p.img + "' alt='" + AH.esc(p.name) + "'>" +
              "<div><div class='fw-semibold' style='font-family:var(--font-cond);text-transform:uppercase;letter-spacing:.05em'>" + AH.esc(p.name) + "</div>" +
              "<div class='mono text-cream-dim'>" + p.sku + "</div></div></div></td>" +
              "<td class='mono'>" + AH.esc(line.size) + "</td>" +
              "<td><div class='qty'><button type='button' data-page-dec='" + i + "'>−</button><span>" + line.qty + "</span>" +
              "<button type='button' data-page-inc='" + i + "'>+</button></div></td>" +
              "<td class='num'>" + money(p.price) + "</td>" +
              "<td class='num'>" + money(p.price * line.qty) + "</td>" +
              "<td class='num'><button type='button' class='cart-line__remove' data-page-remove='" + i + "'>Remove</button></td>" +
              "</tr>"
            );
          })
          .join("") +
        "</tbody></table></div>";

      paintSummary();
    }

    function paintSummary() {
      const summary = $("#cartSummary");
      if (!summary) return;
      const subtotal = AH.cart.subtotal();
      const shipping = subtotal >= 250 || subtotal === 0 ? 0 : 15;
      const discount = subtotal * promoDiscount;
      const tax = (subtotal - discount) * 0.06;
      const total = subtotal - discount + shipping + tax;

      summary.innerHTML =
        '<div class="d-flex justify-content-between py-1"><span>Subtotal</span><span class="mono">' + money(subtotal) + "</span></div>" +
        '<div class="d-flex justify-content-between py-1"><span>Shipping</span><span class="mono">' + (shipping === 0 ? "FREE" : money(shipping)) + "</span></div>" +
        (promoDiscount
          ? '<div class="d-flex justify-content-between py-1" style="color:#7fe0aa"><span>Promo (CREW10)</span><span class="mono">−' + money(discount) + "</span></div>"
          : "") +
        '<div class="d-flex justify-content-between py-1"><span>SST 6%</span><span class="mono">' + money(tax) + "</span></div>" +
        '<hr class="rule my-2">' +
        '<div class="d-flex justify-content-between align-items-end"><span class="eyebrow plain">Total</span>' +
        '<span class="display" style="font-size:1.8rem;color:var(--brass)">' + money(total) + "</span></div>";
    }

    document.addEventListener("click", (e) => {
      const inc = e.target.closest("[data-page-inc]");
      const dec = e.target.closest("[data-page-dec]");
      const rem = e.target.closest("[data-page-remove]");
      if (inc) {
        const i = Number(inc.dataset.pageInc);
        const l = AH.cart.all()[i];
        if (l) AH.cart.setQty(i, l.qty + 1);
        renderCartPage();
      }
      if (dec) {
        const i = Number(dec.dataset.pageDec);
        const l = AH.cart.all()[i];
        if (l) AH.cart.setQty(i, l.qty - 1);
        renderCartPage();
      }
      if (rem) {
        AH.cart.remove(Number(rem.dataset.pageRemove));
        renderCartPage();
      }
    });

    $("#applyPromo")?.addEventListener("click", () => {
      const code = ($("#promoInput").value || "").trim().toUpperCase();
      if (code === "CREW10") {
        promoDiscount = 0.1;
        toast("Promo applied — 10% off your order", "ok");
      } else if (code === "") {
        toast("Enter a promo code first");
      } else {
        promoDiscount = 0;
        toast("That code isn't valid. Try CREW10.");
      }
      paintSummary();
    });

    checkoutForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!AH.user()) {
        location.href = "login.html?next=cart.html";
        return;
      }
      if (!checkoutForm.checkValidity()) {
        checkoutForm.classList.add("was-validated");
        toast("Please complete the highlighted fields");
        return;
      }
      const subtotal = AH.cart.subtotal();
      const shipping = subtotal >= 250 ? 0 : 15;
      const total = subtotal * (1 - promoDiscount) * 1.06 + shipping;
      const order = {
        id: "AH-" + Math.floor(24000 + Math.random() * 900),
        customer: AH.user().name,
        email: AH.user().email,
        date: new Date().toISOString().slice(0, 10),
        items: AH.cart.count(),
        total: Math.round(total * 100) / 100,
        status: "Processing",
        payment: checkoutForm.querySelector('[name="payment"]').value,
        city: checkoutForm.querySelector('[name="city"]').value,
        lines: AH.cart.all(),
      };
      const history = JSON.parse(localStorage.getItem("ape_orders") || "[]");
      history.unshift(order);
      localStorage.setItem("ape_orders", JSON.stringify(history));
      AH.cart.clear();

      cartPage.innerHTML =
        '<div class="panel text-center p-5" style="border-color:rgba(200,16,46,.4)">' +
        '<i class="bi bi-check2-circle" style="font-size:3rem;color:var(--ok)"></i>' +
        '<h2 class="mt-3" style="font-size:2rem">Order ' + order.id + " confirmed</h2>" +
        '<p class="text-cream-dim">Thanks ' + AH.esc(AH.user().name) + ". We are boxing it up now — you'll get a tracking link within 24 hours.</p>" +
        '<div class="d-flex justify-content-center gap-4 flex-wrap mono mt-4">' +
        "<div><div class='text-cream-dim'>TOTAL PAID</div><div style='color:var(--brass);font-size:1.2rem'>" + money(order.total) + "</div></div>" +
        "<div><div class='text-cream-dim'>PAYMENT</div><div>" + AH.esc(order.payment) + "</div></div>" +
        "<div><div class='text-cream-dim'>STATUS</div><div>Processing</div></div>" +
        "</div>" +
        '<div class="d-flex justify-content-center gap-2 mt-4 flex-wrap">' +
        '<a class="btn-ape" href="account.html">View my orders</a>' +
        '<a class="btn-ape ghost" href="shop.html">Keep shopping</a>' +
        "</div></div>";
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    renderCartPage();
  }

  /* ------------------------------------------------------------------------
     ACCOUNT page
     ------------------------------------------------------------------------ */
  const accountPage = $("#accountPage");
  if (accountPage) {
    const user = AH.user();
    if (!user) {
      location.href = "login.html?next=account.html";
      return;
    }

    // Personalise the greeting
    $("#accountName").textContent = user.name;
    $("#accountEmail").textContent = user.email;
    $("#accountAvatar").textContent = user.name.charAt(0).toUpperCase();
    $("#accountSince").textContent = "Member since " + (AH.accounts().find((a) => a.username === user.username)?.joined || "2025");

    if (user.role === "admin") {
      $("#adminShortcut").classList.remove("d-none");
    }

    const localOrders = JSON.parse(localStorage.getItem("ape_orders") || "[]");
    const baseOrders = APE_ORDERS.filter((o) => o.email === user.email);
    const orders = localOrders.concat(baseOrders);

    const spend = orders.reduce((s, o) => s + o.total, 0);
    $("#statOrders").textContent = orders.length;
    $("#statSpend").textContent = money(spend);
    $("#statPoints").textContent = Math.round(spend / 10).toLocaleString("en-MY");
    $("#statTier").textContent = spend > 3000 ? "Iron" : spend > 1500 ? "Steel" : "Canvas";

    // Wishlist
    const wishItems = AH.wishlist.all();
    $("#wishlistGrid").innerHTML = wishItems.length
      ? wishItems.map((id) => {
          const p = APE_PRODUCTS.find((x) => x.id === id);
          return p ? productCard(p) : "";
        }).join("")
      : '<div class="col-12"><p class="mono text-cream-dim mb-3">NOTHING SAVED YET — TAP THE HEART ON ANY PRODUCT.</p>' +
        '<a class="btn-ape sm" href="shop.html">Browse products</a></div>';
    $$(".reveal", $("#wishlistGrid")).forEach((el) => el.classList.add("in"));

    // Orders table
    $("#ordersTableBody").innerHTML = orders.length
      ? orders
          .map((o) => {
            const cls = o.status === "Delivered" ? "ok" : o.status === "Cancelled" ? "bad" : o.status === "Shipped" ? "neutral" : "warn";
            return (
              "<tr><td class='mono'>" + o.id + "</td><td>" + o.date + "</td><td class='num'>" + o.items + "</td>" +
              "<td class='num'>" + money(o.total) + "</td><td><span class='badge-ape " + cls + "'>" + o.status + "</span></td></tr>"
            );
          })
          .join("")
      : "<tr><td colspan='5' class='text-center text-cream-dim py-4'>No orders yet. Your first one is waiting.</td></tr>";

    // Spending chart (Chart.js)
    const ctx = document.getElementById("spendChart");
    if (ctx && window.Chart) {
      new Chart(ctx, {
        type: "line",
        data: {
          labels: ["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
          datasets: [
            {
              label: "Spent (RM)",
              data: [180, 429, 139, 897, 468, spend],
              borderColor: "#e4182f",
              backgroundColor: "rgba(228,24,47,.18)",
              fill: true,
              tension: 0.35,
              pointBackgroundColor: "#f2ead8",
              pointBorderColor: "#c8102e",
              pointRadius: 4,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: "#191a1d",
              borderColor: "rgba(242,234,216,.2)",
              borderWidth: 1,
              callbacks: { label: (c) => "RM " + c.parsed.y.toFixed(2) },
            },
          },
          scales: {
            x: { grid: { color: "rgba(242,234,216,.06)" }, ticks: { color: "#a9a294" } },
            y: { grid: { color: "rgba(242,234,216,.06)" }, ticks: { color: "#a9a294" }, beginAtZero: true },
          },
        },
      });
    }

    // Profile form — shirt size and waist measurement are kept in this browser
    const PROFILE_KEY = "ape_profile_" + user.username;
    const savedProfile = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
    const sizeField = $("#profileSize");
    const waistField = $("#profileWaist");
    if ($("#profileName")) $("#profileName").value = savedProfile.name || user.name;
    if ($("#profileEmail")) $("#profileEmail").value = savedProfile.email || user.email;
    if (sizeField && savedProfile.size) sizeField.value = savedProfile.size;
    if (waistField && savedProfile.waist) waistField.value = savedProfile.waist;

    $("#profileForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const profile = {
        name: $("#profileName")?.value.trim() || user.name,
        email: $("#profileEmail")?.value.trim() || user.email,
        size: sizeField ? sizeField.value : "",
        waist: waistField ? waistField.value : "",
      };
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
      toast("Profile details saved", "ok");
    });
  }
})();
