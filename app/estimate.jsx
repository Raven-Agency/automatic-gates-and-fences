'use client';

import { useEffect, useRef, useState } from 'react';
import { contacts, intents } from './data';

export function Estimate({ directions, materials }) {
  const [intent, setIntent] = useState('estimate');
  const [type, setType] = useState('');
  const [material, setMaterial] = useState('');
  const [summary, setSummary] = useState('');
  const [copied, setCopied] = useState('');
  const formSection = useRef(null);
  const dialog = useRef(null);
  const submitButton = useRef(null);
  const summaryField = useRef(null);

  useEffect(() => {
    function applySelection(hash, shouldScroll = true) {
      if (!hash.startsWith('#estimate?')) return;
      const selection = new URLSearchParams(hash.slice('#estimate?'.length));
      const nextIntent = selection.get('intent');
      const nextType = selection.get('type');
      const nextMaterial = selection.get('material');
      setIntent(intents.some(({ id }) => id === nextIntent) ? nextIntent : 'estimate');
      if (directions.some(({ id }) => id === nextType)) {
        setType(nextType);
        setMaterial(materials.some(({ id }) => id === nextMaterial) ? nextMaterial : '');
      }
      formSection.current?.focus({ preventScroll: true });
      if (shouldScroll) formSection.current?.scrollIntoView({ behavior: 'instant' });
    }

    function onNavigate(event) {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
      const menu = link.closest('details');
      if (menu) menu.open = false;
      if (!link.hash.startsWith('#estimate?')) return;
      event.preventDefault();
      if (location.hash !== link.hash) history.pushState(null, '', link.hash);
      const navigate = new CustomEvent('kontur:estimate', { cancelable: true });
      applySelection(link.hash, document.dispatchEvent(navigate));
    }

    const onHashChange = () => applySelection(location.hash);
    if (location.hash.startsWith('#estimate?')) onHashChange();
    document.addEventListener('click', onNavigate);
    window.addEventListener('hashchange', onHashChange);
    return () => {
      document.removeEventListener('click', onNavigate);
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [directions, materials]);

  const product = directions.find(({ id }) => id === type);
  const isFence = type === 'fence' || type === 'package';
  const dimension = isFence ? 'Длина ограждения, м' : 'Ширина проёма, м';

  function prepareRequest(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const formatNumber = new Intl.NumberFormat('ru-RU');
    const width = fields.get('width');
    const height = fields.get('height');
    const detail = fields.get('details').trim();
    const finish = materials.find(({ id }) => id === material);
    const request = [
      intents.find(({ id }) => id === intent).label,
      product?.name,
      isFence && finish?.title,
      width && `${isFence ? 'Длина ограждения' : 'Ширина проёма'} — ${formatNumber.format(width)} м`,
      height && `Высота — ${formatNumber.format(height)} м`,
      detail,
    ].filter(Boolean);
    setCopied('');
    setSummary(request.join('\n'));
    dialog.current.showModal();
  }

  async function copyRequest() {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied('Заявка скопирована.');
    } catch {
      summaryField.current.focus();
      summaryField.current.select();
      setCopied('Текст выделен. Скопируйте его с клавиатуры или через меню.');
    }
  }

  const channels = [
    { name: 'Telegram', href: `https://t.me/+${contacts.number}`, note: contacts.demo ? 'Демонстрационный номер' : 'Открыть диалог' },
    { name: 'WhatsApp', href: `https://wa.me/${contacts.number}?text=${encodeURIComponent(summary)}`, note: contacts.demo ? 'Демонстрационный номер · с текстом заявки' : 'Открыть диалог с текстом заявки' },
    { name: 'MAX', href: contacts.maxUrl, note: 'Открыть сайт сервиса' },
  ];

  return <section id="estimate" data-section-id="estimate" className="estimate section-padding" tabIndex={-1} ref={formSection} aria-labelledby="estimate-title">
    <div className="shell estimate-grid">
      <div>
        <h2 id="estimate-title">Рассчитать стоимость</h2>
        <p>Выберите задачу и укажите размеры, если они известны. Точную смету можно составить после замера и выбора комплектации.</p>
        <div className="estimate-range" aria-live="polite">
          <span>{product ? product.name : 'Ориентир для откатных ворот'}</span>
          <strong>{product?.price || directions.find(item => item.id === 'sliding')?.price || 'Уточняется при расчёте'}</strong>
        </div>
      </div>
      <form className="estimate-form" onSubmit={prepareRequest}>
        <div className="field-pair">
          <label>Задача<select value={intent} onChange={(event) => setIntent(event.target.value)}>{intents.map(({ id, label }) => <option value={id} key={id}>{label}</option>)}</select></label>
          <label>Вид работ<select value={type} onChange={(event) => { setType(event.target.value); setMaterial(''); }} required={intent === 'estimate'}>
            <option value="">Выберите направление</option>
            {directions.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}
          </select></label>
        </div>
        {isFence && <label>Материал<select value={material} onChange={(event) => setMaterial(event.target.value)}>
          <option value="">Нужно подобрать</option>{materials.map(({ id, title }) => <option value={id} key={id}>{title}</option>)}
        </select></label>}
        <div className="field-pair">
          <label>{dimension}<input key={dimension} name="width" type="number" step="any" min="0.01" inputMode="decimal" placeholder="Например, 4" /></label>
          <label>Высота, м<input name="height" type="number" step="any" min="0.01" inputMode="decimal" placeholder="Например, 2" /></label>
        </div>
        <label>Комментарий <span className="optional">по желанию</span>
          <textarea name="details" rows="3" maxLength={1000} placeholder="Материал, автоматика, демонтаж или другие детали" />
        </label>
        <button ref={submitButton} className="action" type="submit">Подготовить заявку <span aria-hidden="true">↗</span></button>
      </form>
    </div>

    <dialog ref={dialog} className="contact-dialog" aria-labelledby="dialog-title" data-section-id="contact-dialog" onClose={() => submitButton.current?.focus()}>
      <div className="dialog-heading">
        <h2 id="dialog-title">Как вам удобнее связаться?</h2>
        <button type="button" className="close" aria-label="Закрыть" onClick={() => dialog.current.close()} autoFocus>
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
      </div>
      {contacts.demo && <p className="dialog-note">Демонстрационный режим. Вы можете скопировать заявку. Сайт её не отправляет.</p>}
      <textarea ref={summaryField} rows="5" className="summary" aria-label="Текст заявки" readOnly value={summary} />
      <button type="button" onClick={copyRequest} className="action">Скопировать заявку</button>
      <p className="copy-status" role="status">{copied}</p>
      <div className="channels">{channels.map(({ name, href, note }) =>
        <a key={name} href={href} target="_blank" rel="noopener noreferrer"><strong>{name}</strong><span>{note}</span><span aria-hidden="true">↗</span></a>
      )}</div>
    </dialog>
  </section>;
}
