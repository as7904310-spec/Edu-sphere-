// Sign-out button in the top bar, and a sidebar that scrolls on short screens.
(() => {
  document.querySelector("#sidebar").style.overflowY = "auto";
  const button = document.createElement("button");
  button.type = "button";
  button.title = "Sign out";
  button.setAttribute("aria-label", "Sign out");
  button.textContent = "\u23FB";
  button.style.cssText = "border:0;background:transparent;color:inherit;font-size:22px;padding:8px;cursor:pointer";
  button.onclick = () => document.querySelector("#logout").click();
  document.querySelector(".top-actions").appendChild(button);
})();

// Load lesson tabs and the AI chat.
document.body.appendChild(Object.assign(document.createElement("script"), { src: "/lessons.js" }));

// Load the homepage and sign-in tabs.
document.body.appendChild(Object.assign(document.createElement("script"), { src: "/welcome.js" }));
