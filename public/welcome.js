// Public homepage, plus Student and Teacher/Lecturer tabs on the sign-in page.
(() => {
  const $q = s => document.querySelector(s);
  const make = (tag, text, css, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (css) e.style.cssText = css; if (cls) e.className = cls; return e; };
  const auth = $q("#authView"), form = $q("#authForm"), role = form.querySelector("[name=role]");
  if (!["localhost", "127.0.0.1"].includes(location.hostname)) $q(".demo-note")?.remove();

  // Show only the fields for the chosen account type. Hidden inputs are disabled,
  // so a hidden "required" field cannot block sign-in.
  const sync = () => {
    const creating = !$q("#nameField").classList.contains("hidden");
    for (const [id, type] of [["#studentFields", "student"], ["#lecturerFields", "lecturer"]]) {
      const box = $q(id); if (!box) continue;
      const on = creating && role.value === type;
      box.classList.toggle("hidden", !on);
      box.querySelectorAll("input,select").forEach(x => x.disabled = !on);
    }
  };

  // Account type tabs
  const tabs = make("div", "", "display:flex;gap:8px;margin:12px 0");
  const types = [["student", "Student"], ["lecturer", "Teacher / Lecturer"]];
  const select = value => {
    role.value = value;
    types.forEach(([v], i) => tabs.children[i].className = "btn " + (v === value ? "primary" : "secondary"));
    $q("#authSub").textContent = value === "student" ? "Student access: courses, lessons and assignments." : "Teacher and lecturer access: manage courses and students.";
    sync();
  };
  types.forEach(([v, label]) => { const b = make("button", label, "flex:1"); b.type = "button"; b.onclick = () => select(v); tabs.appendChild(b); });
  form.before(tabs);
  $q("#roleField").style.display = "none";
  $q("#switchAuth").addEventListener("click", () => setTimeout(() => select(role.value)));
  select("student");

  // Homepage, shown to visitors who are not signed in
  if (localStorage.length && typeof token !== "undefined" && token) return;
  const home = make("section", "", "max-width:720px;margin:0 auto;padding:32px 20px;text-align:center");
  const logo = make("img", "", "width:80px;border-radius:18px"); logo.src = "/edusphere-icon.png"; logo.alt = "EduSphere logo";
  const open = signup => {
    home.remove(); auth.classList.remove("hidden");
    const creating = !$q("#nameField").classList.contains("hidden");
    if (creating !== signup) $q("#switchAuth").click();
  };
  const button = (label, cls, signup) => { const b = make("button", label, "margin:6px", "btn " + cls); b.type = "button"; b.onclick = () => open(signup); return b; };
  home.append(logo,
    make("h1", "Your Education. Your Future. Your World."),
    make("p", "Discover a smarter way to learn, study, collaborate and achieve your academic goals. Access learning materials, complete assignments, develop projects and connect with educators from anywhere in the world."),
    button("Get Started", "primary", true), button("Log in", "secondary", false),
    make("h2", "Who it is for", "margin-top:32px"));
  [["Secondary school", "Lessons, homework and tests."], ["University and college", "Courses, assignments and project work."], ["Independent learners", "Study at your own pace."]].forEach(([title, text]) => {
    const card = make("div", "", "margin:12px 0", "panel"); card.append(make("h3", title), make("p", text)); home.appendChild(card);
  });
  auth.classList.add("hidden"); document.body.prepend(home);
})();
