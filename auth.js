const loginScreen = document.getElementById("loginScreen");
const appScreen = document.getElementById("appScreen");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const userEmailLabel = document.getElementById("userEmailLabel");

function cleanQueryStringIfNeeded() {
  if (window.location.search && window.location.search.includes("?")) {
    const cleanUrl = window.location.pathname + window.location.hash;
    window.history.replaceState({}, document.title, cleanUrl);
  }
}

function showLogin() {
  if (typeof resetKaryawanState === "function") {
    resetKaryawanState();
  }
  if (appScreen) {
    appScreen.classList.add("hidden");
    appScreen.classList.remove("md:flex");
  }
  if (loginScreen) {
    loginScreen.classList.remove("hidden");
  }
}

async function showApp(session) {
  if (loginScreen) loginScreen.classList.add("hidden");
  if (appScreen) {
    appScreen.classList.remove("hidden");
    appScreen.classList.add("md:flex");
  }
  if (userEmailLabel) {
    userEmailLabel.textContent = session?.user?.email || "-";
  }
  if (typeof loadKaryawan === "function") {
    await loadKaryawan();
  }
}

async function handleLoginSubmit(e) {
  if (e) {
    e.preventDefault();
    e.stopPropagation();
  }
  cleanQueryStringIfNeeded();

  if (loginError) loginError.classList.add("hidden");

  const emailEl = document.getElementById("loginEmail");
  const passwordEl = document.getElementById("loginPassword");
  const btnLogin = document.getElementById("btnLogin");

  const email = (emailEl?.value || "").trim();
  const password = passwordEl?.value || "";

  if (!email || !password) {
    if (loginError) {
      loginError.textContent = "Email dan password wajib diisi.";
      loginError.classList.remove("hidden");
    }
    return;
  }

  if (btnLogin) {
    btnLogin.disabled = true;
    btnLogin.textContent = "Memproses...";
  }

  try {
    if (!window.supabaseClient?.auth) {
      throw new Error("Klien Supabase belum siap.");
    }

    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });

    if (error) {
      if (loginError) {
        loginError.textContent = "Login gagal: " + error.message;
        loginError.classList.remove("hidden");
      }
      return;
    }

    if (data?.session) {
      await showApp(data.session);
      if (typeof switchMenu === "function") {
        await switchMenu("rekap");
      }
    } else if (loginError) {
      loginError.textContent = "Login berhasil, tetapi sesi tidak terbentuk.";
      loginError.classList.remove("hidden");
    }
  } catch (err) {
    if (loginError) {
      loginError.textContent = "Terjadi kesalahan koneksi: " + (err?.message || err);
      loginError.classList.remove("hidden");
    }
  } finally {
    if (btnLogin) {
      btnLogin.disabled = false;
      btnLogin.textContent = "Masuk";
    }
  }
}

async function handleLogoutClick() {
  if (window.supabaseClient?.auth) {
    await supabaseClient.auth.signOut();
  }
  showLogin();
}

function initAuthGuard() {
  cleanQueryStringIfNeeded();

  if (loginForm && !loginForm.dataset.authBound) {
    loginForm.dataset.authBound = "1";
    loginForm.addEventListener("submit", handleLoginSubmit);
  }

  if (!window.supabaseClient?.auth) return;

  supabaseClient.auth.getSession().then(({ data }) => {
    if (data?.session) {
      showApp(data.session);
    } else {
      showLogin();
    }
  });

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    if (session) {
      showApp(session);
    } else {
      showLogin();
    }
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAuthGuard);
} else {
  initAuthGuard();
}
