// Uji komponen V2Editor di jsdom, memakai validator backend asli.
// Jalankan: npm i --no-save vitest jsdom @testing-library/react && BOT_DIR=<folder bot> npx vitest run --environment jsdom e2e/v2editor.test.jsx
import { describe, it, expect, afterEach } from 'vitest';
import { useState } from 'react';
import { render, screen, fireEvent, within, cleanup } from '@testing-library/react';
import { createRequire } from 'node:module';
import { I18nProvider } from '../src/i18n/index.jsx';
import V2Editor from '../src/components/V2Editor.jsx';
import { dangerLabel } from '../src/components/roleDanger.js';
import { useI18n } from '../src/i18n/index.jsx';

const require = createRequire(import.meta.url);
const { validateV2, validateV2Map } = require(process.env.BOT_DIR + '/dashboard/modules/v2.js');

const ROLES = [
  { id: '800000000000000012', name: 'Member', assignable: true, dangerous: false, managed: false, position: 2 },
  { id: '800000000000000011', name: 'Mod', assignable: true, dangerous: true, dangerousPerms: ['Administrator', 'ManageGuild'], managed: false, position: 5 },
];
const spec = { key: 'components', type: 'v2', build: true, preserve: true, max: 40, allow: ['text', 'media', 'separator', 'container', 'row'] };

function Harness({ initial = [], init = {}, probe }) {
  const [value, setValue] = useState(initial);
  const [sib, setSib] = useState({ button_responses: {}, select_responses: {}, ...init });
  probe.get = () => ({ value, sib });
  return (
    <I18nProvider>
      <V2Editor id="c" spec={spec} value={value} onChange={setValue} errors={{}} path="components" resources={{ roles: ROLES }} siblings={sib} onSibling={(k, v) => setSib((s) => ({ ...s, [k]: v }))} />
    </I18nProvider>
  );
}
const add = (name) => fireEvent.click(screen.getAllByRole('button', { name: new RegExp(name, 'i') })[0]);

afterEach(cleanup);
describe('V2Editor interaktif', () => {
  it('membuat tombol pesan dengan respons dan lolos validator backend', () => {
    const probe = {};
    render(<Harness probe={probe} />);
    add('^message button$');
    const label = document.querySelector('input[id$="-l"]');
    fireEvent.change(label, { target: { value: 'Info' } });
    fireEvent.click(screen.getByRole('button', { name: /response \(0\)/i }));
    const resp = document.querySelector('.v2e-resp-body');
    fireEvent.click(within(resp).getAllByRole('button', { name: /^text$/i })[0]);
    fireEvent.change(resp.querySelector('textarea'), { target: { value: 'Halo!' } });
    const { value, sib } = probe.get();
    const cid = value[0].components[0].custom_id;
    expect(cid).toMatch(/^v2_btn_[0-9a-f]{12}$/);
    expect(sib.button_responses[cid]).toEqual([{ type: 10, content: 'Halo!' }]);
    expect(validateV2(value, { allow: spec.allow, preserve: true, build: true, current: [] }).ok).toBe(true);
    expect(validateV2Map(sib.button_responses, {}).ok).toBe(true);
  });

  it('membuat tombol role, role berbahaya tidak ditawarkan', () => {
    const probe = {};
    render(<Harness probe={probe} />);
    add('^role button$');
    const sel = document.querySelector('select[id$="-r"]');
    expect([...sel.options].map((o) => o.textContent)).toEqual(['Member', 'Mod (Dangerous: Administrator, Manage Server)']);
    expect([...sel.options].map((o) => o.disabled)).toEqual([false, true]);
    const cid = probe.get().value[0].components[0].custom_id;
    expect(cid).toMatch(/^v2_btnrole_800000000000000012_[0-9a-f]{8}$/);
  });

  it('membuat menu pilihan dengan respons per opsi', () => {
    const probe = {};
    render(<Harness probe={probe} />);
    add('^select menu$');
    fireEvent.change(document.querySelector('input[id$="-ol0"]'), { target: { value: 'Opsi A' } });
    fireEvent.click(screen.getByRole('button', { name: /response \(0\)/i }));
    const resp = document.querySelector('.v2e-resp-body');
    fireEvent.click(within(resp).getAllByRole('button', { name: /^text$/i })[0]);
    fireEvent.change(resp.querySelector('textarea'), { target: { value: 'Jawab A' } });
    const { value, sib } = probe.get();
    const opt = value[0].components[0].options[0];
    expect(opt.value).toMatch(/^opt_[0-9a-f]{8}$/);
    expect(sib.select_responses[opt.value]).toEqual([{ type: 10, content: 'Jawab A' }]);
    expect(validateV2(value, { allow: spec.allow, preserve: true, build: true, current: [] }).ok).toBe(true);
  });

  it('menu role: menambah role dari daftar', () => {
    const probe = {};
    render(<Harness probe={probe} />);
    add('^role menu$');
    const s = probe.get().value[0].components[0];
    expect(s.options).toEqual([{ label: 'Member', value: ROLES[0].id }]);
  });

  it('tombol lama: respons yang ada bisa diedit', () => {
    const probe = {};
    const initial = [{ type: 1, components: [{ type: 2, custom_id: 'v2_btn_1', style: 1, label: 'Lama' }] }];
    render(<Harness probe={probe} initial={initial} init={{ button_responses: { v2_btn_1: [{ type: 10, content: 'Isi lama' }] } }} />);
    fireEvent.click(screen.getByRole('button', { name: /response \(1\)/i }));
    const ta = document.querySelector('.v2e-resp-body textarea');
    expect(ta.value).toBe('Isi lama');
    fireEvent.change(ta, { target: { value: 'Isi baru' } });
    expect(probe.get().sib.button_responses.v2_btn_1[0].content).toBe('Isi baru');
  });
});

function Label({ role }) { const { t } = useI18n(); return <span data-testid="l">{dangerLabel(role, t) ?? 'none'}</span>; }

describe('dangerLabel', () => {
  const show = (dangerousPerms) => { const r = render(<I18nProvider><Label role={{ dangerousPerms }} /></I18nProvider>); const text = r.getByTestId('l').textContent; r.unmount(); return text; };
  it('nama izin sampai 2, jumlah bila lebih dari 2, kosong bila aman', () => {
    expect(show([])).toBe('none');
    expect(show(['Administrator'])).toBe('Dangerous: Administrator');
    expect(show(['Administrator', 'ManageGuild'])).toBe('Dangerous: Administrator, Manage Server');
    expect(show(['Administrator', 'ManageGuild', 'KickMembers'])).toBe('3 Dangerous Permissions');
  });
});

import FormField from '../src/components/FormField.jsx';

describe('FormField General', () => {
  it('daftar izin berbahaya tampil sebagai kotak centang berlabel dan bisa dikunci', () => {
    const spec = { key: 'dangerous_perms', type: 'flags', values: ['Administrator', 'ManageGuild', 'KickMembers'] };
    const { container } = render(<I18nProvider><FormField mod="general" spec={spec} value={['Administrator']} onChange={() => {}} errors={{}} resources={{ roles: [] }} readOnlyAll /></I18nProvider>);
    expect(screen.getByText('Dangerous permissions')).toBeTruthy();
    expect(screen.getByLabelText('Manage Server')).toBeTruthy();
    expect(container.querySelector('fieldset').disabled).toBe(true);
    expect(screen.getByLabelText('Administrator').checked).toBe(true);
  });
});
