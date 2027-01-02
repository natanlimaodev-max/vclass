// Roteiros locais para comparar as interfaces sem chamar os serviços do VClass.
const courses = {
  ja: {
    title: "Japonês · N5",
    lines: [
      ["アリサです。お名前は？", "Sou a Arisa. E você?"],
      ["どこから来ましたか？", "De onde você veio?"],
      ["そうですか！趣味は何ですか？", "Ah, entendi! Qual é o seu hobby?"],
      ["いいですね！学生ですか？", "Que legal! Você estuda?"],
      ["また会いましょう！", "Vamos nos ver de novo!"],
    ],
    replies: ["はじめまして、ルカです。", "ブラジルから来ました。", "趣味はゲームです。", "はい、学生です。"],
    tips: ["Use から depois do país de origem.", "Use 趣味は antes da atividade.", "Para responder que sim, comece com はい。"],
    notes: [
      ["はじめまして", "Hajimemashite · Prazer em conhecer."],
      ["お名前", "Onamae · Forma educada de perguntar o nome."],
      ["〜から来ました", "Kara kimashita · Vim de…"],
      ["趣味", "Shumi · Hobby ou passatempo."],
    ],
  },
  en: {
    title: "Inglês · A1",
    lines: [
      ["Hi, I’m Arisa! What’s your name?", "Oi, sou a Arisa! Como você se chama?"],
      ["Where are you from?", "De onde você é?"],
      ["What do you do for fun?", "O que você faz para se divertir?"],
      ["That sounds fun! Are you a student?", "Parece divertido! Você estuda?"],
      ["See you soon!", "Até breve!"],
    ],
    replies: ["Nice to meet you! I’m Luca.", "I’m from Brazil.", "I play video games.", "Yes, I am."],
    tips: ["Use “I’m from” antes do país.", "Comece com “I” e um verbo de ação.", "Para responder que sim, use “Yes, I am”."],
    notes: [
      ["Nice to meet you", "Prazer em conhecer."],
      ["I’m from…", "Sou de…"],
      ["For fun", "Por diversão."],
      ["See you soon", "Até breve."],
    ],
  },
};

const $ = selector => document.querySelector(selector);
const messages = $("#messages");
const reply = $("#reply");
const dialog = $("dialog");
let lang = "ja";
let turn;

function element(tag, text) {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

function addLine(text, translation) {
  const article = document.createElement("article");
  const content = document.createElement("div");
  const phrase = element("p", text);
  phrase.lang = lang;
  if (!translation) article.className = "mine";
  content.append(element("b", translation ? "Arisa" : "Você"), phrase);
  if (translation) content.append(element("small", translation));
  article.append(content);
  messages.append(article);
}

function showHistory(value) {
  document.body.classList.toggle("expanded", value);
  $("#history").setAttribute("aria-pressed", value);
  messages.scrollTop = messages.scrollHeight;
}

function showHint(value) {
  $("#helper").hidden = !value;
  $("#hint").setAttribute("aria-expanded", value);
  if (value) {
    $("#tipTitle").textContent = courses[lang].replies[turn];
    $("#tip").textContent = courses[lang].tips[turn - 1];
  }
}

function updateComposer() {
  const done = turn === courses[lang].replies.length;
  const typing = reply.value.trim() !== "";
  const label = done ? "Recomeçar" : typing ? "Enviar resposta" : "Simular resposta por voz";
  const icon = done ? "reset" : typing ? "send" : "mic";
  $("#submit use").setAttribute("href", "#" + icon);
  $("#submit").setAttribute("aria-label", label);
  $("#submit").title = label;
  $(".actions").hidden = done;
  reply.disabled = done;
  reply.placeholder = done ? "Fim da prévia" : "Escreva sua resposta…";
}

function restart() {
  const course = courses[lang];
  $("#course").textContent = course.title;
  document.querySelectorAll("[data-lang]").forEach(button => {
    button.setAttribute("aria-pressed", button.dataset.lang === lang);
  });
  $("#notes").replaceChildren();
  for (const [word, meaning] of course.notes) {
    const term = element("dt", word);
    term.lang = lang;
    $("#notes").append(term, element("dd", meaning));
  }
  messages.replaceChildren();
  addLine(...course.lines[0]);
  addLine(course.replies[0]);
  turn = 1;
  addLine(...course.lines[turn]);
  reply.value = "";
  updateComposer();
  showHint(false);
  showHistory(false);
}

function setView() {
  const mode = location.hash.slice(1);
  document.body.dataset.mode = ["focus", "book"].includes(mode) ? mode : "studio";
  document.querySelectorAll("[data-view]").forEach(button => {
    button.setAttribute("aria-pressed", button.dataset.view === document.body.dataset.mode);
  });
  showHint(false);
  showHistory(false);
}

document.querySelectorAll("[data-view]").forEach(button => {
  button.onclick = () => { location.hash = button.dataset.view; };
});
window.onhashchange = setView;
$("#language").onclick = () => dialog.showModal();
$("#cancel").onclick = () => dialog.close();
document.querySelectorAll("[data-lang]").forEach(button => {
  button.onclick = () => {
    dialog.close();
    if (lang === button.dataset.lang) return;
    lang = button.dataset.lang;
    restart();
  };
});
$("#translation").onclick = () => {
  const hidden = messages.classList.toggle("no-translation");
  $("#translation").setAttribute("aria-pressed", !hidden);
  messages.scrollTop = messages.scrollHeight;
};
$("#history").onclick = () => showHistory(!document.body.classList.contains("expanded"));
$("#restart").onclick = restart;
$("#hint").onclick = () => showHint($("#helper").hidden);
$("#dismiss").onclick = () => showHint(false);
$("#use").onclick = () => {
  reply.value = courses[lang].replies[turn];
  showHint(false);
  updateComposer();
  reply.focus();
};
reply.oninput = updateComposer;
$("form").onsubmit = event => {
  event.preventDefault();
  const course = courses[lang];
  if (turn === course.replies.length) return restart();
  showHint(false);
  if (!reply.value.trim()) {
    reply.value = course.replies[turn];
    reply.focus();
  } else {
    addLine(reply.value.trim());
    addLine(...course.lines[++turn]);
    reply.value = "";
    showHistory(false);
  }
  updateComposer();
  messages.scrollTop = messages.scrollHeight;
};
setView();
restart();
