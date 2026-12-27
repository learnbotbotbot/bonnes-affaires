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

const Acces = {
  code: lire("trouvailles_code"),
  qui: lire("trouvailles_qui") || "Adil",
  retenir(jeton, qui) {
    this.code = jeton; this.qui = qui;
    garder("trouvailles_code", jeton); garder("trouvailles_qui", qui);
    garder("code", JSON.stringify(jeton)); garder("who", JSON.stringify(qui)); // same access for the first page
  },
  sortir() { this.code = ""; oublier("trouvailles_code"); oublier("code"); },
  nom() {
    const u = navigator.userAgent;
    const a = /iPhone/.test(u) ? "iPhone" : /iPad/.test(u) ? "iPad" : /Android/.test(u) ? "Android" : /Windows/.test(u) ? "Windows" : /Mac/.test(u) ? "Mac" : "Appareil";
    const app = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    return a + (app ? ", app installée" : ", navigateur");
  },
  // Values carried by the address: "#e=ticket&a=listing", or a plain anchor.
  ancre() { return new URLSearchParams(location.hash.slice(1)); },
  // Trades the ticket of the address, then takes it out of the address. A device already connected keeps its token.
  async parLien() {
    const h = this.ancre(), billet = h.get("e");
    if (!billet) return;
    h.delete("e");
    history.replaceState(null, "", location.pathname + location.search + (h.size ? "#" + h.toString().replace(/=$/, "") : ""));
    if (/^app-/.test(this.code)) {
      try { if (await rpc("trouvailles_verifier", { p_code: this.code }) === true) return; } catch { return; }
    }
    try { const r = await rpc("trouvailles_entrer", { p_billet: billet, p_nom: this.nom() }); if (r) this.retenir(r.jeton, r.qui); } catch { /* the form is shown */ }
  },
  // Connection form, drawn in the given element.
  formulaire(zone, suite) {
    let qui = this.qui;
    const message = el("div", { class: "etat", role: "status" });
    const choix = ["Adil", "Zoé"].map((n) => el("button", { type: "button", "aria-pressed": String(n === qui), texte: n, clic: () => { qui = n; choix.forEach((b) => b.setAttribute("aria-pressed", String(b.textContent === n))); } }));
    const envoi = el("button", { class: "oui", type: "button", texte: "Recevoir un lien sur mon cell", clic: async () => {
      envoi.disabled = true;
      try {
        const r = await rpc("trouvailles_demander_lien", { p_qui: qui });
        message.textContent = r === "ok" ? `Une notification arrive sur le cell de ${qui}. Touche-la, ou entre ici son code à 6 chiffres.`
          : r === "limite" ? "Trop de demandes. Réessaie dans un quart d'heure." : "Demande refusée.";
        if (r === "ok") chiffres.hidden = false;
      } catch { message.textContent = "Pas de connexion. Réessaie."; }
      setTimeout(() => { envoi.disabled = false; }, 5000);
    } });
    const saisie = el("input", { type: "text", inputmode: "numeric", autocomplete: "one-time-code", maxlength: "7", "aria-label": "Code à 6 chiffres", placeholder: "6 chiffres" });
    const chiffres = el("form", { class: "chiffres", hidden: "" }, [saisie, el("button", { class: "oui", type: "submit", texte: "Entrer" })]);
    chiffres.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      try {
        const r = await rpc("trouvailles_entrer", { p_billet: saisie.value, p_nom: this.nom() });
        if (r) { this.retenir(r.jeton, r.qui); suite(); } else message.textContent = "Code refusé ou expiré. Demande un nouveau lien.";
      } catch { message.textContent = "Pas de connexion. Réessaie."; }
    });
    zone.replaceChildren(el("h2", { texte: "Qui es-tu ?" }), el("div", { class: "choix" }, choix), envoi, message, chiffres);
  },
};
