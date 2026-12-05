/**
 * <dp-projects-dialog> — modal list of choreographies.
 *
 * Light DOM on purpose: existing CSS classes and data-i18n attributes keep working.
 *
 * API
 *   el.projects = [{ id, title, audio, lyrics?, cover? }]
 *   el.open() / el.close()
 *   event "project-select" — detail: the chosen project
 */
export class DpProjectsDialog extends HTMLElement {
  #projects = [];
  #dialog = null;
  #tiles = null;
  #empty = null;

  connectedCallback() {
    if (this.#dialog) return;
    this.innerHTML = `
      <dialog class="projects-dialog" aria-labelledby="projects-heading">
        <div class="projects-dialog__content">
          <header class="brand">
            <div class="brand-top">
              <div class="brand-copy">
                <h2 class="dp-heading dp-heading--brand" id="projects-heading" data-i18n="projects_title">Choreographies</h2>
              </div>
              <div class="lang-wrap">
                <button type="button" class="dp-btn dp-btn--secondary projects-dialog__close" aria-label="Close" data-i18n-attr="aria-label:projects_close" autofocus>
                  <span aria-hidden="true">×</span>
                </button>
              </div>
            </div>
          </header>
          <p data-i18n="projects_empty" data-role="empty">No projects yet</p>
          <div class="projects-dialog__grid" data-role="tiles" hidden></div>
        </div>
      </dialog>`;
    this.#dialog = this.querySelector('dialog');
    this.#tiles = this.querySelector('[data-role="tiles"]');
    this.#empty = this.querySelector('[data-role="empty"]');
    this.querySelector('.projects-dialog__close').addEventListener('click', () => this.close());
    this.#renderTiles();
  }

  get projects() {
    return this.#projects;
  }

  set projects(list) {
    this.#projects = Array.isArray(list) ? list : [];
    this.#renderTiles();
  }

  open() {
    this.#dialog?.showModal();
  }

  close() {
    this.#dialog?.close();
  }

  #renderTiles() {
    if (!this.#tiles) return;
    const has = this.#projects.length > 0;
    this.#empty.hidden = has;
    this.#tiles.hidden = !has;
    this.#tiles.replaceChildren(...this.#projects.map((project, i) => this.#tile(project, i)));
  }

  #tile(project, index) {
    const tile = document.createElement('button');
    tile.style.setProperty('--i', String(index));
    tile.type = 'button';
    tile.className = 'dp-btn dp-btn--secondary projects-dialog__tile';
    if (project.cover) {
      const cover = document.createElement('img');
      cover.className = 'projects-dialog__cover';
      cover.src = project.cover;
      cover.alt = '';
      tile.append(cover);
    }
    const label = document.createElement('span');
    label.textContent = project.title;
    tile.append(label);
    tile.addEventListener('click', () => {
      this.close();
      this.dispatchEvent(new CustomEvent('project-select', { detail: project, bubbles: true }));
    });
    return tile;
  }
}

if (!customElements.get('dp-projects-dialog')) {
  customElements.define('dp-projects-dialog', DpProjectsDialog);
}
