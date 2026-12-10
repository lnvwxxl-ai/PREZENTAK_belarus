const OWNER = "Invwxxl-ai";
const REPO = "PREZENTAK_belarus";
const FILE_PATH = "presentations.json";
let currentList = new Array();

function renderCards(list) {
  currentList = list;
  const grid = document.getElementById("cardsGrid");
  grid.innerHTML = "";
  if (!list || list.length === 0) {
    grid.innerHTML = '<div class="empty-box"><strong>Пока здесь нет добавленных презентаций</strong><p style="color:#94a3b8;margin-top:6px">Скоро автор загрузит сюда первые работы!</p></div>';
    return;
  }
  list.forEach(function(item, i) {
    grid.innerHTML += '<div class="card"><div><span style="color:#60a5fa;font-size:13px;font-weight:700">' + item.tag + ' • ' + item.slides + ' сл.</span><h3 style="margin:6px 0">' + item.title + '</h3><p style="color:#94a3b8;font-size:14px">' + item.desc + '</p></div><div><a class="download-btn" href="' + item.link + '" target="_blank">Скачать презентацию</a><button class="del-btn" onclick="deletePresentation(' + i + ')">🗑️ Удалить</button></div></div>';
  });
}

async function loadPresentations() {
  try {
    const r = await fetch("https://githubusercontent.com" + OWNER + "/" + REPO + "/main/" + FILE_PATH + "?t=" + Date.now());
    if (r.ok) { renderCards(await r.json()); return; }
  } catch (e) {}
  renderCards(new Array());
}

function openAuthorPanel() {
  const p = document.getElementById("adminPanel");
  if (p.classList.contains("open")) {
    p.classList.remove("open");
    document.body.classList.remove("admin-mode");
    return;
  }
  const pass = prompt("Введи пароль автора:");
  if (pass === "2012") {
    p.classList.add("open");
    document.body.classList.add("admin-mode");
    const saved = localStorage.getItem("prezentak_gh_token");
    if (saved) document.getElementById("ghToken").value = saved;
    p.scrollIntoView({ behavior: "smooth" });
  } else if (pass !== null) {
    alert("Неверный пароль");
  }
}

async function saveToGitHub(newList, st) {
  const token = document.getElementById("ghToken").value.trim();
  if (!token) { st.textContent = "❌ Вставь свой GitHub Token в верхнее поле!"; return false; }
  localStorage.setItem("prezentak_gh_token", token);
  st.textContent = "⏳ Сохраняю...";
  const url = "https://github.com" + OWNER + "/" + REPO + "/contents/" + FILE_PATH;
  let sha = undefined;
  const g = await fetch(url, { headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json" } });
  if (g.ok) { const d = await g.json(); sha = d.sha; }
  const b64 = btoa(unescape(encodeURIComponent(JSON.stringify(newList, null, 2))));
  const put = await fetch(url, {
    method: "PUT",
    headers: { Authorization: "Bearer " + token, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
    body: JSON.stringify({ message: "Update presentations", content: b64, sha: sha })
  });
  if (put.ok) { st.textContent = "✅ Готово! Выложено на сайт."; renderCards(newList); return true; }
  const err = await put.json();
  st.textContent = "❌ Ошибка GitHub: " + (err.message || "проверь токен");
  return false;
}

async function publishPresentation() {
  const title = document.getElementById("pTitle").value.trim();
  const slides = Number(document.getElementById("pSlides").value) || 8;
  const tag = document.getElementById("pTag").value.trim() || "Общее";
  const link = document.getElementById("pLink").value.trim() || "https://t.me";
  const desc = document.getElementById("pDesc").value.trim() || "Готовая презентация в едином стиле.";
  const st = document.getElementById("statusText"), btn = document.getElementById("pubBtn");
  if (!title) { st.textContent = "❌ Введи название!"; return; }
  btn.disabled = true;
  const updated = new Array({ title: title, slides: slides, tag: tag, desc: desc, link: link }).concat(currentList);
  const ok = await saveToGitHub(updated, st);
  if (ok) {
    document.getElementById("pTitle").value = "";
    document.getElementById("pSlides").value = "";
    document.getElementById("pTag").value = "";
    document.getElementById("pLink").value = "";
    document.getElementById("pDesc").value = "";
  }
  btn.disabled = false;
}

async function deletePresentation(i) {
  if (!confirm("Удалить эту презентацию?")) return;
  const updated = currentList.filter(function(_, idx) { return idx !== i; });
  await saveToGitHub(updated, document.getElementById("statusText"));
}

loadPresentations();
