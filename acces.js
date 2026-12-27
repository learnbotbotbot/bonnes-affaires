// Trouvailles, access shared by all pages: no code to remember. A link in a notification carries a ticket ("#e=...")
// that is traded for this device's own token; the token is then sent wherever the old access code was (p_code).
// Without a link, the page asks for one: it goes to the person's phone, with a 6-digit code for the installed app.
const SB = "https://uyetjvoiwfkdysznzuak.supabase.co";
const CLE = "sb_publishable_RPfbFLOnYw5fI0hBcb6nvw_e40e0h_k";

// The browser may refuse storage (private mode), so every access is guarded.
const lire = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } };
const garder = (k, v) => { try { localStorage.setItem(k, v); } catch { /* not kept, asked again next time */ } };
const oublier = (k) => { try { localStorage.removeItem(k); } catch { /* nothing to do */ } };

async function rpc(nom, corps) {
  const r = await fetch(`${SB}/rest/v1/rpc/${nom}`, {
    method: "POST",
    headers: { apikey: CLE, Authorization: "Bearer " + CLE, "Content-Type": "application/json" },
    body: JSON.stringify(corps),
  });
  if (!r.ok) throw new Error("réseau " + r.status);
  return r.json();
}

// Build an element without ever injecting outside text as HTML (titles come from the web).
function el(tag, props = {}, enfants = []) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === "texte") e.textContent = v;
    else if (k === "clic") e.addEventListener("click", v);
    else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v);
  }
  for (const c of enfants) if (c) e.append(c);
  return e;
}

// The first page used to keep its access under other names, as JSON: still read, so nobody has to connect again.
const ancien = (k) => { try { const v = JSON.parse(lire(k)); return typeof v === "string" ? v : ""; } catch { return ""; } };

const Acces = {
  code: lire("trouvailles_code") || ancien("code"),
  qui: lire("trouvailles_qui") || ancien("who") || "Adil",
  lienRefuse: false, // the link that opened the page was too old (7 days) or already used on 3 devices
  retenir(jeton, qui) {
    this.code = jeton; this.qui = qui; this.lienRefuse = false;
    garder("trouvailles_code", jeton); garder("trouvailles_qui", qui);
    garder("code", JSON.stringify(jeton)); garder("who", JSON.stringify(qui)); // same access for the first page
  },
  sortir() { this.code = ""; oublier("trouvailles_code"); oublier("code"); },
  // Installed on the home screen: on the iPhone it shares nothing with Safari, where notification links open.
  installee() { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch { return false; } },
  nom() {
    const u = navigator.userAgent;
    const a = /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : "Appareil";
    return a + (this.installee() ? ", app installée" : ", navigateur");
  },
  // Values carried by the address: "#e=ticket&a=listing", or a plain anchor.
  ancre() { return new URLSearchParams(location.hash.slice(1)); },
  // Trades the ticket of the address, then takes it out of the address. A device already connected keeps its token.
  async parLien() {
    const h = this.ancre(), billet = h.get("e");
    if (!billet) return;
    h.delete("e");
    const reste = h.toString().replace(/=(&|$)/g, "$1"); // not h.size: Safari knows it only since iOS 17
    try { history.replaceState(null, "", location.pathname + location.search + (reste ? "#" + reste : "")); } catch { /* address left as it is */ }
    if (/^app-/.test(this.code)) {
      try { if (await rpc("trouvailles_verifier", { p_code: this.code }) === true) return; } catch { return; }
    }
    try {
      const r = await rpc("trouvailles_entrer", { p_billet: billet, p_nom: this.nom() });
      if (r) this.retenir(r.jeton, r.qui); else this.lienRefuse = true;
    } catch { /* no network: the form is shown, or the old access goes on */ }
  },
  // Connection form, drawn in the given element.
  formulaire(zone, suite) {
    let qui = this.qui;
    const app = this.installee();
    const message = el("div", { class: "etat", role: "status" });
    const choix = ["Adil", "Zoé"].map((n) => el("button", { class: "bouton", type: "button", "aria-pressed": String(n === qui), texte: n, clic: () => { qui = n; choix.forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === n))); } }));
    const envoi = el("button", { class: "bouton oui", type: "button", texte: "Recevoir un lien sur mon cell", clic: async () => {
      envoi.disabled = true;
      try {
        const r = await rpc("trouvailles_demander_lien", { p_qui: qui });
        message.textContent = r === "ok" ? (app ? `Une notification arrive sur le cell de ${qui}. Lis son code à 6 chiffres et entre-le ici.` : `Une notification arrive sur le cell de ${qui}. Touche-la, ou entre ici son code à 6 chiffres.`)
          : r === "limite" ? "Trop de demandes. Réessaie dans un quart d'heure." : "Demande refusée.";
        if (r === "ok") saisie.focus();
      } catch { message.textContent = "Pas de connexion. Réessaie."; }
      setTimeout(() => { envoi.disabled = false; }, 5000);
    } });
    // Always there: on the iPhone the app may start again while the person goes to read the notification.
    const saisie = el("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "7", id: "chiffres", placeholder: "123 456" });
    const chiffres = el("form", { class: "chiffres" }, [
      el("label", { for: "chiffres", texte: "Code à 6 chiffres reçu dans la notification" }),
      el("div", {}, [saisie, el("button", { class: "bouton", type: "submit", texte: "Entrer" })]),
    ]);
    chiffres.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (saisie.value.replace(/\D/g, "").length !== 6) { message.textContent = "Le code a 6 chiffres."; saisie.focus(); return; }
      try {
        const r = await rpc("trouvailles_entrer", { p_billet: saisie.value, p_nom: this.nom() });
        if (r) { this.retenir(r.jeton, r.qui); suite(); } else message.textContent = "Code refusé ou expiré. Demande un nouveau lien.";
      } catch { message.textContent = "Pas de connexion. Réessaie."; }
    });
    zone.className = "carte";
    zone.replaceChildren(
      el("h2", { texte: "Qui es-tu ?" }),
      this.lienRefuse ? el("p", { class: "erreur", role: "alert", texte: "Ce lien ne sert plus : il a plus de 7 jours ou a déjà connecté 3 appareils. Demandes-en un nouveau." })
        : el("p", { class: "aide", texte: "Pas de code à retenir : un lien arrive sur ton cell et connecte cet appareil." }),
      el("div", { class: "choix" }, choix), envoi, message, chiffres);
  },
};
