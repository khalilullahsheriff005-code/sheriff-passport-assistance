
/* ==========================================
   SHERIFF PASSPORT ASSISTANCE
   COMPLETE FRONTEND + GA4 ANALYTICS
========================================== */

const $ = id => document.getElementById(id);

const db =
  window.supabase &&
  window.SUPABASE_URL &&
  window.SUPABASE_PUBLISHABLE_KEY
    ? window.supabase.createClient(
        window.SUPABASE_URL,
        window.SUPABASE_PUBLISHABLE_KEY
      )
    : null;

let currentUser = null;
let currentMode = "login";
let selectedService = "";
let isAdmin = false;
let isSubmittingRequest = false;

/* ==========================================
   BASIC HELPERS
========================================== */

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function feedback(element, message, isError = false) {
  if (!element) return;

  element.textContent = message;
  element.style.color = isError ? "#c0392b" : "#18845b";
}

function openModal(modal) {
  if (!modal) {
    console.error("Modal element not found.");
    return;
  }

  modal.style.display = "flex";
  modal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeModal(modal) {
  if (!modal) return;

  modal.style.display = "none";
  modal.setAttribute("aria-hidden", "true");

  const anotherModalOpen = [
    $("serviceModal"),
    $("authModal"),
    $("requestModal")
  ].some(item =>
    item &&
    item !== modal &&
    item.style.display === "flex"
  );

  if (!anotherModalOpen) {
    document.body.style.overflow =
      $("portalOverlay")?.style.display === "flex"
        ? "hidden"
        : "";
  }
}

function showConfigError() {
  alert(
    "Supabase configuration is missing. Please check supabase-config.js."
  );
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function setButtonLoading(button, loading, normalText) {
  if (!button) return;

  button.disabled = loading;
  button.textContent = loading ? "Please wait..." : normalText;
}

/* ==========================================
   GOOGLE ANALYTICS 4 EVENT TRACKING
========================================== */

function trackGAEvent(eventName, parameters = {}) {
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, parameters);
  }
}

/* ==========================================
   INITIAL PAGE SETUP
========================================== */

document.addEventListener("DOMContentLoaded", async () => {
  if ($("year")) {
    $("year").textContent = new Date().getFullYear();
  }

  document.querySelectorAll(".modal-backdrop").forEach(modal => {
    modal.style.display = "none";
    modal.setAttribute("aria-hidden", "true");
  });

  if ($("portalOverlay")) {
    $("portalOverlay").style.display = "none";
    $("portalOverlay").setAttribute("aria-hidden", "true");
  }

  setupNavigation();
  setupServiceCards();
  setupServiceFilters();
  setupModals();
  setupAuthentication();
  setupCustomerPortal();
  setupRequestForm();
  setupAdminControls();

  if (!db) {
    console.error("Supabase configuration not found.");
    return;
  }

  try {
    const {
      data: { session },
      error
    } = await db.auth.getSession();

    if (error) throw error;

    if (session?.user) {
      await handleUserLogin(session.user);
    }

    db.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        setTimeout(() => handleUserLogin(session.user), 0);
      }

      if (event === "SIGNED_OUT") {
        currentUser = null;
        isAdmin = false;
        closePortal();
      }
    });

  } catch (error) {
    console.error("Authentication initialization:", error);
  }
});

/* ==========================================
   NAVIGATION
========================================== */

function setupNavigation() {
  const menuButton = $("mobileMenu");
  const navigation = $("mainNav");

  menuButton?.addEventListener("click", () => {
    navigation?.classList.toggle("active");
    navigation?.classList.toggle("open");

    const expanded =
      navigation?.classList.contains("open") ||
      navigation?.classList.contains("active");

    menuButton.setAttribute(
      "aria-expanded",
      String(Boolean(expanded))
    );
  });

  document.querySelectorAll("#mainNav a").forEach(link => {
    link.addEventListener("click", () => {
      navigation?.classList.remove("active", "open");
      menuButton?.setAttribute("aria-expanded", "false");
    });
  });
}

/* ==========================================
   SERVICE FILTERS
========================================== */

function setupServiceFilters() {
  const filters = document.querySelectorAll("[data-filter]");
  const cards = document.querySelectorAll(".service-card");

  filters.forEach(button => {
    button.addEventListener("click", () => {
      const category = button.dataset.filter;

      filters.forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");

      cards.forEach(card => {
        const visible =
          category === "all" ||
          card.dataset.category === category;

        card.style.display = visible ? "" : "none";
      });
    });
  });
}

/* ==========================================
   SERVICE DETAILS + GA4 TRACKING
========================================== */

function setupServiceCards() {
  document.querySelectorAll(".service-card").forEach(card => {
    card.addEventListener("click", () => {
      selectedService = card.dataset.service || "";

      // GA4: Track service selection
      trackGAEvent("select_service", {
        service_name: selectedService
      });

      if ($("modalIcon")) {
        $("modalIcon").textContent = card.dataset.icon || "✦";
      }

      if ($("modalTitle")) {
        $("modalTitle").textContent = selectedService;
      }

      if ($("modalDescription")) {
        $("modalDescription").textContent =
          card.dataset.description || "";
      }

      if ($("modalPrepare")) {
        $("modalPrepare").textContent =
          card.dataset.prepare || "";
      }

      openModal($("serviceModal"));
    });
  });

  $("modalApply")?.addEventListener("click", () => {

    // GA4: Track service application click
    trackGAEvent("click_apply_service", {
      service_name: selectedService
    });

    closeModal($("serviceModal"));

    if (currentUser) {
      openRequestForm(selectedService);
    } else {
      openAuth("login");
    }
  });
}

/* ==========================================
   MODAL CONTROLS
========================================== */

function setupModals() {

  document.querySelectorAll("[data-close-modal]").forEach(button => {
    button.addEventListener("click", () => {
      closeModal(button.closest(".modal-backdrop"));
    });
  });

  document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
    backdrop.addEventListener("click", event => {
      if (event.target === backdrop) {
        closeModal(backdrop);
      }
    });
  });

  document.querySelectorAll(
    "[data-open-auth], [data-open-admin-auth]"
  ).forEach(button => {

    button.addEventListener("click", () => {

      if (button.hasAttribute("data-open-admin-auth")) {
        openAuth("login");
        return;
      }

      openAuth(button.dataset.openAuth || "login");

    });

  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") {
      document.querySelectorAll(".modal-backdrop").forEach(modal => {
        if (modal.style.display === "flex") {
          closeModal(modal);
        }
      });
    }
  });

}

/* ==========================================
   AUTHENTICATION MODAL
========================================== */

function openAuth(mode = "login") {
  if (!$("authModal")) {
    console.error("Authentication modal not found.");
    return;
  }

  setAuthMode(mode);
  openModal($("authModal"));
}

function setAuthMode(mode) {
  currentMode = mode === "signup" ? "signup" : "login";

  const signup = currentMode === "signup";

  if ($("authTitle")) {
    $("authTitle").textContent = signup
      ? "Create your account."
      : "Welcome back.";
  }

  if ($("authIntro")) {
    $("authIntro").textContent = signup
      ? "Create an account to submit and track your requests."
      : "Sign in to submit and track your assistance requests.";
  }

  if ($("authSubmit")) {
    $("authSubmit").innerHTML = signup
      ? 'Create account <span>↗</span>'
      : 'Sign in <span>↗</span>';
  }

  if ($("authNameWrap")) {
    $("authNameWrap").classList.toggle("hidden", !signup);
  }

  if ($("authName")) {
    $("authName").required = signup;
  }

  document.querySelectorAll("[data-auth-mode]").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.authMode === currentMode
    );
  });

  if ($("authFeedback")) {
    $("authFeedback").textContent = "";
  }
}

/* ==========================================
   LOGIN / SIGNUP
========================================== */

function setupAuthentication() {

  document.querySelectorAll("[data-auth-mode]").forEach(button => {
    button.addEventListener("click", () => {
      setAuthMode(button.dataset.authMode);
    });
  });

  $("authForm")?.addEventListener("submit", async event => {

    event.preventDefault();

    if (!db) {
      showConfigError();
      return;
    }

    const name = $("authName")?.value.trim() || "";
    const email = $("authEmail")?.value.trim() || "";
    const password = $("authPassword")?.value || "";
    const submit = $("authSubmit");

    if (!email || !password) {
      feedback(
        $("authFeedback"),
        "Please enter your email and password.",
        true
      );
      return;
    }

    if (currentMode === "signup" && !name) {
      feedback(
        $("authFeedback"),
        "Please enter your name.",
        true
      );
      return;
    }

    setButtonLoading(
      submit,
      true,
      currentMode === "signup" ? "Create account" : "Sign in"
    );

    feedback($("authFeedback"), "Please wait...");

    try {

      if (currentMode === "signup") {

        const { data, error } = await db.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: name
            }
          }
        });

        if (error) throw error;

        if (data.session && data.user) {
          await handleUserLogin(data.user);
          closeModal($("authModal"));
        } else {
          feedback(
            $("authFeedback"),
            "Account created. Please verify your email, then sign in."
          );
        }

      } else {

        const { data, error } = await db.auth.signInWithPassword({
          email,
          password
        });

        if (error) throw error;

        await handleUserLogin(data.user);
        closeModal($("authModal"));

      }

    } catch (error) {

      console.error("Authentication error:", error);

      feedback(
        $("authFeedback"),
        error.message || "Authentication failed.",
        true
      );

    } finally {

      setButtonLoading(
        submit,
        false,
        currentMode === "signup" ? "Create account" : "Sign in"
      );

      if (submit) {
        submit.innerHTML = currentMode === "signup"
          ? 'Create account <span>↗</span>'
          : 'Sign in <span>↗</span>';
      }

    }

  });

}

/* ==========================================
   USER LOGIN / ADMIN CHECK
========================================== */

async function handleUserLogin(user) {

  if (!user || !db) return;

  currentUser = user;

  const displayName =
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "Customer";

  if ($("portalUserName")) {
    $("portalUserName").textContent = displayName;
  }

  if ($("userAvatar")) {
    $("userAvatar").textContent =
      displayName.charAt(0).toUpperCase();
  }

  isAdmin = false;

  try {

    const { data, error } = await db
      .from("spa_admins")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) throw error;

    isAdmin = Boolean(data);

  } catch (error) {

    console.warn("Admin check:", error.message);

  }

  if ($("portalUserRole")) {
    $("portalUserRole").textContent = isAdmin
      ? "Administrator"
      : "Customer account";
  }

  $("adminSideLink")?.classList.toggle("hidden", !isAdmin);

  openPortal();

  if (isAdmin) {
    showPortalView("admin");
    await loadAdminRequests();
  } else {
    showPortalView("requests");
    await loadCustomerRequests();
  }

}

/* ==========================================
   CUSTOMER / ADMIN PORTAL
========================================== */

function openPortal() {

  const portal = $("portalOverlay");

  if (!portal) return;

  portal.style.display = "flex";
  portal.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";

}

function closePortal() {

  const portal = $("portalOverlay");

  if (!portal) return;

  portal.style.display = "none";
  portal.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";

}

function showPortalView(view) {

  const admin = view === "admin" && isAdmin;

  $("customerView")?.classList.toggle("hidden", admin);
  $("adminView")?.classList.toggle("hidden", !admin);

  if ($("portalHeading")) {
    $("portalHeading").textContent = admin
      ? "Admin overview"
      : "My requests";
  }

  document.querySelectorAll("[data-portal-view]").forEach(button => {

    button.classList.toggle(
      "active",
      button.dataset.portalView ===
        (admin ? "admin" : "requests")
    );

  });

}

/* ==========================================
   PORTAL CONTROLS
========================================== */

function setupCustomerPortal() {

  $("closePortal")?.addEventListener("click", closePortal);

  $("logoutBtn")?.addEventListener("click", async () => {

    if (!db) return;

    const { error } = await db.auth.signOut();

    if (error) {
      alert(error.message);
      return;
    }

    currentUser = null;
    isAdmin = false;
    closePortal();

  });

  document.querySelectorAll("[data-portal-view]").forEach(button => {

    button.addEventListener("click", async () => {

      const view = button.dataset.portalView;

      if (view === "admin" && !isAdmin) return;

      showPortalView(view);

      if (view === "admin") {
        await loadAdminRequests();
      } else {
        await loadCustomerRequests();
      }

    });

  });

  $("newRequestBtn")?.addEventListener("click", () => {
    openRequestForm("");
  });

}

/* ==========================================
   REQUEST FORM
========================================== */

function openRequestForm(service = "") {

  if (!currentUser) {
    openAuth("login");
    return;
  }

  const form = $("requestForm");

  if (!form) {
    console.error("Request form not found in index.html");
    alert("Request form is currently unavailable.");
    return;
  }

  form.reset();

  if ($("requestService") && service) {
    $("requestService").value = service;
  }

  feedback($("requestFeedback"), "");

  openModal($("requestModal"));

}

function setupRequestForm() {

  $("requestForm")?.addEventListener("submit", async event => {

    event.preventDefault();

    if (isSubmittingRequest) return;

    if (!db || !currentUser) {
      showConfigError();
      return;
    }

    const service = $("requestService")?.value.trim() || "";
    const city = $("requestCity")?.value.trim() || "";

    const description =
      $("requestDescription")?.value.trim() || "";

    const submit = $("requestSubmit");

    if (!service || !city) {
      feedback(
        $("requestFeedback"),
        "Please select a service and enter your city.",
        true
      );
      return;
    }

    isSubmittingRequest = true;

    setButtonLoading(submit, true, "Submit request");

    feedback(
      $("requestFeedback"),
      "Submitting your request..."
    );

    try {

      const { data: request, error } = await db
        .from("spa_requests")
        .insert({
          user_id: currentUser.id,
          service,
          city,
          description,
          status: "pending"
        })
        .select()
        .single();

      if (error) throw error;

      // GA4: Track successful request submission.
      // Do not send customer details or request contents.
      trackGAEvent("submit_assistance_request", {
        service_name: service
      });

      let emailSent = false;

      try {

        const emailResult = await db.functions.invoke(
          "resend-email",
          {
            body: {
              subject: "New Passport Assistance Request",
              html: `
                <h2>New Customer Request</h2>
                <p><b>Request ID:</b> ${escapeHtml(request.id)}</p>
                <p><b>Service:</b> ${escapeHtml(service)}</p>
                <p><b>City:</b> ${escapeHtml(city)}</p>
                <p><b>Status:</b> Pending</p>
                <p>Please sign in to the admin dashboard to review this request.</p>
              `
            }
          }
        );

        if (!emailResult.error) {
          emailSent = true;
        } else {
          console.error(
            "Email notification:",
            emailResult.error
          );
        }

      } catch (emailError) {

        console.error("Email notification:", emailError);

      }

      closeModal($("requestModal"));

      await loadCustomerRequests();

      if (emailSent) {
        alert(
          "Your request has been submitted successfully!"
        );
      } else {
        alert(
          "Your request was saved successfully. Email notification could not be sent."
        );
      }

    } catch (error) {

      console.error("Request submission:", error);

      feedback(
        $("requestFeedback"),
        error.message || "Unable to submit your request.",
        true
      );

    } finally {

      isSubmittingRequest = false;

      setButtonLoading(
        submit,
        false,
        "Submit request"
      );

    }

  });

}

/* ==========================================
   CUSTOMER REQUEST LIST
========================================== */

async function loadCustomerRequests() {

  if (!db || !currentUser) return;

  const container = $("customerRequests");

  if (!container) return;

  container.innerHTML =
    '<div class="empty-state">Loading your requests...</div>';

  try {

    const { data, error } = await db
      .from("spa_requests")
      .select("*")
      .eq("user_id", currentUser.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    if (!data || data.length === 0) {

      container.innerHTML = `
        <div class="empty-state">
          <h3>No requests yet</h3>
          <p>Start by submitting your first assistance request.</p>
        </div>
      `;

      return;
    }

    container.innerHTML = data.map(request => `
      <div class="request-card">
        <div>
          <span class="request-date">
            ${formatDate(request.created_at)}
          </span>

          <h3>${escapeHtml(request.service)}</h3>

          <p>${escapeHtml(request.city)}</p>

          <p>
            ${escapeHtml(
              request.description ||
              "No additional details provided."
            )}
          </p>

          <small>
            Request ID: ${escapeHtml(request.id)}
          </small>
        </div>

        <span class="request-status ${escapeHtml(request.status)}">
          ${escapeHtml(request.status)}
        </span>
      </div>
    `).join("");

  } catch (error) {

    console.error("Customer requests:", error);

    container.innerHTML = `
      <div class="empty-state">
        Unable to load requests:
        ${escapeHtml(error.message)}
      </div>
    `;

  }

}

/* ==========================================
   ADMIN CONTROLS
========================================== */

function setupAdminControls() {

  $("refreshAdmin")?.addEventListener("click", () => {
    loadAdminRequests();
  });

}

/* ==========================================
   ADMIN REQUEST LIST
========================================== */

async function loadAdminRequests() {

  if (!db || !currentUser || !isAdmin) return;

  const table = $("adminRequests");

  if (!table) return;

  table.innerHTML =
    '<tr><td colspan="6">Loading requests...</td></tr>';

  try {

    const { data, error } = await db
      .from("spa_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) throw error;

    const requests = data || [];

    if ($("adminTotal")) {
      $("adminTotal").textContent = requests.length;
    }

    if ($("adminPending")) {
      $("adminPending").textContent =
        requests.filter(r => r.status === "pending").length;
    }

    if ($("adminProgress")) {
      $("adminProgress").textContent =
        requests.filter(r => r.status === "in_progress").length;
    }

    if ($("adminCompleted")) {
      $("adminCompleted").textContent =
        requests.filter(r => r.status === "completed").length;
    }

    if (!requests.length) {

      table.innerHTML =
        '<tr><td colspan="6">No customer requests found.</td></tr>';

      return;
    }

    table.innerHTML = requests.map(request => `
      <tr>
        <td>${escapeHtml(request.user_id)}</td>

        <td>
          <b>${escapeHtml(request.service)}</b>
          <br>
          <small>
            ${escapeHtml(request.description || "")}
          </small>
        </td>

        <td>${escapeHtml(request.city)}</td>

        <td>${formatDate(request.created_at)}</td>

        <td>
          <span class="request-status ${escapeHtml(request.status)}">
            ${escapeHtml(request.status)}
          </span>
        </td>

        <td>
          <select
            class="admin-status-select"
            data-request-id="${escapeHtml(request.id)}"
          >
            <option value="pending"
              ${request.status === "pending" ? "selected" : ""}>
              Pending
            </option>

            <option value="in_progress"
              ${request.status === "in_progress" ? "selected" : ""}>
              In Progress
            </option>

            <option value="completed"
              ${request.status === "completed" ? "selected" : ""}>
              Completed
            </option>

            <option value="rejected"
              ${request.status === "rejected" ? "selected" : ""}>
              Rejected
            </option>
          </select>
        </td>
      </tr>
    `).join("");

    table.querySelectorAll("[data-request-id]").forEach(select => {

      select.addEventListener("change", async () => {

        await updateRequestStatus(
          select.dataset.requestId,
          select.value
        );

      });

    });

  } catch (error) {

    console.error("Admin requests:", error);

    table.innerHTML = `
      <tr>
        <td colspan="6">
          ${escapeHtml(error.message)}
        </td>
      </tr>
    `;

  }

}

/* ==========================================
   UPDATE REQUEST STATUS
========================================== */

async function updateRequestStatus(requestId, status) {

  if (!db || !isAdmin) return;

  const allowedStatuses = [
    "pending",
    "in_progress",
    "completed",
    "rejected"
  ];

  if (!allowedStatuses.includes(status)) {
    alert("Invalid request status.");
    return;
  }

  try {

    const { error } = await db
      .from("spa_requests")
      .update({ status })
      .eq("id", requestId);

    if (error) throw error;

    alert("Request status updated successfully.");

    await loadAdminRequests();

  } catch (error) {

    console.error("Status update:", error);

    alert(
      "Unable to update status: " + error.message
    );

    await loadAdminRequests();

  }

}

/* ==========================================
   END APPLICATION
========================================== */
