import { useI18n } from '../i18n/index.jsx';
import { StickyToast, ToastIcon } from './Toast.jsx';

export const AUTOSAVE_MS = 7000;

/**
 * Kartu autosave memakai gaya toast tetapi tidak bisa digeser: tombol Batal adalah satu-satunya
 * cara menghentikan hitung mundur. `state`: counting | saving | paused | failed.
 */
export default function AutosaveCard({ state, seconds, run, name, onCancel, onSaveNow, onDiscard }) {
  const { t } = useI18n();
  const counting = state === 'counting';
  const kind = state === 'failed' ? 'error' : state === 'paused' ? 'info' : 'clock';

  const title = {
    counting: t('ui.autosave.title', { s: seconds }),
    saving: t('ui.autosave.saving', { name }),
    paused: t('ui.autosave.pausedTitle'),
    failed: t('ui.autosave.failedTitle'),
  }[state];
  const body = { counting: t('ui.autosave.body', { name }), paused: t('ui.autosave.pausedBody'), failed: t('ui.autosave.failedBody') }[state];

  return (
    <StickyToast>
      <div className={`toast-card autosave ${kind}`} role="group" aria-label={t('ui.autosave.region')}>
        <span className="toast-icon" aria-hidden="true"><ToastIcon kind={kind} /></span>
        <span className="toast-text">
          <strong aria-hidden={counting || undefined}>{title}</strong>
          {body ? <small>{body}</small> : null}
          {counting ? <span className="sr-only" role="status">{t('ui.autosave.title', { s: AUTOSAVE_MS / 1000 })}</span> : null}
        </span>
        {state !== 'saving' ? (
          <span className="toast-actions">
            {counting ? (
              <>
                <button type="button" className="toast-btn" onClick={onCancel}>{t('ui.autosave.cancel')}</button>
                <button type="button" className="toast-btn solid" onClick={onSaveNow}>{t('ui.autosave.saveNow')}</button>
              </>
            ) : (
              <>
                <button type="button" className="toast-btn" onClick={onDiscard}>{t('ui.autosave.discard')}</button>
                <button type="button" className="toast-btn solid" onClick={onSaveNow}>{t('ui.autosave.save')}</button>
              </>
            )}
          </span>
        ) : null}
        {counting ? <span key={run} className="toast-bar" style={{ animationDuration: `${AUTOSAVE_MS}ms` }} aria-hidden="true" /> : null}
      </div>
    </StickyToast>
  );
}
