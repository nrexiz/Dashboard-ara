import { Link } from 'react-router-dom';
import { useI18n } from '../i18n/index.jsx';
import { EmptyState } from '../components/Feedback.jsx';
import { LangButton } from '../components/Shell.jsx';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <main className="page-narrow">
      <EmptyState title={t('notfound.title')} image="vermeil-wow" action={<div className="actions"><Link className="btn" to="/servers">{t('notfound.home')}</Link><LangButton /></div>}>
        {t('notfound.body')}
      </EmptyState>
    </main>
  );
}
