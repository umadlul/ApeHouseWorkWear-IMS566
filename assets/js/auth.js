/* ==========================================================================
   APE HOUSE — authentication page behaviour
   Simulated auth with hardcoded demo accounts (user1 / admin1) plus sign-ups
   stored in localStorage. Includes validation with visible error feedback.
   ========================================================================== */

(function () {
  "use strict";

  const AH = window.AH;
  const { $, toast } = AH;

  const loginForm = $("#loginForm");
  const registerForm = $("#registerForm");
  const feedback = $("#authFeedback");
  const title = $("#authTitle");

  const params = new URLSearchParams(location.search);
  const nextParam = params.get("next");

  /* ------------------------------------------------------------------------
     Tab switching between sign in and create account
     ------------------------------------------------------------------------ */
  function showTab(which) {
    const isLogin = which === "login";
    loginForm.classList.toggle("d-none", !isLogin);
    registerForm.classList.toggle("d-none", isLogin);
    $("#tabLogin").classList.toggle("active", isLogin);
    $("#tabRegister").classList.toggle("active", !isLogin);
    $("#tabLogin").setAttribute("aria-selected", String(isLogin));
    $("#tabRegister").setAttribute("aria-selected", String(!isLogin));
    title.textContent = isLogin ? "Sign in" : "Create account";
    feedback.innerHTML = "";
  }

  $("#tabLogin").addEventListener("click", () => showTab("login"));
  $("#tabRegister").addEventListener("click", () => showTab("register"));
  if (location.hash === "#register") showTab("register");

  /* ------------------------------------------------------------------------
     Small helpers for inline error messages
     ------------------------------------------------------------------------ */
  function error(message) {
    feedback.innerHTML =
      '<div class="alert-ape"><i class="bi bi-exclamation-triangle"></i><div>' + message + "</div></div>";
  }

  function success(message) {
    feedback.innerHTML =
      '<div class="alert-ape ok"><i class="bi bi-check-circle"></i><div>' + message + "</div></div>";
  }

  function fieldError(input, message) {
    input.style.borderColor = "#c8102e";
    input.setAttribute("aria-invalid", "true");
    const slot =
      input.parentElement.querySelector(".invalid-feedback") ||
      input.closest(".mb-3")?.querySelector(".invalid-feedback");
    if (slot) slot.textContent = message;
  }

  function clearErrors() {
    feedback.innerHTML = "";
    [loginForm, registerForm].forEach((form) =>
      form.querySelectorAll(".form-control-ape").forEach((i) => {
        i.style.borderColor = "";
        i.removeAttribute("aria-invalid");
      })
    );
    document.querySelectorAll(".invalid-feedback").forEach((el) => (el.textContent = ""));
  }

  /* ------------------------------------------------------------------------
     Show / hide password
     ------------------------------------------------------------------------ */
  $("#togglePassword").addEventListener("click", () => {
    const input = $("#loginPassword");
    const icon = $("#togglePassword i");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    icon.className = show ? "bi bi-eye-slash" : "bi bi-eye";
  });

  /* ------------------------------------------------------------------------
     Demo credential helpers
     ------------------------------------------------------------------------ */
  $("#fillCustomer").addEventListener("click", () => {
    showTab("login");
    $("#loginUsername").value = "user1";
    $("#loginPassword").value = "user123";
    toast("Customer credentials filled in", "ok");
  });

  $("#copyCreds").addEventListener("click", async () => {
    const text = "Customer: user1 / user123\nAdministrator: admin1 / admin123";
    try {
      await navigator.clipboard.writeText(text);
      toast("Credentials copied", "ok");
    } catch (err) {
      toast("Copy blocked by the browser — type them manually");
    }
  });

  /* ------------------------------------------------------------------------
     Login
     ------------------------------------------------------------------------ */
  loginForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearErrors();

    const username = $("#loginUsername").value.trim();
    const password = $("#loginPassword").value;

    let invalid = false;
    if (!username) {
      fieldError($("#loginUsername"), "Username is required.");
      invalid = true;
    }
    if (!password) {
      fieldError($("#loginPassword"), "Password is required.");
      invalid = true;
    }
    if (invalid) {
      error("Please fill in both fields before continuing.");
      return;
    }

    const result = AH.login(username, password);
    if (!result.ok) {
      error("<strong>Sign-in failed.</strong> " + result.message);
      $("#loginPassword").style.borderColor = "#c8102e";
      $("#loginPassword").focus();
      return;
    }

    const session = result.session;
    success("Welcome back, " + AH.esc(session.name) + ". Taking you through…");

    setTimeout(() => {
      if (session.role === "admin") {
        location.href = "admin/index.html";
      } else if (nextParam) {
        location.href = nextParam;
      } else {
        location.href = "account.html";
      }
    }, 850);
  });

  /* ------------------------------------------------------------------------
     Registration
     ------------------------------------------------------------------------ */
  registerForm.addEventListener("submit", (e) => {
    e.preventDefault();
    clearErrors();

    const name = $("#regName").value.trim();
    const email = $("#regEmail").value.trim();
    const username = $("#regUsername").value.trim();
    const phone = $("#regPhone").value.trim();
    const password = $("#regPassword").value;
    const confirm = $("#regConfirm").value;
    const terms = $("#regTerms").checked;
    let invalid = false;

    if (name.length < 2) {
      fieldError($("#regName"), "Enter your full name.");
      invalid = true;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      fieldError($("#regEmail"), "Enter a valid email address.");
      invalid = true;
    }
    if (username.length < 4) {
      fieldError($("#regUsername"), "Username needs at least 4 characters.");
      invalid = true;
    }
    if (password.length < 6) {
      fieldError($("#regPassword"), "Password needs at least 6 characters.");
      invalid = true;
    }
    if (password !== confirm) {
      fieldError($("#regConfirm"), "Passwords do not match.");
      invalid = true;
    }
    if (!terms) {
      error("Tick the box to accept the terms of service.");
      invalid = true;
    }
    if (invalid) {
      if (!feedback.innerHTML) error("Check the highlighted fields and try again.");
      return;
    }

    const result = AH.register({ name: name, email: email, username: username, password: password, phone: phone });
    if (!result.ok) {
      error("<strong>Could not create account.</strong> " + result.message);
      return;
    }

    success("Account created. Welcome to the crew, " + AH.esc(result.session.name) + "!");
    setTimeout(() => {
      location.href = nextParam || "account.html";
    }, 900);
  });

  /* Show a hint if the visitor was bounced here from the basket */
  if (nextParam === "cart.html") {
    feedback.innerHTML =
      '<div class="alert-ape"><i class="bi bi-bag"></i><div>Please sign in (or create an account) to complete your order. Your basket is still saved.</div></div>';
  }
})();
