// Tabbed lessons and an AI chat.
(() => {
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };

  function chat(context) {
    const box = make("div"), log = make("div"), form = make("form"), input = make("textarea"), send = make("button", "btn primary", "Send");
    const history = [];
    log.style.cssText = "max-height:45vh;overflow-y:auto;margin:10px 0";
    input.rows = 3; input.required = true; input.placeholder = "Type your question…";
    input.style.cssText = "width:100%;box-sizing:border-box;padding:10px;margin-bottom:8px";
    const say = (who, text) => {
      const p = make("p"); p.style.whiteSpace = "pre-wrap";
      p.append(make("b", "", who + ": "), document.createTextNode(text));
      log.appendChild(p); log.scrollTop = log.scrollHeight; return p;
    };
    form.onsubmit = async e => {
      e.preventDefault();
      const question = input.value.trim();
      if (!question || send.disabled) return;
      say("You", question); input.value = ""; send.disabled = true;
      const waiting = say("Assistant", "Thinking…");
      try {
        const message = context ? `About the lesson "${context}": ${question}` : question;
        const r = await api("/ai/chat", { method: "POST", body: JSON.stringify({ message, history }) });
        waiting.lastChild.textContent = r.reply;
        history.push({ role: "user", content: message }, { role: "assistant", content: r.reply });
      } catch (err) { waiting.lastChild.textContent = err.message; }
      send.disabled = false;
    };
    form.append(input, send); box.append(log, form); return box;
  }

  const listLessons = window.showLessons;
  window.showLessons = async () => {
    const items = await api("/lessons");
    await listLessons();
    document.querySelectorAll("#content .item-card").forEach((card, i) => {
      const lesson = items[i]; if (!lesson) return;
      // Sort the card's existing parts into tabs.
      const watch = make("div"), about = make("div"), ask = chat(lesson.title);
      const link = card.querySelector("a")?.closest("p"), done = card.querySelector("[data-action]");
      if (link) watch.appendChild(link);
      if (done) watch.appendChild(done);
      card.querySelectorAll(":scope > p, :scope > small").forEach(x => about.appendChild(x));
      const bar = make("div"); bar.style.cssText = "display:flex;gap:6px;flex-wrap:wrap;margin:10px 0";
      const panels = [["Watch", watch], ["About", about], ["Ask AI", ask]];
      const select = n => panels.forEach(([, panel], j) => { panel.hidden = j !== n; bar.children[j].className = "btn " + (j === n ? "primary" : "secondary"); });
      panels.forEach(([name], n) => { const b = make("button", "", name); b.type = "button"; b.onclick = () => select(n); bar.appendChild(b); });
      card.append(bar, watch, about, ask); select(0);
    });
  };

  let assistant;
  window.showAssistant = async () => {
    const page = make("section", "panel");
    assistant = assistant || chat();
    page.append(make("h3", "", "AI study assistant"), make("p", "muted", "Ask about anything you're stuck on: a concept, a revision plan or practice questions."), assistant);
    document.querySelector("#content").replaceChildren(page);
  };
})();
