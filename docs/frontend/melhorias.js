// Interações das maquetes. Nada aqui chama os serviços do VClass.
const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const press = (buttons, chosen) => buttons.forEach(b => b.setAttribute("aria-pressed", b === chosen));

const hello = {
  ja: ["こんにちは！話しましょう。", "Olá! Vamos conversar."],
  en: ["Hi there! Let’s talk.", "Oi! Vamos conversar."],
};
const langs = all("#m-lang [data-l]");
langs.forEach(button => {
  button.onclick = () => {
    press(langs, button);
    const [text, translation] = hello[button.dataset.l];
    $("[data-hello]").lang = button.dataset.l;
    $("[data-hello]").textContent = text;
    $("[data-hello-pt]").textContent = translation;
  };
});

const levels = [
  ["N5", "Iniciante", "日本語は好きですか？", "Você gosta de japonês?", "Frases de até 10 palavras, sempre na forma educada."],
  ["N4", "Básico", "どうして日本語を勉強しようと思ったんですか？", "Por que você decidiu estudar japonês?", "Liga uma ação à outra e fala de desejos e condições."],
  ["N3", "Intermediário", "日本語を勉強していて、一番大変だったことは何ですか？", "O que foi mais difícil ao estudar japonês?", "Mistura fala educada e casual, com opiniões e sentimentos."],
  ["N2", "Avançado", "日本語の学習を続けるにあたって、工夫されていることはありますか？", "Você faz algo especial para manter os estudos de japonês?", "Traz linguagem de respeito e assuntos mais abstratos."],
  ["N1", "Quase nativo", "言語を学ぶことは物の見方そのものを変えるとも言われますが、いかがお考えですか？", "Dizem que aprender uma língua muda o próprio jeito de ver as coisas. O que você acha?", "Fala como uma pessoa nativa culta, com expressões idiomáticas."],
];
const levelButtons = levels.map(([code, name, phrase, meaning, rule]) => {
  const button = document.createElement("button");
  button.className = "choice";
  button.innerHTML = `<em>${code}</em><span>${name}</span>`;
  button.onclick = () => {
    press(levelButtons, button);
    $("#phrase").textContent = phrase;
    $("#meaning").textContent = meaning;
    $("#rule").textContent = rule;
  };
  return button;
});
$("#levels").append(...levelButtons);
levelButtons[0].click();

const modes = {
  role: [
    ["Primeiro encontro", "Arisa é universitária", "Apresente-se e conte do que você gosta.", "Começar"],
    ["Corte de cabelo", "Arisa é cabeleireira", "Peça um corte e diga o comprimento.", "Começar"],
    ["Entrevista de emprego", "Arisa é gerente da loja", "Fale da sua experiência e dos seus horários.", "Começar"],
  ],
  free: [
    ["Como foi seu dia", "Arisa é ela mesma", "Ela começa e vocês seguem o assunto que surgir.", "Começar"],
    ["Você escolhe o assunto", "Jogos, comida, viagem…", "Escreva um tema e ela puxa a conversa.", "Escolher"],
  ],
  listen: [
    ["Ouvir e responder", "Sem texto na tela", "A transcrição aparece depois que você responde.", "Começar"],
    ["Ouvir e repetir", "Uma frase por vez", "Repita em voz alta e veja o que foi entendido.", "Começar"],
  ],
  review: [
    ["Partículas", "3 frases para rever", "Use cada uma de novo em outra situação.", "Revisar"],
    ["Passado dos verbos", "2 frases para rever", "Conte o que você fez ontem.", "Revisar"],
  ],
};
const tabs = all("#tabs button");
tabs.forEach(tab => {
  tab.onclick = () => {
    press(tabs, tab);
    $("#rows").innerHTML = modes[tab.dataset.m].map(([title, who, goal, action]) =>
      `<div><span><strong>${title}</strong><small>${who}</small></span><span>${goal}</span><button>${action}</button></div>`).join("");
  };
});
tabs[0].click();

$("#tr").onclick = event => {
  const hidden = $("#log").classList.toggle("no-tr");
  event.currentTarget.setAttribute("aria-pressed", !hidden);
};
const toggle = (button, target) => {
  $(button).onclick = () => {
    $(target).hidden = !$(target).hidden;
    $(button).setAttribute("aria-expanded", !$(target).hidden);
  };
};
toggle("#chip", "#fix");
toggle("#hint", "#options");
all("#options button").forEach(button => {
  button.onclick = () => { $("#answer").value = button.textContent; $("#answer").focus(); };
});
