const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let token=localStorage.getItem("edu_token"), user=JSON.parse(localStorage.getItem("edu_user")||"null"), signup=false, currentPage="overview", dashboard={}, inboxPoll=null;
const api=async(url,opts={})=>{
  const headers={...(opts.headers||{}),...(token?{Authorization:"Bearer "+token}:{})};
  if(opts.body && !(opts.body instanceof FormData))headers["Content-Type"]="application/json";
  const r=await fetch("/api"+url,{...opts,headers});
  const data=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(data.error||"Something went wrong.");
  return data;
};
function toast(msg){const t=$("#toast");t.textContent=msg;t.classList.add("show");setTimeout(()=>t.classList.remove("show"),2800)}
function esc(s=""){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function showAuth(){ $("#authView").classList.remove("hidden");$("#appView").classList.add("hidden"); }
function saveSession(d){token=d.token;user=d.user;localStorage.setItem("edu_token",token);localStorage.setItem("edu_user",JSON.stringify(user));showApp();loadPage("overview")}
// Google Identity Services – credential (ID token) is verified server-side only.
// Never trust the token on the client; the server checks signature, audience, issuer and email_verified.
async function setupGoogle(){
  try{
    const cfg=await fetch("/api/config").then(r=>r.json());
    if(!cfg.googleClientId){
      $("#googleSignIn").title="Google sign-in requires GOOGLE_CLIENT_ID configuration";
      $("#googleSignIn").disabled=true;
      return;
    }
    const wait=()=>{
      if(!window.google?.accounts?.id) return setTimeout(wait,250);
      google.accounts.id.initialize({
        client_id:cfg.googleClientId,
        auto_select:false,
        cancel_on_tap_outside:true,
        callback:async response=>{
          if(!response?.credential){toast("Google sign-in was cancelled or failed.");return;}
          try{
            const d=await api("/auth/google",{method:"POST",body:JSON.stringify({credential:response.credential})});
            saveSession(d);
          }catch(e){toast(e.message);}
        }
      });
      google.accounts.id.renderButton($("#googleButton"),{
        theme:"outline",size:"large",shape:"pill",text:"continue_with",
        width:Math.min(340,$("#googleButton").clientWidth||300)
      });
    };
    wait();
  }catch(e){console.warn("Google sign-in setup unavailable",e);}
}
$("#forgotPassword").onclick=async()=>{const email=prompt("Enter the email address on your EduSphere account:");if(!email)return;try{const r=await api("/auth/forgot-password",{method:"POST",body:JSON.stringify({email})});toast(r.message)}catch(e){toast(e.message)}};
$("#googleSignIn").onclick=()=>{if(!window.google?.accounts?.id){toast("Google sign-in is not configured yet. See the setup guide.");return;}google.accounts.id.prompt()};
async function handleResetLink(){const params=new URLSearchParams(location.search),reset=params.get("reset"),verify=params.get("verify");if(verify){try{const r=await fetch("/api/auth/verify-email",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:verify})}).then(async x=>{const d=await x.json();if(!x.ok)throw Error(d.error);return d});toast(r.message)}catch(e){toast(e.message)}history.replaceState({},"",location.pathname);return}if(!reset)return;const password=prompt("Enter a new password (at least 10 characters):");if(password){try{const r=await fetch("/api/auth/reset-password",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:reset,password})}).then(async x=>{const d=await x.json();if(!x.ok)throw Error(d.error);return d});toast(r.message)}catch(e){toast(e.message)}}history.replaceState({},"",location.pathname)}
function showApp(){ $("#authView").classList.add("hidden");$("#appView").classList.remove("hidden");$("#userName").textContent=user.name;$("#userRole").textContent=user.role+" account";$("#avatar").textContent=user.name.split(" ").map(x=>x[0]).slice(0,2).join("").toUpperCase();$("#today").textContent=new Intl.DateTimeFormat("en",{weekday:"short",month:"short",day:"numeric"}).format(new Date());}
function updateRoleFields(){
  const role = ($("#roleSelect")?.value) || "student";
  const isStudent = role === "student";
  $("#studentFields")?.classList.toggle("hidden", !signup || !isStudent);
  $("#lecturerFields")?.classList.toggle("hidden", !signup || isStudent);
  // department required only for lecturer
  const lectDept = $("#lecturerDept");
  if (lectDept) lectDept.required = signup && !isStudent;
  const studDept = $("#studentDept");
  if (studDept) studDept.required = false;
}
function authMode(){
  $("#authTitle").textContent = signup ? "Create your account" : "Welcome back";
  $("#authSub").textContent = signup
    ? "Join as a student or lecturer — choose the option that fits you."
    : "Sign in to continue your learning journey.";
  $("#nameField,#roleField").classList.toggle("hidden", !signup);
  updateRoleFields();
  $("#authSubmit").innerHTML = signup ? 'Create account <span>→</span>' : 'Sign in <span>→</span>';
  $("#switchText").textContent = signup ? "Already have an account?" : "New to EduSphere?";
  $("#switchAuth").textContent = signup ? "Sign in" : "Create an account";
  // password autocomplete hint
  const pw = document.querySelector('input[name="password"]');
  if (pw) pw.autocomplete = signup ? "new-password" : "current-password";
}
document.getElementById("roleSelect")?.addEventListener("change", updateRoleFields);
$("#switchAuth").onclick=()=>{signup=!signup;authMode()};
$("#authForm").onsubmit=async e=>{
  e.preventDefault();
  const f = new FormData(e.target);
  const body = Object.fromEntries(f.entries());
  // Clean empty optional fields
  Object.keys(body).forEach(k => { if (body[k] === "") delete body[k]; });
  if (signup) {
    if (!body.name || body.name.trim().length < 2) { toast("Please enter your full name."); return; }
    if (body.role === "lecturer" && !body.department) { toast("Department is required for lecturer accounts."); return; }
  }
  try {
    const d = await api("/auth/" + (signup ? "register" : "login"), { method: "POST", body: JSON.stringify(body) });
    token = d.token; user = d.user;
    localStorage.setItem("edu_token", token);
    localStorage.setItem("edu_user", JSON.stringify(user));
    showApp(); loadPage("overview");
    if (d.verification_required) toast("Check your email to verify your account.");
  } catch (err) { toast(err.message); }
};
$("#logout").onclick=()=>{
  token=null;user=null;
  localStorage.removeItem("edu_token");
  localStorage.removeItem("edu_user");
  // Clear Google One Tap / auto-select state when possible
  try{ if(window.google?.accounts?.id) google.accounts.id.disableAutoSelect(); }catch(_){}
  showAuth();
};
$("#themeToggle").onclick=()=>document.body.classList.toggle("dark");
$("#menuToggle").onclick=()=>$("#sidebar").classList.toggle("open");
$("#nav").onclick=e=>{const b=e.target.closest("[data-page]");if(b)loadPage(b.dataset.page)};
function head(title,desc,action=""){return `<div class="page-head"><div><h1>${title}</h1><p>${desc}</p></div>${action}</div>`}
function stat(label,value,icon,note="Updated just now"){return `<div class="stat"><div class="stat-top">${label}<span class="stat-icon">${icon}</span></div><strong>${value}</strong><small>${note}</small></div>`}
function empty(msg){return `<div class="empty">${msg}</div>`}
function btn(label,action,cls="secondary"){return `<button class="btn ${cls}" data-action="${action}">${label}</button>`}
async function loadPage(page){
 currentPage=page;if(inboxPoll){clearInterval(inboxPoll);inboxPoll=null;}if(page==="inbox")inboxPoll=setInterval(()=>{if(currentPage==="inbox")showInbox().catch(()=>{})},10000);$("#pageName").textContent=page.replace(/^\w/,c=>c.toUpperCase()).replace("ai","AI");$$(".nav-item[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===page));$("#sidebar").classList.remove("open");$("#content").innerHTML='<div class="loading">Loading your workspace…</div>';
 try{
  const render={overview:overview,courses:showCourses,library:showLibrary,assignments:showAssignments,projects:showProjects,quizzes:showQuizzes,exams:showExams,lessons:showLessons,inbox:showInbox,notifications:showNotifications,certificates:showCertificates,analytics:showAnalytics,assistant:showAssistant,community:showCommunity,calendar:showCalendar,profile:showProfile};
  if(user.role==="admin"&&page==="overview")await showAdmin();else await (render[page]||overview)();
 }catch(e){$("#content").innerHTML=empty(esc(e.message));}
}
async function overview(){
 dashboard=await api("/dashboard");const d=dashboard;
 const isStudent=user.role==="student";
 $("#content").innerHTML=head(`Good ${new Date().getHours()<12?"morning":new Date().getHours()<17?"afternoon":"evening"}, ${esc(user.name.split(" ")[0])} 👋`,"Here’s what’s happening in your learning space today.",btn("Explore courses","courses","primary"))+
 `<div class="grid">${stat(isStudent?"Enrolled courses":"Courses",d.courses.length,"▤")}${stat("Assignments",d.assignments.length,"☑")}${stat(isStudent?"My projects":"Students",isStudent?d.projects.length:d.stats.students,"◇")}${stat("Announcements",d.announcements.length,"◉")}</div>
 <div class="columns"><section class="panel"><div class="panel-head"><h3>${isStudent?"Your courses":"Managed courses"}</h3><button class="link-btn" data-action="courses">View all</button></div>${d.courses.length?d.courses.slice(0,5).map(c=>`<div class="course-row"><div class="course-icon">▤</div><div><b>${esc(c.title)}</b><small>${esc(c.code)} · ${esc(c.lecturer||"Course")}</small></div><span class="row-end pill">Active</span></div>`).join(""):empty("No courses yet. Explore and enrol in a course.")}</section>
 <section class="panel"><div class="panel-head"><h3>Upcoming assignments</h3><button class="link-btn" data-action="assignments">View all</button></div>${d.assignments.length?d.assignments.slice(0,5).map(a=>`<div class="list-row"><div class="course-icon">☑</div><div><b>${esc(a.title)}</b><small>${esc(a.course_title||"Course")} · Due ${esc((a.due_date||"").slice(0,10))}</small></div><span class="row-end pill ${a.submission_id?"green":"orange"}">${a.submission_id?"Submitted":"Pending"}</span></div>`).join(""):empty("No assignments available.")}</section></div>
 <section class="panel"><div class="panel-head"><h3>Latest announcements</h3><span class="subtle">Stay informed</span></div>${d.announcements.length?d.announcements.map(a=>`<div class="list-row"><div class="course-icon">◉</div><div><b>${esc(a.title)}</b><small>${esc(a.body)} · ${esc(a.author||"EduSphere")}</small></div></div>`).join(""):empty("No announcements yet.")}</section>`;
}
async function showAdmin(){
 const s=await api("/admin/stats"),users=await api("/admin/users");
 $("#content").innerHTML=head("Administrator overview","Monitor and manage your EduSphere community.",btn("Manage users","users","primary"))+
 `<div class="grid">${stat("Total users",s.users,"◎")}${stat("Students",s.students,"♙")}${stat("Lecturers",s.lecturers,"♧")}${stat("Courses",s.courses,"▤")}</div>
 <section class="panel"><div class="panel-head"><h3>User management</h3><span class="subtle">${users.length} accounts</span></div><div class="table-wrap"><table class="data-table"><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>${users.map(u=>`<tr><td><b>${esc(u.name)}</b></td><td>${esc(u.email)}</td><td>${esc(u.role)}</td><td><span class="pill ${u.active?"green":"orange"}">${u.active?"Active":"Suspended"}</span></td><td><button class="link-btn" data-user="${u.id}" data-active="${u.active?0:1}">${u.active?"Suspend":"Activate"}</button></td></tr>`).join("")}</tbody></table></div></section>`;
}
async function showCourses(){
 const courses=await api("/courses");
 const canCreate=["lecturer","admin"].includes(user.role);
 $("#content").innerHTML=head("Courses","Discover courses, access course spaces and manage learning.",canCreate?btn("+ Create course","create-course","primary"):"")+
 `<div class="item-grid">${courses.map(c=>`<article class="item-card"><span class="pill">${esc(c.code)}</span><h3>${esc(c.title)}</h3><p>${esc(c.description||"Build knowledge and strengthen your academic skills.")}</p><small class="subtle">Lecturer: ${esc(c.lecturer||"Not assigned")}</small><br>${user.role==="student"?btn("Enrol now","enrol:"+c.id):""}</article>`).join("")||empty("No courses published yet.")}</div>`;
}
async function showLibrary(){
 const q=encodeURIComponent($("#librarySearch")?.value||"");const items=await api("/materials?q="+q);
 $("#content").innerHTML=head("Digital library","Find lecture notes, textbooks and resources for your studies.",["lecturer","admin"].includes(user.role)?btn("+ Upload material","upload-material","primary"):"")+
 `<div class="toolbar"><input id="librarySearch" class="search" placeholder="Search books, notes and resources…" value="${esc(decodeURIComponent(q))}"><button class="btn secondary" data-action="search-library">Search</button></div><div class="item-grid">${items.map(m=>`<article class="item-card"><span class="pill">LEARNING RESOURCE</span><h3>${esc(m.title)}</h3><p>${esc(m.description||m.course_title||"Study material")}</p><small class="subtle">${esc(m.original_name||"Online resource")}</small><div style="display:flex;gap:8px;flex-wrap:wrap">${m.filename?btn("Download","download:"+m.id):""}${btn("Bookmark","bookmark:"+m.id)}</div></article>`).join("")||empty("No resources found. Try a different search.")}</div>`;
}
async function showAssignments(){
 const items=await api("/assignments");
 $("#content").innerHTML=head("Assignments","Keep track of coursework, submissions and lecturer feedback.",["lecturer","admin"].includes(user.role)?btn("+ Create assignment","create-assignment","primary"):"")+
 `<section class="panel"><div class="table-wrap"><table class="data-table"><thead><tr><th>Assignment</th><th>Course</th><th>Deadline</th><th>Status / Score</th><th>Action</th></tr></thead><tbody>${items.map(a=>`<tr><td><b>${esc(a.title)}</b><small>${esc(a.instructions||"")}</small></td><td>${esc(a.course_title||"—")}</td><td>${esc((a.due_date||"").replace("T"," ").slice(0,16))}</td><td><span class="pill ${a.submission_id?"green":"orange"}">${a.submission_id?(a.score==null?"Submitted":a.score+"/100"):"Pending"}</span>${a.feedback?`<small>${esc(a.feedback)}</small>`:""}</td><td>${user.role==="student"?btn(a.submission_id?"Resubmit":"Submit","submit:"+a.id):""}</td></tr>`).join("")||`<tr><td colspan="5">${empty("No assignments available.")}</td></tr>`}</tbody></table></div></section>`;
}
async function showProjects(){
 const items=await api("/projects"),stages=["Topic selection","Proposal development","Chapter One","Chapter Two","Chapter Three","Chapter Four","Chapter Five","Final submission"];
 $("#content").innerHTML=head("Projects & research","Plan your research journey and track every project milestone.",user.role==="student"?btn("+ New project","create-project","primary"):"")+
 `<div class="item-grid">${items.map(p=>`<article class="item-card"><span class="pill">${esc(p.stage)}</span><h3>${esc(p.title)}</h3><p>${esc(p.topic||"Research project workspace")}</p><div class="progress"><span style="width:${p.progress}%"></span></div><small class="subtle">${p.progress}% complete</small><div class="field"><label>Project stage</label><select data-stage="${p.id}">${stages.map(s=>`<option ${p.stage===s?"selected":""}>${s}</option>`).join("")}</select></div><button class="btn secondary" data-action="update-project:${p.id}">Save progress</button><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px"><button class="btn secondary" data-action="project-comments:${p.id}">Supervisor discussion</button>${["lecturer","admin"].includes(user.role)?`<button class="btn secondary" data-action="assign-supervisor:${p.id}">Assign supervisor</button>`:""}</div></article>`).join("")||empty("Start a project to organise your research.")}</div>`;
}
async function showQuizzes(){
 const items=await api("/quizzes");
 $("#content").innerHTML=head("Exams & quizzes","Test your understanding and practise with interactive assessments.",["lecturer","admin"].includes(user.role)?btn("+ Create quiz","create-quiz","primary"):"")+
 `<div class="item-grid">${items.map(q=>`<article class="item-card"><span class="pill">PRACTICE</span><h3>${esc(q.title)}</h3><p>Interactive assessment · Multiple choice</p>${user.role==="student"?btn("Start quiz","quiz:"+q.id):""}</article>`).join("")||empty("No quizzes published yet.")}</div>`;
}
async function showExams(){
 const exams=await api("/exams");
 const tools=["lecturer","admin"].includes(user.role)?btn("+ Create timed exam","create-exam","primary"):"";
 let marking="";if(user.role!=="student"){const rows=await api("/exams/marking");marking=`<section class="panel"><h3>Theory marking queue</h3>${rows.map(r=>`<div class="list-row"><div><b>${esc(r.exam)} · ${esc(r.student)}</b><small>Objective score: ${r.objective_score??"Theory-only"}% · Submitted ${new Date(r.submitted_at).toLocaleString()}</small></div><button class="btn secondary row-end" data-action="mark-theory:${r.attempt_id}">Grade theory</button></div>`).join("")||empty("No submitted exam attempts awaiting review.")}</section>`}
 $("#content").innerHTML=head("Timed examinations","Secure, timed assessments with automatic objective scoring and lecturer-reviewed theory answers.",tools)+`<div class="item-grid">${exams.map(x=>`<article class="item-card"><span class="pill">${x.duration_minutes} MINUTES</span><h3>${esc(x.title)}</h3><p>${esc(x.opens_at?"Opens "+x.opens_at:"Available now")}</p>${user.role==="student"?btn("Start examination","start-exam:"+x.id,"primary"):""}</article>`).join("")||empty("No timed exams have been published.")}</div>${marking}`;
}
async function showLessons(){const items=await api("/lessons");$("#content").innerHTML=head("Video learning centre","Watch recorded lectures and track your learning progress.",["lecturer","admin"].includes(user.role)?btn("+ Add lesson","create-lesson","primary"):"")+`<div class="item-grid">${items.map(x=>`<article class="item-card"><span class="pill">${x.completed?"COMPLETED":"VIDEO LESSON"}</span><h3>${esc(x.title)}</h3><p>${esc(x.description||x.course_title||"Recorded lesson")}</p><small class="subtle">${x.duration_minutes||0} minutes · ${esc(x.lecturer||"EduSphere")}</small><p><a href="${esc(x.video_url)}" target="_blank" rel="noopener">Open video lesson ↗</a></p>${user.role==="student"?`<button class="btn secondary" data-action="lesson-done:${x.id}:${x.completed?0:1}">${x.completed?"Mark incomplete":"Mark as completed"}</button>`:""}</article>`).join("")||empty("No video lessons have been added yet.")}</div>`}
async function showInbox(){const [users,messages]=await Promise.all([api("/users/directory"),api("/messages/inbox")]);$("#content").innerHTML=head("Messages","Send messages to classmates, lecturers and academic support.")+`<section class="panel"><form id="messageForm" class="form-grid"><div class="field"><label>Recipient</label><select name="recipient_id" required>${users.map(u=>`<option value="${u.id}">${esc(u.name)} · ${esc(u.role)}</option>`).join("")}</select></div><div class="field"><label>Message</label><textarea name="body" required></textarea></div><button class="btn primary">Send message</button></form></section><section class="panel"><h3>Inbox · refreshes while open</h3>${messages.map(m=>`<div class="list-row"><div><b>${esc(m.sender_name)}</b><small>${esc(m.body)} · ${new Date(m.created_at).toLocaleString()}</small></div><span class="pill ${m.read_at?"green":"orange"}">${m.read_at?"Read":"New"}</span></div>`).join("")||empty("Your inbox is empty.")}</section>`;$("#messageForm").onsubmit=async e=>{e.preventDefault();try{await api("/messages",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});toast("Message sent");showInbox()}catch(x){toast(x.message)}};}
async function showNotifications(){const items=await api("/notifications");$("#content").innerHTML=head("Notifications","Updates about assignments, messages, announcements and research.")+`<section class="panel">${items.map(n=>`<div class="list-row"><div><b>${esc(n.title)}</b><small>${esc(n.body)} · ${new Date(n.created_at).toLocaleString()}</small></div>${n.read_at?`<span class="pill green">Read</span>`:`<button class="link-btn row-end" data-action="read-notice:${n.id}">Mark read</button>`}</div>`).join("")||empty("You are all caught up.")}</section>`}
async function showCertificates(){const items=await api("/certificates");$("#content").innerHTML=head("Certificates","View and verify your academic achievements.",["lecturer","admin"].includes(user.role)?btn("+ Issue certificate","issue-certificate","primary"):"")+`<section class="panel">${items.map(c=>`<div class="list-row"><div><b>${esc(c.title)}</b><small>Certificate code: ${esc(c.certificate_code)} · Issued ${esc(c.issued_at)}</small></div><button class="link-btn row-end" data-action="copy-cert:${esc(c.certificate_code)}">Copy code</button></div>`).join("")||empty("No certificates have been issued to your account yet.")}</section>`}
async function showAnalytics(){const a=await api("/analytics");const student=user.role==="student";$("#content").innerHTML=head(student?"My learning analytics":"Platform analytics",student?"Track your own learning activity and achievements.":"A live snapshot of engagement, learning activity and outcomes.")+`<div class="grid">${student?stat("Completed lessons",a.lessons,"▶"):stat("Users",a.users,"◎")}${student?stat("Exam attempts",a.exam_attempts,"◷"):stat("Students",a.students,"♙")}${student?stat("Average exam score",(a.average_exam_score??0)+"%","✓"):stat("Courses",a.courses,"▤")}${student?stat("Assignments submitted",a.submissions,"☑"):stat("Video lessons",a.lessons,"▶")}${stat("Certificates",a.certificates,"♜")}</div>${student?"":`<section class="panel"><h3>Recent monthly registrations</h3>${(a.monthly_signups||[]).map(m=>`<div class="list-row"><b>${esc(m.month)}</b><span class="row-end">${m.count} new accounts</span></div>`).join("")||empty("Registration history will appear here.")}</section>`}`}
async function showAssistant(){
 $("#content").innerHTML=head("AI study assistant","A learning companion for explanations, revision and research planning.")+
 `<section class="panel"><div class="chat-box" id="chatBox"><div class="bubble">Hello ${esc(user.name.split(" ")[0])}! I'm your EduSphere Study Assistant. Ask me to explain a concept, summarise notes, create practice questions or plan your revision.</div></div><form id="chatForm" class="chat-compose"><input class="search" name="message" required placeholder="Ask an academic question…"><button class="btn primary">Send</button></form><p class="subtle">Use AI to understand and practise. Always submit your own original academic work.</p></section>`;
 $("#chatForm").onsubmit=async e=>{e.preventDefault();const input=e.target.message,msg=input.value;input.value="";const box=$("#chatBox");box.innerHTML+=`<div class="bubble mine">${esc(msg)}</div><div class="bubble">Thinking…</div>`;box.scrollTop=box.scrollHeight;try{const r=await api("/ai/chat",{method:"POST",body:JSON.stringify({message:msg})});box.lastElementChild.textContent=r.reply}catch(err){box.lastElementChild.textContent=err.message}};
}
async function showCommunity(){
 const [ann,users]=await Promise.all([api("/announcements"),api("/admin/users").catch(()=>[])]);
 $("#content").innerHTML=head("Community & announcements","Stay connected with updates from your learning community.",["lecturer","admin"].includes(user.role)?btn("+ Post announcement","create-announcement","primary"):"")+
 `<section class="panel"><h3>Announcements</h3>${ann.map(a=>`<div class="list-row"><div class="course-icon">◉</div><div><b>${esc(a.title)}</b><small>${esc(a.body)} · ${esc(a.author||"EduSphere")}</small></div></div>`).join("")||empty("No announcements yet.")}</section>`;
}
async function showProfile(){const p=await api("/me");$("#content").innerHTML=head("My profile","Manage your personal details and account security.")+`<div class="columns"><section class="panel"><h3>Personal information</h3><form id="profileForm"><div class="field"><label>Full name</label><input name="name" value="${esc(p.name)}" required></div><div class="field"><label>Email address</label><input value="${esc(p.email)}" disabled></div><div class="field"><label>Department / faculty</label><input name="department" value="${esc(p.department)}"></div><div class="field"><label>Phone</label><input name="phone" value="${esc(p.phone)}"></div><div class="field"><label>Short bio</label><textarea name="bio" maxlength="500">${esc(p.bio)}</textarea></div><button class="btn primary">Save profile</button></form></section><section class="panel"><h3>Change password</h3><form id="passwordForm"><div class="field"><label>Current password</label><input name="current_password" type="password" required></div><div class="field"><label>New password (10+ characters)</label><input name="new_password" type="password" minlength="10" required></div><button class="btn primary">Update password</button></form><p class="subtle">Role: ${esc(p.role)} · ${p.email_verified?"Email verified":"Email not verified"}</p>${p.email_verified?"":`<button class="btn secondary" data-action="verify-email">Send verification email</button>`}</section></div>`;
 $("#profileForm").onsubmit=async e=>{e.preventDefault();try{user=await api("/me",{method:"PATCH",body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});localStorage.setItem("edu_user",JSON.stringify(user));showApp();toast("Profile updated") }catch(x){toast(x.message)}};
 $("#passwordForm").onsubmit=async e=>{e.preventDefault();try{const r=await api("/me/change-password",{method:"POST",body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});toast(r.message);e.target.reset()}catch(x){toast(x.message)}};
}
async function showCalendar(){const events=await api("/calendar");$("#content").innerHTML=head("Calendar & reminders","Keep your deadlines, study sessions and important dates in one place.",btn("+ Add event","add-event","primary"))+`<section class="panel">${events.map(v=>`<div class="list-row"><div class="course-icon">▦</div><div><b>${esc(v.title)}</b><small>${esc(v.event_date.replace("T"," "))} · ${esc(v.description)}</small></div><button class="link-btn row-end" data-action="delete-event:${v.id}">Remove</button></div>`).join("")||empty("No events yet. Add an exam, deadline or study reminder.")}</section>`}
function modal(title,body,submitText="Save",callback){
 const el=document.createElement("div");el.className="modal-backdrop";el.innerHTML=`<div class="modal"><h2>${title}</h2><form id="modalForm">${body}<div class="modal-actions"><button type="button" class="btn secondary" id="cancelModal">Cancel</button><button class="btn primary">${submitText}</button></div></form></div>`;document.body.append(el);$("#cancelModal").onclick=()=>el.remove();$("#modalForm").onsubmit=async e=>{e.preventDefault();try{await callback(new FormData(e.target));el.remove()}catch(err){toast(err.message)}};
}
async function action(a){
 if(a==="courses")return loadPage("courses");if(a==="assignments")return loadPage("assignments");
 if(a==="add-event")return modal("Add calendar event",`<div class="field"><label>Event title</label><input name="title" required></div><div class="field"><label>Date and time</label><input type="datetime-local" name="event_date" required></div><div class="field"><label>Description</label><textarea name="description"></textarea></div>`,"Save event",async f=>{await api("/calendar",{method:"POST",body:JSON.stringify(Object.fromEntries(f))});toast("Event added");loadPage("calendar")});
 if(a.startsWith("delete-event:")){await api("/calendar/"+a.split(":")[1],{method:"DELETE"});toast("Event removed");return loadPage("calendar") }
 if(a==="search-library")return showLibrary();
 if(a==="create-course")return modal("Create a course",`<div class="field"><label>Course title</label><input name="title" required></div><div class="field"><label>Course code</label><input name="code" required></div><div class="field"><label>Description</label><textarea name="description"></textarea></div>`, "Publish course",async f=>{await api("/courses",{method:"POST",body:JSON.stringify(Object.fromEntries(f))});toast("Course published");loadPage("courses")});
 if(a==="upload-material")return modal("Upload learning material",`<div class="field"><label>Title</label><input name="title" required></div><div class="field"><label>Description</label><textarea name="description"></textarea></div><div class="field"><label>Document</label><input name="file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.png,.jpg,.jpeg"></div>`, "Upload",async f=>{await api("/materials",{method:"POST",body:f});toast("Material uploaded");loadPage("library")});
 if(a==="create-assignment")return modal("Create assignment",`<div class="field"><label>Assignment title</label><input name="title" required></div><div class="field"><label>Instructions</label><textarea name="instructions" required></textarea></div><div class="field"><label>Course ID (optional)</label><input name="course_id" type="number"></div><div class="field"><label>Deadline</label><input name="due_date" type="datetime-local" required></div>`, "Publish assignment",async f=>{await api("/assignments",{method:"POST",body:JSON.stringify(Object.fromEntries(f))});toast("Assignment published");loadPage("assignments")});
 if(a==="create-project")return modal("Start a research project",`<div class="field"><label>Project title</label><input name="title" required></div><div class="field"><label>Proposed topic</label><textarea name="topic"></textarea></div>`, "Create project",async f=>{await api("/projects",{method:"POST",body:JSON.stringify(Object.fromEntries(f))});toast("Project created");loadPage("projects")});
 if(a.startsWith("update-project:")){const id=a.split(":")[1],stage=$(`[data-stage="${id}"]`).value;await api("/projects/"+id,{method:"PATCH",body:JSON.stringify({stage,progress:Math.round((["Topic selection","Proposal development","Chapter One","Chapter Two","Chapter Three","Chapter Four","Chapter Five","Final submission"].indexOf(stage)+1)/8*100)})});toast("Project progress saved");return showProjects()}
 if(a==="create-announcement")return modal("Publish announcement",`<div class="field"><label>Title</label><input name="title" required></div><div class="field"><label>Message</label><textarea name="body" required></textarea></div>`, "Publish",async f=>{await api("/announcements",{method:"POST",body:JSON.stringify(Object.fromEntries(f))});toast("Announcement posted");loadPage("community")});
 if(a==="create-quiz")return modal("Create a multiple-choice quiz",`<div class="field"><label>Quiz title</label><input name="title" required></div><div class="field"><label>Question</label><input name="question" required></div><div class="field"><label>Option A</label><input name="a" required></div><div class="field"><label>Option B</label><input name="b" required></div><div class="field"><label>Option C</label><input name="c" required></div><div class="field"><label>Option D</label><input name="d" required></div><div class="field"><label>Correct option (A/B/C/D)</label><select name="answer"><option>A</option><option>B</option><option>C</option><option>D</option></select></div>`, "Publish quiz",async f=>{const v=Object.fromEntries(f);const q={text:v.question,options:[v.a,v.b,v.c,v.d],answer:["A","B","C","D"].indexOf(v.answer)};await api("/quizzes",{method:"POST",body:JSON.stringify({title:v.title,questions:[q]})});toast("Quiz published");loadPage("quizzes")});
 if(a.startsWith("enrol:")){await api("/courses/"+a.split(":")[1]+"/enroll",{method:"POST"});toast("You are enrolled");return showCourses()}
 if(a.startsWith("download:")){const id=a.split(":")[1];const r=await fetch("/api/materials/"+id+"/download",{headers:{Authorization:"Bearer "+token}});if(!r.ok)throw Error("Download unavailable");const blob=await r.blob(),url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download="learning-material";link.click();URL.revokeObjectURL(url);return}
 if(a.startsWith("bookmark:")){await api("/materials/"+a.split(":")[1]+"/bookmark",{method:"POST"});return toast("Bookmark updated")}
 if(a.startsWith("submit:")){const id=a.split(":")[1];return modal("Submit assignment",`<div class="field"><label>Your answer (optional if attaching a file)</label><textarea name="answer"></textarea></div><div class="field"><label>Attach document</label><input type="file" name="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"></div>`, "Submit work",async f=>{await api("/assignments/"+id+"/submit",{method:"POST",body:f});toast("Assignment submitted");loadPage("assignments")})}
 if(a.startsWith("project-comments:")){const id=a.split(":")[1],comments=await api("/projects/"+id+"/comments");const listing=comments.map(c=>`<div class="list-row"><div><b>${esc(c.author)} · ${esc(c.role)}</b><small>${esc(c.body)}</small></div></div>`).join("")||empty("No feedback yet.");return modal("Research discussion",listing+`<div class="field"><label>Add feedback or a question</label><textarea name="body" required></textarea></div>`,"Send",async f=>{await api("/projects/"+id+"/comments",{method:"POST",body:JSON.stringify({body:f.get("body")})});toast("Comment added");loadPage("projects")})}
 if(a.startsWith("assign-supervisor:")){const id=a.split(":")[1],people=(await api("/users/directory")).filter(x=>x.role==="lecturer");return modal("Assign project supervisor",`<div class="field"><label>Lecturer / supervisor</label><select name="supervisor_id" required>${people.map(x=>`<option value="${x.id}">${esc(x.name)} · ${esc(x.department||"Lecturer")}</option>`).join("")}</select></div>`,"Assign",async f=>{await api("/projects/"+id+"/supervisor",{method:"POST",body:JSON.stringify({supervisor_id:Number(f.get("supervisor_id"))})});toast("Supervisor assigned");loadPage("projects")})}
 if(a==="verify-email"){const r=await api("/auth/send-verification",{method:"POST",body:"{}"});return toast(r.message)}
 if(a==="create-exam")return modal("Create timed examination",`<div class="field"><label>Exam title</label><input name="title" required></div><div class="field"><label>Duration (minutes)</label><input name="duration_minutes" type="number" min="1" max="300" value="60" required></div><div class="field"><label>Questions as JSON</label><textarea name="questions" required rows="8" placeholder='[{"type":"mcq","text":"Question?","options":["A","B","C","D"],"answer":0},{"type":"theory","text":"Explain your answer."}]'></textarea></div><small class="subtle">Use type "mcq" with options and answer index, or type "theory" for manual grading.</small>`,"Publish exam",async f=>{const v=Object.fromEntries(f);await api("/exams",{method:"POST",body:JSON.stringify({title:v.title,duration_minutes:Number(v.duration_minutes),questions:JSON.parse(v.questions)})});toast("Timed examination published");loadPage("exams")});
 if(a.startsWith("start-exam:")){const id=a.split(":")[1],exam=await api("/exams/"+id+"/start",{method:"POST",body:"{}"});let seconds=Math.max(0,Math.floor((exam.deadline-Date.now())/1000));const questions=exam.questions;const body=questions.map((q,i)=>`<div class="field"><label>${i+1}. ${esc(q.text)}</label>${q.type==="theory"?`<textarea name="q${i}" rows="5" placeholder="Write your answer"></textarea>`:q.options.map((o,j)=>`<label style="display:block;margin:8px 0"><input type="radio" name="q${i}" value="${j}" required> ${esc(o)}</label>`).join("")}</div>`).join("");const el=document.createElement("div");el.className="modal-backdrop";el.innerHTML=`<div class="modal"><h2>${esc(exam.title)}</h2><p id="examClock" class="pill orange">Time remaining: loading</p><form id="examForm">${body}<div class="modal-actions"><button class="btn primary">Submit examination</button></div></form></div>`;document.body.append(el);const clock=el.querySelector("#examClock");const tick=()=>{const m=Math.floor(seconds/60),s=seconds%60;clock.textContent=`Time remaining: ${m}:${String(s).padStart(2,"0")}`;if(seconds<=0){el.querySelector("#examForm").requestSubmit();return}seconds--};tick();const timer=setInterval(tick,1000);el.querySelector("#examForm").onsubmit=async e=>{e.preventDefault();clearInterval(timer);const f=new FormData(e.target),answers={};questions.forEach((q,i)=>answers[i]=f.get("q"+i)||"");try{const r=await api("/exams/"+id+"/submit",{method:"POST",body:JSON.stringify({attempt_id:exam.attempt_id,answers})});el.remove();toast(`Exam submitted. Objective score: ${r.objective_score??"Pending theory grading"}`);loadPage("exams")}catch(err){toast(err.message)}};return}
 if(a==="create-lesson")return modal("Add video lesson",`<div class="field"><label>Lesson title</label><input name="title" required></div><div class="field"><label>Description</label><textarea name="description"></textarea></div><div class="field"><label>Secure video URL (https://)</label><input name="video_url" type="url" required></div><div class="field"><label>Duration (minutes)</label><input name="duration_minutes" type="number" min="0" value="0"></div>`,"Publish lesson",async f=>{await api("/lessons",{method:"POST",body:JSON.stringify(Object.fromEntries(f))});toast("Video lesson added");loadPage("lessons")});
 if(a.startsWith("lesson-done:")){const [,id,done]=a.split(":");await api("/lessons/"+id+"/progress",{method:"POST",body:JSON.stringify({completed:done==="1"})});return showLessons()}
 if(a.startsWith("read-notice:")){await api("/notifications/"+a.split(":")[1]+"/read",{method:"PATCH"});return showNotifications()}
 if(a==="issue-certificate"){const students=(await api("/users/directory")).filter(x=>x.role==="student");return modal("Issue certificate",`<div class="field"><label>Student</label><select name="user_id" required>${students.map(x=>`<option value="${x.id}">${esc(x.name)} · ${esc(x.email)}</option>`).join("")}</select></div><div class="field"><label>Certificate title</label><input name="title" required placeholder="Certificate of Completion"></div>`,"Issue certificate",async f=>{const r=await api("/certificates",{method:"POST",body:JSON.stringify({user_id:Number(f.get("user_id")),title:f.get("title")})});toast("Certificate issued: "+r.certificate_code);loadPage("certificates")})}
 if(a.startsWith("copy-cert:")){await navigator.clipboard.writeText(a.split(":")[1]);return toast("Certificate code copied")}
 if(a.startsWith("mark-theory:")){const id=a.split(":")[1],score=prompt("Enter theory score (0–100):");if(score===null)return;const feedback=prompt("Enter feedback for the student:")||"";await api("/exams/marking/"+id,{method:"PATCH",body:JSON.stringify({theory_score:Number(score),theory_feedback:feedback})});toast("Theory response graded");return showExams()}
 if(a.startsWith("quiz:")){const id=a.split(":")[1],q=await api("/quizzes/"+id);return modal(esc(q.title),q.questions.map((x,i)=>`<div class="field"><label>${i+1}. ${esc(x.text)}</label>${x.options.map((o,j)=>`<label style="display:block;margin:8px 0"><input type="radio" name="q${i}" value="${j}" required> ${esc(o)}</label>`).join("")}</div>`).join(""),"Submit quiz",async f=>{const answers={};q.questions.forEach((x,i)=>answers[i]=f.get("q"+i));const result=await api("/quizzes/"+id+"/submit",{method:"POST",body:JSON.stringify({answers})});toast(`Quiz complete: ${result.score}%`);loadPage("quizzes")})}
}
document.addEventListener("click",async e=>{
 const actionEl=e.target.closest("[data-action]");if(actionEl){try{await action(actionEl.dataset.action)}catch(err){toast(err.message)}}
 const u=e.target.closest("[data-user]");if(u){try{await api("/admin/users/"+u.dataset.user,{method:"PATCH",body:JSON.stringify({active:Number(u.dataset.active)})});toast("Account status updated");showAdmin()}catch(err){toast(err.message)}}
});
if(token&&user){showApp();loadPage("overview")}else showAuth();setupGoogle();handleResetLink();
