import './album.css';

const limit = 24;
type Photo = { id: string; time: number; place: string; jpeg: Blob; thumb: Blob };
const date = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});
function openRoll(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('porto-lume-photos', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('roll', { keyPath: 'id' });
    request.onerror = () => reject(request.error);
    request.onblocked = () => reject(new Error('Blocked'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}
// Wait for commit: a successful request can still roll back on quota failure.
function change(db: IDBDatabase, p: Photo, remove = false): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction('roll', 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
    const store = tx.objectStore('roll');
    if (remove) store.delete(p.id);
    else {
      const count = store.count();
      count.onsuccess = () => {
        if (count.result >= limit) tx.abort();
        else store.add(p);
      };
    }
  });
}
function encode(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (blob) => (blob?.type === 'image/jpeg' ? resolve(blob) : reject(new Error('JPEG unavailable'))),
      'image/jpeg',
      0.9,
    ),
  );
}
// Copy the WebGL buffer before the browser clears it at the end of this frame.
async function snapshot(canvas: HTMLCanvasElement, place: string): Promise<Photo> {
  const time = Date.now();
  const id = `${time}-${Math.random().toString(36).slice(2)}`;
  const copy = document.createElement('canvas');
  const scale = Math.min(1, 1920 / Math.max(canvas.width, canvas.height));
  copy.width = Math.round(canvas.width * scale);
  copy.height = Math.round(canvas.height * scale);
  copy.getContext('2d', { alpha: false })!.drawImage(canvas, 0, 0, copy.width, copy.height);
  const small = document.createElement('canvas');
  small.width = small.height = 256;
  const side = Math.min(copy.width, copy.height);
  small
    .getContext('2d')!
    .drawImage(copy, (copy.width - side) / 2, (copy.height - side) / 2, side, side, 0, 0, 256, 256);
  const [jpeg, thumb] = await Promise.all([encode(copy), encode(small)]);
  return { id, time, place, jpeg, thumb };
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, style: string, text = '') {
  const node = document.createElement(tag);
  node.className = `album-${style}`;
  node.textContent = text;
  return node;
}
function button(action: string, label: string, click: () => void, text = label) {
  const node = el('button', action, text);
  node.type = 'button';
  node.dataset.album = action;
  node.setAttribute('aria-label', label);
  node.onclick = click;
  return node;
}
function image(blob: Blob, alt: string) {
  const img = el('img', 'image');
  img.alt = alt;
  const url = URL.createObjectURL(blob);
  img.onload = img.onerror = () => URL.revokeObjectURL(url);
  img.src = url;
  return img;
}
function download(p: Photo) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(p.jpeg);
  link.download = `Porto-Lume-${p.id}.jpg`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
export class Album {
  private photos: Photo[] = [];
  private temporary = new Set<string>();
  private db?: IDBDatabase;
  private pending?: Promise<void>;
  private root!: HTMLElement;
  private host!: HTMLElement;
  private error = '';
  constructor(
    private capture: () => HTMLCanvasElement,
    private place: () => string,
  ) {}
  private async load() {
    try {
      const db = await openRoll();
      const photos = await new Promise<Photo[]>((resolve, reject) => {
        const read = db.transaction('roll').objectStore('roll').getAll(undefined, limit);
        read.onsuccess = () => resolve(read.result);
        read.onerror = () => reject(read.error);
      });
      this.photos = photos
        .filter(
          (p) =>
            p &&
            typeof p.id === 'string' &&
            typeof p.place === 'string' &&
            Number.isFinite(new Date(p.time).getTime()) &&
            p.jpeg instanceof Blob &&
            p.thumb instanceof Blob,
        )
        .sort((a, b) => b.time - a.time);
      this.db = db;
    } catch {
      this.db = undefined;
    }
  }
  show(host: HTMLElement, take = false): void {
    this.host = host;
    this.root = el('section', 'roll');
    host.replaceChildren(this.root);
    this.pending ??= this.load();
    if (take) this.take();
    else this.wait('Opening camera roll…', this.pending);
  }
  private wait(text: string, task: Promise<void | Photo>) {
    const root = this.root;
    const previous = this.pending;
    const status = el('div', 'note', text);
    status.role = 'status';
    root.replaceChildren(status);
    this.pending = task.then(
      (photo) => {
        if (root === this.root) this.render(photo || undefined);
      },
      async () => {
        // A failed first capture must still let the saved roll finish loading.
        await previous;
        this.error = 'Could not take this photo. Try again.';
        if (root === this.root) this.render();
      },
    );
  }
  private async save() {
    // Start capture synchronously even when the database is still opening.
    const [photo] = await Promise.all([snapshot(this.capture(), this.place()), this.pending]);
    if (this.photos.length >= limit) return;
    try {
      if (this.db) await change(this.db, photo);
      else this.temporary.add(photo.id);
    } catch {
      this.temporary.add(photo.id);
    }
    this.photos.unshift(photo);
    return photo;
  }
  private take() {
    this.error = '';
    this.wait('Developing photo…', this.save());
  }
  private async remove(photo: Photo) {
    try {
      if (this.db && !this.temporary.has(photo.id)) await change(this.db, photo, true);
      this.temporary.delete(photo.id);
      this.photos = this.photos.filter((p) => p !== photo);
      this.error = '';
    } catch {
      this.error = 'Could not delete this photo. Check browser storage and try again.';
      return photo;
    }
  }
  private render(photo?: Photo, confirm = false) {
    const root = this.root;
    root.replaceChildren();
    this.host.scrollTop = 0;
    const bar = el('div', 'bar');
    const count = el('span', 'count', `${this.photos.length} / ${limit}`);
    const take = button('take', 'Take photo', () => this.take());
    take.innerHTML =
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 6h4l2-3h6l2 3h4q1 0 1 2v11H2V8q0-2 1-2Z"/><circle cx="12" cy="12" r="4"/></svg>Take photo';
    take.disabled = this.photos.length >= limit;
    bar.append(
      photo
        ? button(
            'browse',
            'Back to camera roll',
            () => {
              this.error = '';
              this.render();
            },
            '‹ Roll',
          )
        : el('strong', 'title', 'Camera roll'),
      count,
      take,
    );
    root.append(bar);
    const notice = (text: string) => {
      const note = el('div', 'warning', text);
      note.role = 'status';
      root.append(note);
    };
    if (this.error) notice(this.error);
    if (!this.db) notice('Browser storage unavailable. Download photos before leaving this page.');
    else if (photo ? this.temporary.has(photo.id) : this.temporary.size)
      notice('Storage full or unavailable. Download temporary photos before leaving.');
    if (take.disabled) notice('Roll full. Delete a photo to make room.');
    if (photo) {
      const details = el('div', 'details');
      details.append(el('strong', 'place', photo.place), el('span', 'date', date.format(photo.time)));
      const actions = el('div', 'actions');
      root.append(details, actions);
      if (confirm) {
        const cancel = button('cancel', 'Cancel deletion', () => this.render(photo), 'Cancel');
        actions.append(
          cancel,
          button(
            'confirm',
            'Confirm deletion',
            () => this.wait('Deleting…', this.remove(photo)),
            'Delete forever',
          ),
        );
        details.replaceChildren(el('strong', 'place', 'Permanently delete this photo?'));
        cancel.focus({ preventScroll: true });
      } else {
        actions.append(
          button('download', 'Download JPEG', () => download(photo)),
          button('delete', 'Delete photo', () => this.render(photo, true), 'Delete'),
        );
      }
      root.append(image(photo.jpeg, `Porto Lume · ${photo.place}`));
    } else if (this.photos.length) {
      const grid = el('div', 'grid');
      for (const p of this.photos) {
        const tile = button('view', `View ${p.place}, ${date.format(p.time)}`, () => this.render(p), '');
        tile.dataset.photoId = p.id;
        tile.append(image(p.thumb, ''), el('span', 'caption', p.place));
        if (this.temporary.has(p.id)) tile.append(el('span', 'badge', 'Temporary'));
        grid.append(tile);
      }
      root.append(grid);
    } else {
      const empty = el('div', 'empty');
      empty.innerHTML =
        '<svg aria-hidden="true" viewBox="0 0 180 84"><circle cx="121" cy="29" r="21" fill="#ffca60"/><path fill="#218385" d="M10 60 50 26l23 19 17-11 37 26Z"/><path fill="#80e4cf" d="M55 56h29L56 20zm-4 0V36L33 56zm-20 4h56l-9 7H39z"/><path stroke="#80e4cf" stroke-width="2" d="M91 63h73M22 72h113m-79 6h49"/></svg><strong>Your first view of Porto Lume</strong><span>Take a photo of the city from here.</span>';
      root.append(empty);
    }
    root.append(el('div', 'note', 'Photos stay in this browser, separate from game saves.'));
  }
}
