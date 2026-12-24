/* Los datos vienen de contenido.json (los carga motor.js en window.INVITACION) */
const DATOS = window.INVITACION;
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
const music = document.getElementById("music");
const inicio = new Date(DATOS.evento.inicio);

/* 1. El dado: rueda, cae en dado.cara y la mesa se va hacia arriba */
const GIROS = { 1: [0, 0], 2: [0, -90], 3: [-90, 0], 4: [90, 0], 5: [0, 90], 6: [0, 180] };
document.getElementById("abrir").addEventListener(
  "click",
  () => {
    const mesa = document.getElementById("mesa");
    const dado = document.getElementById("dado");
    const cara = Math.min(6, Math.max(1, parseInt(DATOS.dado.cara, 10) || 5));
    const [x, y] = GIROS[cara];
    const vueltas = quieto ? 0 : 720;
    dado.classList.add("rodando");
    dado.style.transform = `rotateX(-18deg) rotateY(24deg) rotateX(${x + vueltas}deg) rotateY(${y + vueltas}deg)`;
    if (music) music.play().catch(() => {});
    setTimeout(() => {
      const r = document.getElementById("resultado");
      r.textContent = r.dataset.texto;
      mesa.classList.add("tirado");
    }, quieto ? 0 : 1300);
    setTimeout(() => {
      mesa.classList.add("fuera");
      document.body.classList.remove("cerrado");
      document.body.classList.add("listo");
    }, quieto ? 900 : 2500);
    setTimeout(() => mesa.remove(), quieto ? 1300 : 3300);
  },
  { once: true }
);

/* Cuenta regresiva en las fichas de turnos: la fecha se cambia en evento.inicio */
if (document.getElementById("dias")) {
  const ids = ["dias", "horas", "minutos", "segundos"];
  const contar = () => {
    const d = Math.max(0, inicio - Date.now());
    [Math.floor(d / 864e5), Math.floor((d % 864e5) / 36e5), Math.floor((d % 36e5) / 6e4), Math.floor((d % 6e4) / 1e3)].forEach(
      (v, i) => (document.getElementById(ids[i]).textContent = v)
    );
    if (!d) clearInterval(reloj);
  };
  const reloj = setInterval(contar, 1000);
  contar();
}

/* Música: la ruleta y el botón flotante */
if (music) {
  const seccion = document.getElementById("seccionMusica");
  const boton = document.getElementById("playPauseBtn");
  const flotante = document.getElementById("musicFloat");
  const barra = document.getElementById("progressBar");
  const alternar = () => (music.paused ? music.play().catch(() => {}) : music.pause());
  music.volume = 0.6;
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
    if (music.duration) barra.style.transform = `scaleX(${music.currentTime / music.duration})`;
  });
  new IntersectionObserver(([e]) => flotante.classList.toggle("visible", !e.isIntersecting && !document.body.classList.contains("cerrado"))).observe(seccion);
}

/* Cada casilla aparece al llegar a ella */
const vigia = new IntersectionObserver(
  (entradas) => entradas.forEach((e) => e.isIntersecting && (e.target.classList.add("visible"), vigia.unobserve(e.target))),
  { threshold: 0.12 }
);
document.querySelectorAll(".bloque").forEach((el) => vigia.observe(el));

/* Mazo de cartas: al tocar, la carta de arriba sale y se va al fondo */
const mazo = document.getElementById("mazo");
if (mazo) {
  let cartas = [...mazo.querySelectorAll(".carta")];
  const acomodar = () => cartas.forEach((c, i) => (c.dataset.pos = Math.min(i, 3)));
  let ocupado = false;
  const siguiente = () => {
    if (ocupado || cartas.length < 2) return;
    ocupado = true;
    const arriba = cartas[0];
    arriba.classList.add("sale");
    setTimeout(() => {
      cartas = [...cartas.slice(1), arriba];
      acomodar();
      arriba.classList.remove("sale");
      ocupado = false;
    }, quieto ? 0 : 280);
  };
  acomodar();
  mazo.addEventListener("click", siguiente);
  document.getElementById("siguienteCarta").addEventListener("click", siguiente);
}

/* Calendario: el día de la fiesta es la casilla de meta con su bandera; botones de Google y .ics */
const calendario = document.getElementById("calendario");
if (calendario) {
  const fin = new Date(inicio.getTime() + (DATOS.evento.duracionHoras || 6) * 36e5);
  const primerDia = new Date(inicio.getFullYear(), inicio.getMonth(), 1).getDay();
  const diasMes = new Date(inicio.getFullYear(), inicio.getMonth() + 1, 0).getDate();
  const bandera = '<svg aria-hidden="true"><use href="#ico-bandera" /></svg>';
  let celdas = ["D", "L", "M", "M", "J", "V", "S"].map((d) => `<span class="cal-dia-semana">${d}</span>`).join("");
  celdas += "<span></span>".repeat(primerDia);
  for (let d = 1; d <= diasMes; d++) celdas += d === inicio.getDate() ? `<span class="cal-evento">${bandera}${d}</span>` : `<span>${d}</span>`;
  const mes = inicio.toLocaleDateString("es-MX", { month: "long", year: "numeric" });
  calendario.innerHTML = `<div class="cal-mes">${mes.charAt(0).toUpperCase() + mes.slice(1)}</div><div class="cal-grid">${celdas}</div>`;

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

// Nombres largos: si una palabra no cabe en la portada, el título se achica hasta caber
// shortcut: solo se ajusta al cargar, no al girar el celular; agregar un listener de resize si hiciera falta
document.fonts.ready.then(() => {
  document.querySelectorAll("h1").forEach((h) => {
    let t = parseFloat(getComputedStyle(h).fontSize);
    while (h.scrollWidth > h.clientWidth + 1 && t > 22) h.style.fontSize = (t -= 2) + "px";
  });
});
