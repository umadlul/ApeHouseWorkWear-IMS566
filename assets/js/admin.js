/* ==========================================================================
   APE HOUSE — admin console script
   Access guard, shared chrome, KPI computation and Chart.js visualisations for
   the dashboard, product catalogue, customer directory and order pipeline.
   All data is demo data from data.js; edits live in memory for the session.
   ========================================================================== */

(function () {
  "use strict";

  const AH = window.AH;
  const { $, $$, money, staff, esc, toast } = AH;

  /* ------------------------------------------------------------------------
     1. Access guard — admin only
     ------------------------------------------------------------------------ */
  const session = AH.user();
  if (!session) {
    location.replace("../login.html?next=admin/index.html");
    return;
  }

  const isAdmin = session.role === "admin";
  const page = document.body.dataset.admin || "dashboard";

  /* ------------------------------------------------------------------------
     2. Shared chrome (sidebar + topbar)
     ------------------------------------------------------------------------ */
  function sidebar() {
    const pending = APE_ORDERS.filter((o) => o.status === "Processing").length;
    const links = [
      { key: "dashboard", href: "index.html", icon: "bi-speedometer2", label: " Sales Dashboard" },
      { key: "orders", href: "orders.html", icon: "bi-receipt", label: "Orders", badge: pending },
      { key: "products", href: "products.html", icon: "bi-box-seam", label: "Products" },
      { key: "users", href: "users.html", icon: "bi-people", label: "Customers" },
    ];

    $("#adminSidebar").innerHTML =
      '<a class="admin-brand" href="index.html">' +
      '<img src="../assets/img/logo.webp" alt="Ape House">' +
      '<div class="admin-brand__meta"><strong>Ops Console</strong>v2.4 · LIVE</div></a>' +
      '<ul class="admin-nav">' +
      '<li class="admin-nav__label">Operations</li>' +
      links
        .map(
          (l) =>
            '<li><a href="' + l.href + '" class="' + (page === l.key ? "active" : "") + '">' +
            '<i class="bi ' + l.icon + '"></i>' + l.label +
            (l.badge ? '<span class="badge-ape bad">' + l.badge + "</span>" : "") +
            "</a></li>"
        )
        .join("") +
      '<li class="admin-nav__label">Storefront</li>' +
      '<li><a href="../index.html"><i class="bi bi-shop"></i>View shop</a></li>' +
      '<li><a href="../account.html"><i class="bi bi-person"></i>My account</a></li>' +
      "</ul>" +
      '<div class="admin-side-card"><h6>Restock queue</h6>' +
      "<p>" + APE_PRODUCTS.filter((p) => p.stock < 30).length +
      " SKUs below the 30-unit threshold. Raise purchase orders before Friday.</p></div>" +
      '<div class="admin-sidebar__foot">SIGNED IN AS ' + esc(session.username.toUpperCase()) + "<br>BUILD 2026.12 · DEMO DATA</div>";

    // Mobile drawer toggle
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-sidebar-toggle]")) {
        $("#adminSidebar").classList.toggle("open");
      }
    });
  }

  function topbar() {
    const title = document.body.dataset.title || "Admin";
    const subtitle = document.body.dataset.subtitle || "";
    $("#adminTopbar").innerHTML =
      '<button class="icon-btn admin-sidebar-toggle" type="button" data-sidebar-toggle aria-label="Toggle navigation"><i class="bi bi-list"></i></button>' +
      '<div class="admin-topbar__title"><h1>' + title + "</h1><span>" + subtitle + "</span></div>" +
      '<div class="admin-topbar__search"><input class="form-control-ape" type="search" placeholder="Search console…" aria-label="Search console"></div>' +
      '<div class="admin-topbar__tools">' +
      '<a class="icon-btn" href="../index.html" aria-label="Open storefront"><i class="bi bi-box-arrow-up-right"></i></a>' +
      '<button class="icon-btn" type="button" aria-label="Notifications"><i class="bi bi-bell"></i>' +
      '<span class="cart-count" style="display:flex">' + APE_ORDERS.filter((o) => o.status === "Processing").length + "</span></button>" +
      '<div class="dropdown">' +
      '<button class="auth-chip" type="button" data-bs-toggle="dropdown" aria-expanded="false">' +
      '<span class="auth-chip__avatar">' + esc(session.name.charAt(0).toUpperCase()) + "</span>" +
      "<span>" + esc(session.name.split(" ")[0]) + "</span></button>" +
      '<ul class="dropdown-menu dropdown-menu-end" style="background:#191a1d;border-color:rgba(242,234,216,.15)">' +
      '<li><span class="dropdown-item-text mono" style="color:#6f6a60;font-size:.62rem">ROLE · ADMINISTRATOR</span></li>' +
      '<li><a class="dropdown-item" href="../account.html" style="color:#f2ead8">My account</a></li>' +
      '<li><hr class="dropdown-divider"></li>' +
      '<li><button class="dropdown-item" type="button" data-logout style="color:#e4182f">Sign out</button></li>' +
      "</ul></div>" +
      '<a class="admin-topbar__logo" href="index.html" aria-label="Ape House admin dashboard">' +
      '<img src="../assets/img/logo.webp" alt="Ape House"></a>' +
      "</div>";
  }

  sidebar();
  topbar();

  /* Non-admin accounts seeing an admin URL get a clear refusal, not a crash */
  if (!isAdmin) {
    $("#adminContent").innerHTML =
      '<div class="access-denied">' +
      '<i class="bi bi-shield-lock"></i>' +
      '<h2 class="mt-3" style="font-size:1.8rem">Admin access required</h2>' +
      '<p class="text-cream-dim">You are signed in as <strong>' + esc(session.username) + "</strong> (customer role). " +
      "Sign out and use the administrator account <span class='mono'>admin1 / admin123</span> to open the console.</p>" +
      '<div class="d-flex gap-2 justify-content-center mt-4 flex-wrap">' +
      '<a class="btn-ape" href="../login.html">Sign in as admin</a>' +
      '<a class="btn-ape ghost" href="../index.html">Back to shop</a></div></div>';
    return;
  }

  /* ------------------------------------------------------------------------
     3. Chart.js defaults
     ------------------------------------------------------------------------ */
  const RED = "#c8102e";
  const RED_BRIGHT = "#e4182f";
  const BRASS = "#c9a227";
  const CREAM = "#f2ead8";
  const GRID = "rgba(242,234,216,.07)";

  if (window.Chart) {
    Chart.defaults.color = "#a9a294";
    Chart.defaults.font.family = "'Barlow', system-ui, sans-serif";
    Chart.defaults.font.size = 11;
    Chart.defaults.borderColor = GRID;
    Chart.defaults.plugins.legend.labels.usePointStyle = true;
    Chart.defaults.plugins.legend.labels.boxWidth = 8;
    Chart.defaults.plugins.legend.labels.padding = 14;
    Chart.defaults.plugins.tooltip.backgroundColor = "#191a1d";
    Chart.defaults.plugins.tooltip.borderColor = "rgba(242,234,216,.18)";
    Chart.defaults.plugins.tooltip.borderWidth = 1;
    Chart.defaults.plugins.tooltip.padding = 10;
    Chart.defaults.plugins.tooltip.titleColor = CREAM;
    Chart.defaults.plugins.tooltip.bodyColor = "#cdc6b6";
  }

  const rmAxis = { callback: (v) => (v >= 1000 ? "RM " + v / 1000 + "k" : "RM " + v) };

  /* Reusable status badge helper */
  function statusBadge(status) {
    const map = {
      Delivered: "ok",
      Shipped: "neutral",
      Processing: "warn",
      Cancelled: "bad",
      Refunded: "bad",
    };
    return '<span class="badge-ape ' + (map[status] || "neutral") + '">' + status + "</span>";
  }

  function initials(name) {
    return name
      .split(" ")
      .map((w) => w.charAt(0))
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }

  function stockClass(n) {
    return n >= 30 ? "" : n >= 10 ? "low" : "critical";
  }

  /* Waist measurements a customer can pick; saved in this browser for the demo */
  const WAIST_OPTIONS = [
    "28 in · 71 cm",
    "30 in · 76 cm",
    "32 in · 81 cm",
    "34 in · 86 cm",
    "36 in · 91 cm",
    "38 in · 97 cm",
    "40 in · 102 cm",
    "42 in · 107 cm",
    "44 in · 112 cm",
  ];
  const WAIST_KEY = "ape_waist";

  function waistMap() {
    try {
      return JSON.parse(localStorage.getItem(WAIST_KEY) || "{}");
    } catch (err) {
      return {};
    }
  }

  /* ------------------------------------------------------------------------
     4. Dashboard
     ------------------------------------------------------------------------ */
  if (page === "dashboard") {
    const totalRevenue = APE_MONTHLY.reduce((s, m) => s + m.revenue, 0);
    const totalOrders = APE_MONTHLY.reduce((s, m) => s + m.orders, 0);
    const aov = totalOrders ? totalRevenue / totalOrders : 0;
    const returnRate = 2.1;

    $("#kpiRevenue").textContent = "RM " + staff(totalRevenue);
    $("#kpiOrders").textContent = staff(totalOrders);
    $("#kpiAov").textContent = money(aov);
    $("#kpiReturn").textContent = returnRate + "%";

    // Decorative mini bar charts inside the KPI cards
    const paintBars = (id, values) => {
      const el = $(id);
      const max = Math.max.apply(null, values.concat([0]));
      el.innerHTML = values
        .map(
          (v) =>
            '<span style="height:' +
            (max > 0 ? Math.max(8, (v / max) * 100) : 12) +
            '%"></span>'
        )
        .join("");
    };
    paintBars("#barsRevenue", APE_MONTHLY.slice(-9).map((m) => m.revenue));
    paintBars("#barsOrders", APE_MONTHLY.slice(-9).map((m) => m.orders));
    paintBars("#barsAov", APE_MONTHLY.slice(-9).map((m) => (m.orders ? m.revenue / m.orders : 0)));
    paintBars("#barsReturn", [4, 3.6, 3.1, 3.4, 2.8, 2.5, 2.4, 2.2, 2.1]);

    /* Revenue + orders combo chart */
    new Chart($("#revenueChart"), {
      data: {
        labels: APE_MONTHLY.map((m) => m.month),
        datasets: [
          {
            type: "bar",
            label: "Revenue (RM)",
            data: APE_MONTHLY.map((m) => m.revenue),
            backgroundColor: APE_MONTHLY.map((m) =>
              m.month === "Dec" ? RED_BRIGHT : "rgba(200,16,46,.55)"
            ),
            hoverBackgroundColor: RED_BRIGHT,
            borderRadius: 2,
            barPercentage: 0.62,
            yAxisID: "y",
          },
          {
            type: "line",
            label: "Orders",
            data: APE_MONTHLY.map((m) => m.orders),
            borderColor: BRASS,
            backgroundColor: "transparent",
            borderWidth: 2,
            pointRadius: 3,
            pointBackgroundColor: CREAM,
            pointBorderColor: BRASS,
            tension: 0.35,
            yAxisID: "y1",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: "index", intersect: false },
        plugins: {
          legend: { position: "top", align: "end" },
          tooltip: {
            callbacks: {
              label: (c) =>
                c.dataset.label === "Revenue (RM)"
                  ? "Revenue: RM " + c.parsed.y.toLocaleString("en-MY")
                  : "Orders: " + c.parsed.y,
            },
          },
        },
        scales: {
          x: { grid: { display: false }, ticks: { color: "#a9a294" } },
          y: {
            position: "left",
            grid: { color: GRID },
            ticks: Object.assign({ color: "#a9a294" }, { callback: rmAxis.callback }),
          },
          y1: {
            position: "right",
            grid: { display: false },
            ticks: { color: "#6f6a60" },
            beginAtZero: true,
          },
        },
      },
    });

    /* Revenue by category */
    const cats = {};
    APE_PRODUCTS.forEach((p) => {
      cats[p.category] = (cats[p.category] || 0) + p.price * p.sold;
    });
    const catLabels = Object.keys(cats);
    new Chart($("#categoryChart"), {
      type: "doughnut",
      data: {
        labels: catLabels,
        datasets: [
          {
            data: catLabels.map((c) => cats[c]),
            backgroundColor: [RED, "#7d0c1e", BRASS, "#3b3c42", "#8f8a7e"],
            borderColor: "#0a0a0b",
            borderWidth: 3,
            hoverOffset: 8,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "62%",
        plugins: {
          legend: { position: "bottom", labels: { padding: 12 } },
          tooltip: {
            callbacks: {
              label: (c) =>
                c.label + ": RM " + c.parsed.toLocaleString("en-MY") +
                " (" + ((c.parsed / c.dataset.data.reduce((a, b) => a + b, 0)) * 100).toFixed(1) + "%)",
            },
          },
        },
      },
    });

    /* Top products table */
    const ranked = APE_PRODUCTS.slice().sort((a, b) => b.sold * b.price - a.sold * a.price).slice(0, 6);
    $("#topProductsBody").innerHTML = ranked
      .map(
        (p) =>
          "<tr><td><div class='d-flex align-items-center gap-2'>" +
          "<img class='thumb' src='../" + p.img + "' alt='" + esc(p.name) + "'>" +
          "<div><div style='font-family:var(--font-cond);text-transform:uppercase;letter-spacing:.05em'>" + esc(p.name) + "</div>" +
          "<div class='mono text-cream-dim' style='font-size:.65rem'>" + p.sku + "</div></div></div></td>" +
          "<td class='num'>" + staff(p.sold) + "</td>" +
          "<td class='num'>" + money(p.sold * p.price) + "</td>" +
          "<td class='num'><span class='stock-meter " + stockClass(p.stock) + "'><span style='width:" +
          Math.min(100, (p.stock / 130) * 100) + "%'></span></span> " + p.stock + "</td></tr>"
      )
      .join("");

    /* Traffic sources */
    new Chart($("#trafficChart"), {
      type: "bar",
      data: {
        labels: APE_TRAFFIC.map((t) => t.label),
        datasets: [
          {
            label: "% of sessions",
            data: APE_TRAFFIC.map((t) => t.value),
            backgroundColor: APE_TRAFFIC.map((t, i) =>
              i === 0 ? RED_BRIGHT : "rgba(200,16,46," + (0.55 - i * 0.1) + ")"
            ),
            borderRadius: 2,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: { callbacks: { label: (c) => c.parsed.x + "% of sessions" } },
        },
        scales: {
          x: { grid: { color: GRID }, ticks: { callback: (v) => v + "%" } },
          y: { grid: { display: false }, ticks: { color: "#cdc6b6", font: { size: 10 } } },
        },
      },
    });

    /* Recent orders */
    $("#recentOrdersBody").innerHTML = APE_ORDERS.slice(0, 6)
      .map(
        (o) =>
          "<tr><td class='mono' style='color:#f2ead8'>" + o.id + "</td>" +
          "<td>" + esc(o.customer) + "</td><td class='mono'>" + o.date + "</td>" +
          "<td class='num'>" + money(o.total) + "</td><td>" + statusBadge(o.status) + "</td></tr>"
      )
      .join("");

    /* Activity feed */
    $("#activityFeed").innerHTML = APE_ACTIVITY.map(
      (a) =>
        "<li><span class='dot " + (a.type === "warn" ? "warn" : a.type === "stock" ? "low" : "") + "'></span>" +
        "<time>" + a.time + "</time><span>" + esc(a.text) + "</span></li>"
    ).join("");

    /* Low stock */
    const low = APE_PRODUCTS.filter((p) => p.stock < 30).sort((a, b) => a.stock - b.stock);
    $("#lowStockCount").textContent = low.length + " items";
    $("#lowStockList").innerHTML = low.length
      ? low
          .map(
            (p) =>
              '<div class="d-flex align-items-center justify-content-between py-2" style="border-bottom:1px solid rgba(242,234,216,.07)">' +
              "<div><div style='font-family:var(--font-cond);text-transform:uppercase;letter-spacing:.05em;font-size:.85rem'>" + esc(p.name) + "</div>" +
              "<div class='mono text-cream-dim' style='font-size:.63rem'>" + p.sku + "</div></div>" +
              '<span class="badge-ape ' + (p.stock < 15 ? "bad" : "warn") + '">' + p.stock + " left</span></div>"
          )
          .join("")
      : "<p class='mono text-cream-dim mb-0'>ALL SKUS ABOVE THRESHOLD</p>";
  }

  /* ------------------------------------------------------------------------
     5. Products page
     ------------------------------------------------------------------------ */
  if (page === "products") {
    const catalog = APE_PRODUCTS.map((p) => Object.assign({}, p));
    const CAT_IMG = {
      Outerwear: "assets/img/jacket.jpg",
      Shirts: "assets/img/shirt.jpg",
      "Work Pants": "assets/img/pants.jpg",
      Denim: "assets/img/denim.jpg",
      Accessories: "assets/img/accessories.jpg",
    };

    function metrics() {
      $("#kpiSkus").textContent = catalog.length;
      $("#kpiUnits").textContent = staff(catalog.reduce((s, p) => s + p.stock, 0));
      $("#kpiValue").textContent = "RM " + staff(catalog.reduce((s, p) => s + p.stock * p.price, 0));
      $("#kpiLow").textContent = catalog.filter((p) => p.stock < 30).length;
    }

    function rows() {
      const q = ($("#productSearch").value || "").toLowerCase();
      const cat = $("#productCat").value;
      const stock = $("#productStock").value;

      const list = catalog.filter((p) => {
        if (cat !== "All" && p.category !== cat) return false;
        if (stock === "low" && p.stock >= 30) return false;
        if (stock === "healthy" && p.stock < 30) return false;
        if (q && !(p.name + " " + p.sku).toLowerCase().includes(q)) return false;
        return true;
      });

      $("#productTableBody").innerHTML = list
        .map(
          (p) =>
            "<tr><td><div class='d-flex align-items-center gap-2'>" +
            "<img class='thumb' src='../" + p.img + "' alt='" + esc(p.name) + "'>" +
            "<div><div class='cell-product__name'>" + esc(p.name) + "</div>" +
            "<div class='mono text-cream-dim' style='font-size:.63rem'>" + p.sku + "</div></div></div></td>" +
            "<td>" + esc(p.category) + "</td>" +
            "<td class='num'>" + money(p.price) + "</td>" +
            "<td><span class='stock-meter " + stockClass(p.stock) + "'><span style='width:" +
            Math.min(100, (p.stock / 130) * 100) + "%'></span></span> <span class='mono'>" + p.stock + "</span></td>" +
            "<td class='num'>" + staff(p.sold) + "</td>" +
            "<td>" + (p.stock === 0 ? '<span class="badge-ape bad">Out</span>' : p.stock < 30 ? '<span class="badge-ape warn">Low</span>' : '<span class="badge-ape ok">Active</span>') + "</td>" +
            "<td class='num'><button class='btn-ape ghost sm' type='button' data-edit='" + p.id + "'>Edit</button></td></tr>"
        )
        .join("");

      $("#productCount").textContent = "SHOWING " + list.length + " OF " + catalog.length + " PRODUCTS";
    }

    metrics();
    rows();

    ["productSearch", "productCat", "productStock"].forEach((id) =>
      $("#" + id).addEventListener("input", rows)
    );
    $("#productCat").addEventListener("change", rows);
    $("#productStock").addEventListener("change", rows);

    /* Chart: stock units by category */
    const catStock = {};
    catalog.forEach((p) => (catStock[p.category] = (catStock[p.category] || 0) + p.stock));
    new Chart($("#stockChart"), {
      type: "bar",
      data: {
        labels: Object.keys(catStock),
        datasets: [
          {
            label: "Units",
            data: Object.values(catStock),
            backgroundColor: "rgba(200,16,46,.7)",
            hoverBackgroundColor: RED_BRIGHT,
            borderRadius: 2,
            barPercentage: 0.6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false }, ticks: { font: { size: 10 } } },
          y: { grid: { color: GRID }, beginAtZero: true },
        },
      },
    });

    /* Chart: best sellers */
    const best = catalog.slice().sort((a, b) => b.sold - a.sold).slice(0, 5);
    new Chart($("#bestSellerChart"), {
      type: "bar",
      data: {
        labels: best.map((p) => p.name.length > 26 ? p.name.slice(0, 24) + "…" : p.name),
        datasets: [
          {
            label: "Units sold",
            data: best.map((p) => p.sold),
            backgroundColor: "rgba(201,162,39,.7)",
            hoverBackgroundColor: BRASS,
            borderRadius: 2,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { color: GRID }, beginAtZero: true },
          y: { grid: { display: false }, ticks: { font: { size: 10 } } },
        },
      },
    });

    /* Add / edit modal wiring */
    const modalEl = $("#productModal");
    const form = $("#productForm");

    $("#addProductBtn").addEventListener("click", () => {
      form.reset();
      $("#pfId").value = "";
      $("#productModalLabel").textContent = "Add product";
    });

    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-edit]");
      if (!btn) return;
      const p = catalog.find((x) => x.id === btn.dataset.edit);
      if (!p) return;
      $("#pfId").value = p.id;
      $("#pfName").value = p.name;
      $("#pfSku").value = p.sku;
      $("#pfCategory").value = p.category;
      $("#pfPrice").value = p.price;
      $("#pfStock").value = p.stock;
      $("#pfDesc").value = p.desc || "";
      $("#productModalLabel").textContent = "Edit product";
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!form.checkValidity()) {
        toast("Fill in the required product fields");
        return;
      }
      const id = $("#pfId").value;
      const data = {
        name: $("#pfName").value.trim(),
        sku: $("#pfSku").value.trim().toUpperCase(),
        category: $("#pfCategory").value,
        price: Number($("#pfPrice").value),
        stock: Number($("#pfStock").value),
        desc: $("#pfDesc").value.trim(),
      };

      if (id) {
        const p = catalog.find((x) => x.id === id);
        Object.assign(p, data);
        toast("Product updated", "ok");
      } else {
        catalog.unshift({
          id: "p" + (catalog.length + 1) + "-" + Date.now().toString().slice(-4),
          sku: data.sku || "AH-NEW-000",
          name: data.name,
          category: data.category,
          price: data.price,
          stock: data.stock,
          desc: data.desc,
          img: CAT_IMG[data.category] || "assets/img/jacket.jpg",
          badge: "New",
          rating: 5,
          reviews: 0,
          sold: 0,
          sizes: ["S", "M", "L", "XL"],
          colors: ["Coal Black"],
          material: "TBC",
          tags: ["new"],
        });
        toast("Product added to the catalogue", "ok");
      }
      metrics();
      rows();
      bootstrap.Modal.getInstance(modalEl)?.hide();
    });
  }

  /* ------------------------------------------------------------------------
     6. Customers page
     ------------------------------------------------------------------------ */
  if (page === "users") {
    const customers = APE_CUSTOMERS.map((c) => Object.assign({}, c));

    const totalSpent = customers.reduce((s, c) => s + c.spent, 0);
    $("#kpiCustomers").textContent = customers.length;
    $("#kpiActive").textContent = customers.filter((c) => c.status === "Active").length;
    $("#kpiLtv").textContent = "RM " + staff(totalSpent);
    $("#kpiAvg").textContent = money(totalSpent / customers.length);

    function draw() {
      const q = ($("#userSearch").value || "").toLowerCase();
      const tier = $("#userTier").value;
      const list = customers.filter((c) => {
        if (tier !== "All" && c.tier !== tier) return false;
        if (q && !(c.name + " " + c.email).toLowerCase().includes(q)) return false;
        return true;
      });

      $("#userTableBody").innerHTML = list
        .map(
          (c) =>
            "<tr><td><div class='customer-cell'><span class='avatar-sm " + (c.tier === "Iron" ? "red" : "") + "'>" +
            initials(c.name) + "</span><div><div style='color:#f2ead8'>" + esc(c.name) + "</div>" +
            "<div class='mono text-cream-dim' style='font-size:.64rem'>" + esc(c.email) + "</div></div></div></td>" +
            "<td class='mono'>" + c.id + "</td><td class='mono'>" + c.joined + "</td><td>" + esc(c.city) + "</td>" +
            "<td class='num'>" + c.orders + "</td><td class='num'>" + money(c.spent) + "</td>" +
            "<td><span class='badge-ape " + (c.tier === "Iron" ? "bad" : c.tier === "Steel" ? "warn" : "neutral") + "'>" + c.tier + "</span></td>" +
            "<td><span class='badge-ape " + (c.status === "Active" ? "ok" : "neutral") + "'>" + c.status + "</span></td>" +
            "<td class='num'><button class='btn-ape ghost sm' type='button' data-customer='" + c.id + "'>View</button></td></tr>"
        )
        .join("");

      $("#userCount").textContent = "SHOWING " + list.length + " OF " + customers.length + " CUSTOMERS";
    }

    draw();
    ["userSearch", "userTier"].forEach((id) => $("#" + id).addEventListener("input", draw));
    $("#userTier").addEventListener("change", draw);

    /* Sign-ups by month */
    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const counts = {};
    customers.forEach((c) => {
      const label = monthNames[Number(c.joined.slice(5, 7)) - 1];
      counts[label] = (counts[label] || 0) + 1;
    });
    const signupLabels = Object.keys(counts);
    new Chart($("#signupChart"), {
      type: "bar",
      data: {
        labels: signupLabels,
        datasets: [
          {
            label: "New members",
            data: signupLabels.map((l) => counts[l]),
            backgroundColor: "rgba(200,16,46,.7)",
            hoverBackgroundColor: RED_BRIGHT,
            borderRadius: 2,
            barPercentage: 0.55,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { grid: { display: false } },
          y: { grid: { color: GRID }, beginAtZero: true, ticks: { precision: 0 } },
        },
      },
    });

    /* Tier split */
    const tiers = { Iron: 0, Steel: 0, Canvas: 0 };
    customers.forEach((c) => (tiers[c.tier] = (tiers[c.tier] || 0) + 1));
    new Chart($("#tierChart"), {
      type: "doughnut",
      data: {
        labels: Object.keys(tiers),
        datasets: [
          {
            data: Object.values(tiers),
            backgroundColor: [RED, BRASS, "#4a4b52"],
            borderColor: "#0a0a0b",
            borderWidth: 3,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "58%",
        plugins: { legend: { position: "bottom" } },
      },
    });

    /* Customer detail modal */
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-customer]");
      if (!btn) return;
      const c = customers.find((x) => x.id === btn.dataset.customer);
      const recent = APE_ORDERS.filter((o) => o.customer === c.name).slice(0, 3);
      const recentHtml = recent.length
        ? recent
            .map(
              (o) =>
                "<div class='d-flex justify-content-between py-2' style='border-bottom:1px solid rgba(242,234,216,.07)'>" +
                "<span class='mono'>" + o.id + "</span><span class='mono text-cream-dim'>" + o.date + "</span>" +
                "<span class='mono'>" + money(o.total) + "</span></div>"
            )
            .join("")
        : "<p class='mono text-cream-dim mb-0'>No recent orders on record.</p>";

      $("#userModalLabel").textContent = c.name;
      $("#userModalBody").innerHTML =
        '<div class="d-flex align-items-center gap-3 mb-4">' +
        "<span class='avatar-sm " + (c.tier === "Iron" ? "red" : "") + "' style='width:52px;height:52px;font-size:1.2rem'>" + initials(c.name) + "</span>" +
        "<div><div style='font-family:var(--font-cond);font-size:1.1rem;letter-spacing:.05em;text-transform:uppercase'>" + esc(c.name) + "</div>" +
        "<div class='mono text-cream-dim' style='font-size:.7rem'>" + esc(c.email) + "</div></div>" +
        "<span class='badge-ape " + (c.status === "Active" ? "ok" : "neutral") + " ms-auto'>" + c.status + "</span></div>" +
        '<div class="row g-3">' +
        [
          ["Customer ID", c.id],
          ["Joined", c.joined],
          ["City", c.city],
          ["Tier", c.tier],
          ["Orders", c.orders],
          ["Lifetime spend", money(c.spent)],
          ["Avg. order", money(c.spent / c.orders)],
          ["Preferred contact", "Email"],
        ]
          .map(
            (row) =>
              '<div class="col-6"><div class="form-label-ape mb-0">' + row[0] + "</div><div class='mono' style='color:#f2ead8'>" +
              esc(row[1]) + "</div></div>"
          )
          .join("") +
        "</div>" +
        '<div class="mt-3">' +
        '<label class="form-label-ape" for="customerWaist">Waist measurement</label>' +
        '<select class="form-select-ape" id="customerWaist" data-waist="' + c.id + '">' +
        WAIST_OPTIONS.map(
          (w) =>
            '<option value="' + esc(w) + '"' + (w === (waistMap()[c.id] || "32 in · 81 cm") ? " selected" : "") + ">" +
            esc(w) + "</option>"
        ).join("") +
        "</select>" +
        '<p class="mono text-cream-dim mt-2 mb-0" style="font-size:.63rem">USED FOR FIT RECOMMENDATIONS · SAVED IN THIS BROWSER</p>' +
        "</div>" +
        '<div class="mt-4 pt-3" style="border-top:1px solid rgba(242,234,216,.1)">' +
        '<div class="form-label-ape">Recent orders</div>' + recentHtml +
        "</div>";
      bootstrap.Modal.getOrCreateInstance($("#userModal")).show();
    });

    /* Save waist measurements picked in a customer profile */
    document.addEventListener("change", (e) => {
      const sel = e.target.closest("[data-waist]");
      if (!sel) return;
      const map = waistMap();
      map[sel.dataset.waist] = sel.value;
      try {
        localStorage.setItem(WAIST_KEY, JSON.stringify(map));
      } catch (err) {
        /* storage blocked — the select still shows the choice */
      }
      toast("Waist measurement saved", "ok");
    });
  }

  /* ------------------------------------------------------------------------
     7. Orders page
     ------------------------------------------------------------------------ */
  if (page === "orders") {
    const orders = APE_ORDERS.map((o) => Object.assign({}, o));
    let statusFilter = "All";

    const gross = orders
      .filter((o) => o.status !== "Cancelled" && o.status !== "Refunded")
      .reduce((s, o) => s + o.total, 0);
    $("#kpiOrderRevenue").textContent = "RM " + staff(gross);
    $("#kpiPending").textContent = orders.filter((o) => o.status === "Processing" || o.status === "Shipped").length;
    $("#kpiDelivered").textContent = orders.filter((o) => o.status === "Delivered").length;
    $("#kpiCancelled").textContent = orders.filter((o) => o.status === "Cancelled" || o.status === "Refunded").length;

    function draw() {
      const q = ($("#orderSearch").value || "").toLowerCase();
      const list = orders.filter((o) => {
        if (statusFilter !== "All" && o.status !== statusFilter) return false;
        if (q && !(o.id + " " + o.customer).toLowerCase().includes(q)) return false;
        return true;
      });

      $("#orderTableBody").innerHTML = list
        .map(
          (o) =>
            "<tr><td class='mono' style='color:#f2ead8'>" + o.id + "</td>" +
            "<td><div class='customer-cell'><span class='avatar-sm'>" + initials(o.customer) + "</span>" +
            "<div><div>" + esc(o.customer) + "</div><div class='mono text-cream-dim' style='font-size:.62rem'>" + esc(o.city) + "</div></div></div></td>" +
            "<td class='mono'>" + o.date + "</td><td class='num'>" + o.items + "</td>" +
            "<td class='num'>" + money(o.total) + "</td><td class='mono'>" + esc(o.payment) + "</td>" +
            "<td>" + statusBadge(o.status) + "</td>" +
            "<td class='num'><button class='btn-ape ghost sm' type='button' data-order='" + o.id + "'>View</button></td></tr>"
        )
        .join("");

      $("#orderCount").textContent =
        "SHOWING " + list.length + " OF " + orders.length + " ORDERS · " +
        statusFilter.toUpperCase();
    }

    draw();
    $("#orderSearch").addEventListener("input", draw);

    $$("#orderTabs [data-status]").forEach((btn) =>
      btn.addEventListener("click", () => {
        statusFilter = btn.dataset.status;
        $$("#orderTabs [data-status]").forEach((b) => b.classList.toggle("active", b === btn));
        draw();
      })
    );

    /* Status doughnut */
    const statusCounts = {};
    orders.forEach((o) => (statusCounts[o.status] = (statusCounts[o.status] || 0) + 1));
    new Chart($("#orderStatusChart"), {
      type: "doughnut",
      data: {
        labels: Object.keys(statusCounts),
        datasets: [
          {
            data: Object.values(statusCounts),
            backgroundColor: [RED, "#7d0c1e", "#4a4b52", BRASS, "#a9a294"],
            borderColor: "#0a0a0b",
            borderWidth: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "60%",
        plugins: { legend: { position: "right" } },
      },
    });

    /* Payment doughnut */
    const payCounts = {};
    orders.forEach((o) => (payCounts[o.payment] = (payCounts[o.payment] || 0) + 1));
    new Chart($("#paymentChart"), {
      type: "doughnut",
      data: {
        labels: Object.keys(payCounts),
        datasets: [
          {
            data: Object.values(payCounts),
            backgroundColor: [BRASS, RED, "#5b5c63"],
            borderColor: "#0a0a0b",
            borderWidth: 3,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "60%",
        plugins: { legend: { position: "bottom" } },
      },
    });

    /* Order detail modal — line items are derived deterministically from the id */
    document.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-order]");
      if (!btn) return;
      const o = orders.find((x) => x.id === btn.dataset.order);
      const seed = Number(o.id.replace(/\D/g, ""));
      const lineCount = Math.min(o.items, 3);
      const lines = [];
      for (let i = 0; i < lineCount; i++) {
        const p = APE_PRODUCTS[(seed + i * 3) % APE_PRODUCTS.length];
        const qty = i === 0 ? Math.max(1, o.items - lineCount + 1) : 1;
        lines.push({ p: p, qty: qty });
      }
      const subtotal = lines.reduce((s, l) => s + l.p.price * l.qty, 0);
      const shipping = subtotal >= 250 ? 0 : 15;
      const sst = subtotal * 0.06;

      $("#orderModalLabel").textContent = "Order " + o.id;
      $("#orderModalBody").innerHTML =
        '<div class="d-flex flex-wrap gap-3 justify-content-between align-items-start mb-4">' +
        "<div><div class='form-label-ape mb-0'>Customer</div><div style='color:#f2ead8'>" + esc(o.customer) + "</div>" +
        "<div class='mono text-cream-dim' style='font-size:.68rem'>" + esc(o.email) + "</div></div>" +
        "<div><div class='form-label-ape mb-0'>Ship to</div><div>" + esc(o.city) + ", Malaysia</div></div>" +
        "<div><div class='form-label-ape mb-0'>Placed</div><div class='mono'>" + o.date + "</div></div>" +
        "<div><div class='form-label-ape mb-0'>Payment</div><div class='mono'>" + esc(o.payment) + "</div></div>" +
        "<div>" + statusBadge(o.status) + "</div></div>" +
        '<div class="table-responsive"><table class="table-ape"><thead><tr><th>Item</th><th>SKU</th><th class="num">Qty</th><th class="num">Line total</th></tr></thead><tbody>' +
        lines
          .map(
            (l) =>
              "<tr><td><div class='d-flex align-items-center gap-2'><img class='thumb' src='../" + l.p.img + "' alt=''>" +
              "<span style='font-family:var(--font-cond);text-transform:uppercase;letter-spacing:.04em'>" + esc(l.p.name) + "</span></div></td>" +
              "<td class='mono'>" + l.p.sku + "</td><td class='num'>" + l.qty + "</td><td class='num'>" + money(l.p.price * l.qty) + "</td></tr>"
          )
          .join("") +
        "</tbody></table></div>" +
        '<div class="row g-2 justify-content-end mt-2"><div class="col-sm-6">' +
        '<div class="d-flex justify-content-between py-1"><span class="text-cream-dim">Subtotal</span><span class="mono">' + money(subtotal) + "</span></div>" +
        '<div class="d-flex justify-content-between py-1"><span class="text-cream-dim">Shipping</span><span class="mono">' + (shipping ? money(shipping) : "FREE") + "</span></div>" +
        '<div class="d-flex justify-content-between py-1"><span class="text-cream-dim">SST 6%</span><span class="mono">' + money(sst) + "</span></div>" +
        '<div class="d-flex justify-content-between py-2 mt-1" style="border-top:1px solid rgba(242,234,216,.15)">' +
        "<strong class='eyebrow plain'>Order total</strong><span class='mono' style='color:#c9a227;font-size:1.05rem'>" + money(o.total) + "</span></div>" +
        "</div></div>" +
        '<div class="alert-ape mt-3 mb-0"><i class="bi bi-info-circle"></i><div>Demo order — fulfilment actions are not connected to a backend.</div></div>';
      bootstrap.Modal.getOrCreateInstance($("#orderModal")).show();
    });
  }
})();
