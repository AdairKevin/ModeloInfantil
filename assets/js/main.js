/* Los datos vienen de contenido.json (los carga motor.js en window.INVITACION) */
const DATOS = window.INVITACION;
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Cuenta regresiva: la fecha se cambia en evento.inicio */
const inicio = new Date(DATOS.evento.inicio);
const ids = ["dias", "horas", "minutos", "segundos"];
if (document.getElementById("dias")) {
  const contar = () => {
    const d = Math.max(0, inicio.getTime() - Date.now());
    [Math.floor(d / 86400000), Math.floor((d % 86400000) / 3600000), Math.floor((d % 3600000) / 60000), Math.floor((d % 60000) / 1000)]
      .forEach((v, i) => (document.getElementById(ids[i]).textContent = v));
    if (d === 0) clearInterval(reloj);
  };
  const reloj = setInterval(contar, 1000);
  contar();
}

/* Música: botón de la sección y botón flotante */
const music = document.getElementById("music");
if (music) {
  const seccion = document.getElementById("seccionMusica");
  const boton = document.getElementById("playPauseBtn");
  const flotante = document.getElementById("musicFloat");
  const alternar = () => (music.paused ? music.play() : music.pause());
  music.volume = 0.55;
  boton.addEventListener("click", alternar);
  flotante.addEventListener("click", alternar);
  const cambiar = (sonando) => {
    seccion.classList.toggle("sonando", sonando);
    flotante.classList.toggle("sonando", sonando);
    boton.setAttribute("aria-pressed", sonando);
  };
  music.addEventListener("play", () => cambiar(true));
  music.addEventListener("pause", () => cambiar(false));
  music.addEventListener("timeupdate", () => {
    document.getElementById("progressBar").style.width = (music.currentTime / music.duration) * 100 + "%";
  });
  new IntersectionObserver(([e]) => flotante.classList.toggle("visible", !e.isIntersecting)).observe(seccion);
}

/* Velas del pastel: tantas como diga sobre.velas */
const NS = "http://www.w3.org/2000/svg";
const grupoVelas = document.getElementById("velas");
const totalVelas = Math.min(10, Math.max(1, parseInt(grupoVelas.dataset.velas, 10) || 1));
const coloresVela = ["#ef5b3a", "#3aa68f", "#7cc4e8", "#f5b82e"];
for (let i = 0; i < totalVelas; i++) {
  const x = 130 + (i - (totalVelas - 1) / 2) * Math.min(24, 120 / totalVelas);
  const g = document.createElementNS(NS, "g");
  g.setAttribute("class", "vela");
  g.innerHTML =
    `<rect class="vela-cuerpo" x="${x - 4}" y="10" width="8" height="34" rx="2" fill="${coloresVela[i % 4]}" />` +
    `<path d="M${x - 4} 20l8-4M${x - 4} 30l8-4M${x - 4} 40l8-4" stroke="#fff" stroke-width="2" />` +
    `<path class="llama" d="M${x} -8c5 6 6 10 3 14-2 3-4 3-6 0-3-4-2-8 3-14z" />` +
    `<circle class="humo" cx="${x}" cy="2" r="4" />`;
  grupoVelas.appendChild(g);
}

/* Apertura: se apagan las velas una por una, sale el confeti y se abre la invitación */
document.getElementById("soplar").addEventListener(
  "click",
  () => {
    const paso = quieto ? 0 : 160;
    if (music) music.play().catch(() => {});
    document.getElementById("instruccion").hidden = true;
    [...grupoVelas.children].forEach((v, i) => setTimeout(() => v.classList.add("apagada"), i * paso));
    const tras = totalVelas * paso + 200;
    setTimeout(() => {
      document.getElementById("deseo").textContent = DATOS.sobre.deseo;
      lanzarConfeti();
    }, tras);
    setTimeout(() => {
      document.getElementById("invitationContent").classList.remove("hidden");
      const apertura = document.getElementById("apertura");
      apertura.classList.add("fuera");
      setTimeout(() => apertura.remove(), 900);
      window.scrollTo(0, 0);
    }, quieto ? 600 : tras + 1500);
  },
  { once: true }
);

/* Confeti de papel en los colores de la fiesta */
function lanzarConfeti() {
  if (quieto) return;
  const capa = document.getElementById("confeti");
  for (let i = 0; i < 70; i++) {
    const p = document.createElement("span");
    p.className = "papelito";
    p.style.left = Math.random() * 100 + "%";
    p.style.setProperty("--c", coloresVela[i % 4]);
    p.style.setProperty("--dx", (Math.random() - 0.5) * 160 + "px");
    p.style.setProperty("--r", Math.random() * 900 - 450 + "deg");
    p.style.setProperty("--d", 2.2 + Math.random() * 1.8 + "s");
    p.style.animationDelay = Math.random() * 0.5 + "s";
    capa.appendChild(p);
    p.addEventListener("animationend", () => p.remove());
  }
}

/* Cada sección aparece al bajar */
const vigia = new IntersectionObserver(
  (entradas) => entradas.forEach((e) => e.isIntersecting && (e.target.classList.add("visible"), vigia.unobserve(e.target))),
  { threshold: 0.12 }
);
document.querySelectorAll(".revelar").forEach((el) => vigia.observe(el));

/* Calendario del mes del evento y botones de Google y .ics */
const calendario = document.getElementById("calendario");
if (calendario) {
  const fin = new Date(inicio.getTime() + (DATOS.evento.duracionHoras || 6) * 3600000);
  const primerDia = new Date(inicio.getFullYear(), inicio.getMonth(), 1).getDay();
  const diasMes = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
  let celdas = ["D", "L", "M", "M", "J", "V", "S"].map((d) => `<span class="cal-dia-semana">${d}</span>`).join("");
  celdas += "<span></span>".repeat(primerDia);
  for (let d = 1; d <= diasMes; d++) celdas += `<span${d === inicio.getDate() ? ' class="cal-evento"' : ""}>${d}</span>`;
  const mes = inicio.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  calendario.innerHTML = `<div class="cal-mes">${mes}</div><div class="cal-grid">${celdas}</div>`;

  const pad = (n) => String(n).padStart(2, "0");
  const fmt = (f) => f.getFullYear() + pad(f.getMonth() + 1) + pad(f.getDate()) + "T" + pad(f.getHours()) + pad(f.getMinutes()) + "00";
  const { tituloCalendario: titulo, lugarCalendario: lugar } = DATOS.evento;
  document.getElementById("btnGoogleCal").href =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(titulo)}&dates=${fmt(inicio)}/${fmt(fin)}&location=${encodeURIComponent(lugar)}`;
  const limpio = (t) => t.replace(/[\\;,]/g, "\\$&");
  document.getElementById("btnIcs").addEventListener("click", () => {
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mirai//Invitacion//ES", "BEGIN:VEVENT",
      `UID:${Date.now()}@mirai`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, "")}`,
      `DTSTART:${fmt(inicio)}`, `DTEND:${fmt(fin)}`, `SUMMARY:${limpio(titulo)}`, `LOCATION:${limpio(lugar)}`,
      "BEGIN:VALARM", "TRIGGER:-P1D", "ACTION:DISPLAY", `DESCRIPTION:${limpio(titulo)}`, "END:VALARM",
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    a.download = "evento.ics";
    a.click();
  });
}

/* Confirmación por WhatsApp: el número va en confirmacion.whatsapp (ej. 5215512345678) */
document.querySelectorAll(".rsvp-form").forEach((form) => {
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { whatsapp, mensajeWhatsapp: t } = DATOS.confirmacion;
    const datos = new FormData(form);
    let texto = `${t.saludo}\n${t.nombre}: ${datos.get("nombre").trim()}\n${t.asistentes}: ${datos.get("personas")}`;
    const mensaje = (datos.get("mensaje") || "").trim();
    if (mensaje) texto += `\n${t.mensaje}: ${mensaje}`;
    window.open(`https://wa.me/${whatsapp}?text=${encodeURIComponent(texto)}`, "_blank");
  });
});
