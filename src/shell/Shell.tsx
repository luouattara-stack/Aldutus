import { memo } from 'react';

const Icon = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d={d} />
  </svg>
);

/**
 * Coque de l'application : menu latéral, barre du haut (recherche, création rapide,
 * rappels, calendrier, assistant, profil), zone centrale, navigation du bas,
 * fenêtre de dialogue et notifications toast.
 *
 * Les identifiants (#snav, #view, #dlg…) sont ceux que le moteur des modules remplit.
 * Ce composant est rendu une seule fois (memo, sans props) : React ne touche plus
 * ensuite à son contenu, que le moteur gère.
 */
export const Shell = memo(function Shell() {
  return (
    <>
      <div className="app" id="app">
        <aside id="side">
          <div className="logo">
            <i>A</i>
            <span>
              ADULT<b>US</b>
            </span>
          </div>
          <nav id="snav" aria-label="Modules" />
          <button id="colBtn" className="sm" aria-label="Réduire la barre latérale">
            ⟨
          </button>
        </aside>
        <div>
          <div className="top">
            <div className="srch">
              <Icon d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-3.5-3.5" />
              <input id="q" type="search" placeholder="Rechercher partout (Ctrl+K)" autoComplete="off" aria-label="Recherche globale" />
              <div id="sres" hidden />
            </div>
            <span className="tsp" />
            <button id="qBtn" aria-label="Création rapide" title="Créer (N)">
              ＋<span className="hm">&nbsp;Créer</span>
            </button>
            <button className="ic badge" id="nBtn" aria-label="Rappels et notifications" data-n="0">
              <Icon d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8M10 20a2 2 0 0 0 4 0" />
            </button>
            <button className="ic hm" id="cBtn" aria-label="Calendrier">
              <Icon d="M3 5h18v16H3zM3 10h18M8 3v4M16 3v4" />
            </button>
            <button className="ic" id="aBtn" aria-label="Assistant IA" title="Assistant">
              <Icon d="M12 3l1.8 4.6L18 9.5l-4.2 1.9L12 16l-1.8-4.6L6 9.5l4.2-1.9z" />
            </button>
            <button className="av" id="pBtn" aria-label="Profil et paramètres">
              A
            </button>
            <span id="sync" className="hm">
              Sur cet appareil
            </span>
          </div>
          <main id="view">
            <p style={{ color: 'var(--mute)' }}>Chargement d’Adultus…</p>
          </main>
        </div>
      </div>
      <nav id="bnav" aria-label="Navigation" />
      <div id="toast" aria-live="polite" />
      <dialog id="dlg">
        <form method="dialog" id="dlgF">
          <div className="dh">
            <h3 id="dlgT" />
            <button className="x" value="cancel" formNoValidate aria-label="Fermer">
              ✕
            </button>
          </div>
          <div className="db" id="dlgB" />
          <div className="df" id="dlgA" />
        </form>
      </dialog>
    </>
  );
});
