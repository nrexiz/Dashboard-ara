// Form "Tambah" dari ContentManager, payloadnya diperiksa validator backend asli.
// Jalankan: BOT_DIR=<folder bot> npx vitest run --environment jsdom e2e/create.test.jsx
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { createRequire } from 'node:module';
import { I18nProvider } from '../src/i18n/index.jsx';
import { ToastProvider } from '../src/components/Feedback.jsx';
import { GuildContext } from '../src/pages/guildContext.js';
import ContentManager from '../src/components/ContentManager.jsx';
import Tabs from '../src/components/Tabs.jsx';

const require = createRequire(import.meta.url);
const { createContentService, crossRules } = require(process.env.BOT_DIR + '/dashboard/content/service.js');
const { findCollection } = require(process.env.BOT_DIR + '/dashboard/content/definitions.js');
const { validatePatch } = require(process.env.BOT_DIR + '/dashboard/modules/validate.js');
const defs = createContentService({ deps: {} }).definitions();

const CH = '700000000000000002';
const ROLE = '800000000000000012';
const channels = [{ id: CH, name: 'welcome', type: 'text', botCanSend: true, botCanView: true, position: 1 }];
const roles = [{ id: ROLE, name: 'Member', assignable: true, position: 2 }];

let posted;
function open(cid, items = []) {
  posted = null;
  globalThis.fetch = vi.fn(async (url, init) => {
    if (init.method === 'POST') posted = { url, body: JSON.parse(init.body) };
    const data = init.method === 'GET' ? { ...defs.find((d) => d.id === cid), items } : { item: { ...items[0], ...posted.body, id: '1' } };
    return { ok: true, status: 200, json: async () => data };
  });
  render(
    <MemoryRouter><I18nProvider><ToastProvider>
      <GuildContext.Provider value={{ guildId: `g-${cid}-${Math.random()}`, overview: { resources: { channels, roles } } }}>
        <ContentManager collection={cid} />
      </GuildContext.Provider>
    </ToastProvider></I18nProvider></MemoryRouter>,
  );
}
const type = (id, value) => fireEvent.change(document.getElementById(id), { target: { value } });
const submit = () => fireEvent.submit(document.querySelector('form'));
const invalid = (cid) => (validatePatch(findCollection(cid), posted.body, { roles, channels }).errors || []).map((e) => e.field).sort();
// Channel dan hadiah sengaja dibiarkan kosong: hanya itu yang boleh ditolak.
const EMPTY = { giveaways: ['channel_id', 'prize'], ticketpanels: [], rrpanels: ['channel_id'], v2: [] };

window.matchMedia ||= () => ({ matches: true, addEventListener() {}, removeEventListener() {} });
Element.prototype.scrollTo ||= () => {};
afterEach(cleanup);

describe('form tambah', () => {
  for (const cid of ['giveaways', 'ticketpanels', 'rrpanels', 'v2']) {
    it(`${cid}: tombol Tambah membuka form dan payload hanya berisi field yang dikenal`, async () => {
      open(cid);
      fireEvent.click(await screen.findByRole('button', { name: /^(add|tambah)/i }));
      if (cid === 'ticketpanels') {
        type('fld-ticketpanels-name', 'Bantuan');
        fireEvent.click(screen.getByRole('button', { name: /add item|tambah item|add|tambah/i }));
        type('fld-ticketpanels-questions-0--question', 'Masalah');
      }
      submit();
      await waitFor(() => expect(posted).toBeTruthy());
      expect(posted.url).toContain(`/content/${cid}`);
      expect(invalid(cid)).toEqual(EMPTY[cid]);
      if (cid === 'ticketpanels') expect(crossRules(findCollection(cid), validatePatch(findCollection(cid), posted.body, { roles, channels }).value, { isNew: true })).toEqual([]);
      if (cid === 'giveaways') expect(posted.body.duration_min).toBe(60);
    });
  }

  it('giveaway selesai: tombol Reroll memanggil aksi dan Edit dikunci', async () => {
    open('giveaways', [{ id: '100000000000000001', prize: 'Nitro', status: 'ended', channel_id: CH, winners_count: 1, participants: 3 }]);
    fireEvent.click(await screen.findByRole('button', { name: /reroll/i }));
    expect(posted).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /confirm|yakin/i }));
    await waitFor(() => expect(posted?.url).toContain('/100000000000000001/reroll'));
    expect(screen.getByRole('button', { name: /^edit/i }).disabled).toBe(true);
  });

  it('titik penanda hanya ada di tab aktif', () => {
    render(<Tabs items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]} value="b" onChange={() => {}} label="x" />);
    const tabs = screen.getAllByRole('tab');
    expect(tabs.map((t) => !!t.querySelector('.tab-dot'))).toEqual([false, true]);
  });
});
