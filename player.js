"use strict";
const one = selector => document.querySelector(selector);
const film = one("#film");
const play = one("#play");
const entries = Array.from(document.querySelectorAll(".entry"));
const byId = new Map(entries.map(entry => [entry.dataset.film, entry]));
const stage = one(".stage");
const guideBase = "https://github.com/xsourabhsharma/remotion-marketing-video-skill/blob/master/";
function fromLink() {
  return byId.get(new URL(location.href).searchParams.get("film")) || entries[0];
}
function start() {
  film.controls = true;
  play.hidden = true;
  film.play().catch(error => {
    if (error.name === "AbortError") return;
    film.controls = true;
    play.hidden = false;
    if (film.error) one("#failure").hidden = false;
  });
}
function select(entry, jump) {
  const id = entry.dataset.film;
  const title = entry.querySelector("strong").textContent;
  const captions = "captions/" + id + ".vtt";
  const wasShowing = film.textTracks[0]?.mode === "showing";
  const index = entries.indexOf(entry);
  film.pause();
  film.controls = false;
  one("#failure").hidden = true;
  play.hidden = false;
  play.querySelector("span").textContent = index ? "Play film" : "Play reel";
  entries.forEach(item => item.removeAttribute("aria-current"));
  entry.setAttribute("aria-current", "true");
  one("h1").textContent = title;
  one("#about").textContent = entry.dataset.about;
  one("#length").textContent = entry.querySelector("time").textContent;
  one("#count").textContent = String(index + 1).padStart(2, "0") + " / " + entries.length;
  one("#guide").href = guideBase + entry.dataset.guide;
  one("#mp4").href = entry.href;
  one("#subs").href = captions;
  film.setAttribute("aria-label", title);
  stage.classList.toggle("portrait", ["orro", "word-turn", "pausecut"].includes(id));
  stage.classList.toggle("square", ["offset", "a-soft-spot"].includes(id));
  film.poster = entry.querySelector("img").src;
  const track = document.createElement("track");
  track.kind = "captions";
  track.label = "English";
  track.srclang = "en";
  track.src = captions;
  track.default = wasShowing;
  film.querySelector("track").replaceWith(track);
  film.src = entry.href;
  film.load();
  document.title = title + " | Remotion Video Skill";
  if (jump) {
    stage.scrollIntoView({block: "nearest"});
    start();
    film.focus({preventScroll: true});
  }
  const list = one(".list");
  if (list.scrollHeight > list.clientHeight) {
    const a = entry.getBoundingClientRect(), b = list.getBoundingClientRect();
    if (a.bottom > b.bottom) list.scrollTop += a.bottom - b.bottom;
    if (a.top < b.top) list.scrollTop += a.top - b.top;
  }
}
play.addEventListener("click", () => {
  start();
  film.focus({preventScroll: true});
});
film.addEventListener("click", () => {
  if (!play.hidden) start();
});
film.addEventListener("play", () => {
  film.controls = true;
  play.hidden = true;
  one("#failure").hidden = true;
});
film.addEventListener("error", () => {
  if (film.error) one("#failure").hidden = false;
});
entries.forEach(entry => entry.addEventListener("click", event => {
  if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  const url = new URL(location.href);
  url.searchParams.set("film", entry.dataset.film);
  history.pushState(null, "", url);
  select(entry, true);
}));
window.addEventListener("popstate", () => select(fromLink(), false));
select(fromLink(), false);
