// Sign-out button in the top bar, and a sidebar that scrolls on short screens.
(() => {
  document.querySelector("#sidebar").style.overflowY = "auto";
  const button = document.createElement("button");
  button.type = "button";
  button.title = "Sign out";
  button.setAttribute("aria-label", "Sign out");
  // Plain words: some phones have no glyph for the power symbol.
  button.textContent = "Sign out";
  button.style.cssText = "border:0;background:transparent;color:inherit;font-size:13px;font-weight:700;padding:8px 0;cursor:pointer";
  button.onclick = () => document.querySelector("#logout").click();
  document.querySelector(".top-actions").appendChild(button);
})();

// Load lesson tabs and the AI chat.
document.body.appendChild(Object.assign(document.createElement("script"), { src: "/lessons.js" }));

// Load the homepage and sign-in tabs.
document.body.appendChild(Object.assign(document.createElement("script"), { src: "/welcome.js" }));

// If the server has lost this account, sign out and explain.
(() => {
  const realFetch = window.fetch.bind(window);
  let handled = false;
  window.fetch = async (...args) => {
    const response = await realFetch(...args);
    if (response.status === 401 && !handled) {
      const data = await response.clone().json().catch(() => ({}));
      if (/account is unavailable/i.test(data.error || "")) {
        handled = true;
        alert("The server restarted and your account was erased. Please create your account again.");
        localStorage.clear();
        location.reload();
      }
    }
    return response;
  };
  // Check a saved login as soon as the page opens.
  for (let i = 0; i < localStorage.length; i++) {
    const value = localStorage.getItem(localStorage.key(i)) || "";
    if (value.split(".").length === 3) window.fetch("/api/lessons", { headers: { Authorization: "Bearer " + value } }).catch(() => {});
  }
})();
