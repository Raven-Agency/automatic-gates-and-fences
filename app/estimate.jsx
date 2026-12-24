'use client';

import { useEffect, useRef, useState } from 'react';
import { contacts, intents as baseIntents } from './data';
const DEVICE_INTENTS=[{id:'estimate',label:'Подбор оборудования'},{id:'measure',label:'Уточнить модель'},{id:'automation',label:'Проверить совместимость'},{id:'consultation',label:'Консультация'}];
const FENCE_INTENTS=[{id:'estimate',label:'Запрос комплектации'},{id:'measure',label:'Уточнить размеры'},{id:'automation',label:'Совместимость со въездом'},{id:'consultation',label:'Консультация'}];

export function Estimate({ directions, materials, profile = null }) {
  const isDevice = profile?.mode==='remote'||profile?.mode==='drive';
  const isFenceProfile = profile && ['fence','retail','louver','metal'].includes(profile.mode);
  const intents = isDevice ? DEVICE_INTENTS : isFenceProfile ? FENCE_INTENTS : baseIntents;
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
  }, [directions, materials, intents]);

  const product = directions.find(({ id }) => id === type);
  const isFence = !isDevice && (isFenceProfile || type === 'fence' || type === 'package');
  const withMaterial = isFence || (isDevice && type==='fence');
  const dimension = isFence ? 'Длина ограждения, м' : 'Ширина проёма, м';

  function prepareRequest(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const formatNumber = new Intl.NumberFormat('ru-RU');
    const width = fields.get('width');
    const height = fields.get('height');
    const detail = fields.get('details').trim();
    const model = String(fields.get('model') || '').trim();
    const count = fields.get('count');
    const finish = materials.find(({ id }) => id === material);
    const request = [
      ...(profile ? [profile.name, 'Демонстрационный черновик, не отправлен'] : []),
      intents.find(({ id }) => id === intent).label,
      product?.name,
      profile && product?.illustrative && 'Вариант для примера; уточнить наличие и применимость.',
      withMaterial && finish?.title,
      width && `${isFence ? 'Длина ограждения' : 'Ширина проёма'} — ${formatNumber.format(width)} м`,
      height && `Высота — ${formatNumber.format(height)} м`,
      model && `Модель: ${model}`,
      count && `Количество: ${formatNumber.format(count)} шт.`,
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

  const channels = profile ? [
    ...(profile.official ? [{name:'Сайт',href:profile.official,note:'Открыть сайт организации'}] : []),
    ...(profile.map ? [{name:'Карточка',href:profile.map,note:'Открыть публичную карточку организации'}] : []),
  ] : [
    { name: 'Telegram', href: `https://t.me/+${contacts.number}`, note: contacts.demo ? 'Демонстрационный номер' : 'Открыть диалог' },
    { name: 'WhatsApp', href: `https://wa.me/${contacts.number}?text=${encodeURIComponent(summary)}`, note: contacts.demo ? 'Демонстрационный номер · с текстом заявки' : 'Открыть диалог с текстом заявки' },
    { name: 'MAX', href: contacts.maxUrl, note: 'Открыть сайт сервиса' },
  ];

  return <section id="estimate" data-section-id="estimate" className="estimate section-padding" tabIndex={-1} ref={formSection} aria-labelledby="estimate-title">
    <div className="shell estimate-grid">
      <div>
        <h2 id="estimate-title">{profile?.form || "Рассчитать стоимость"}</h2>
        <p>{profile ? (isDevice ? "Укажите модель и количество, если известны; уточните совместимость у специалиста." : "Выберите направление и укажите размеры, если известны."): "Выберите задачу и укажите размеры, если они известны. Точную смету можно составить после замера и выбора комплектации."}</p>{profile && <p className="client-mode-note">{profile.advice}</p>}
        <div className="estimate-range" aria-live="polite">
          <span>{product ? product.name+(profile&&product.illustrative?' *':'') : profile ? 'Пример запроса' : 'Ориентир для откатных ворот'}</span>
          <strong>{profile ? ((product?.price || directions[0]?.price || 'Пример запроса').startsWith('*') ? (product?.price || directions[0]?.price) : (product?.price || directions[0]?.price || 'Пример запроса') + ' *') : product?.price || directions.find(item => item.id === 'sliding')?.price || 'Уточняется при расчёте'}</strong>
        </div>
      </div>
      <form className="estimate-form" onSubmit={prepareRequest}>
        <div className="field-pair">
          <label>Задача<select value={intent} onChange={(event) => setIntent(event.target.value)}>{intents.map(({ id, label }) => <option value={id} key={id}>{label}</option>)}</select></label>
          <label>Вид работ<select value={type} onChange={(event) => { setType(event.target.value); setMaterial(''); }} required={intent === 'estimate'}>
            <option value="">Выберите направление</option>
            {directions.map(({ id, name, illustrative }) => <option value={id} key={id}>{name}{profile&&illustrative?" *":""}</option>)}
          </select></label>
        </div>
        {withMaterial && <label>{isDevice ? "Тип заполнения имеющихся ворот" : "Материал"}<select value={material} onChange={(event) => setMaterial(event.target.value)}>
          <option value="">Нужно подобрать</option>{materials.map(({ id, title, illustrative }) => <option value={id} key={id}>{title}{profile&&illustrative?" *":""}</option>)}
        </select></label>}
        {isDevice ? <div className="field-pair">
          <label>Модель устройства<input name="model" type="text" maxLength={100} placeholder="Если известна" /></label>
          <label>Количество, шт.<input name="count" type="number" step="1" min="1" max="100" inputMode="numeric" placeholder="Например, 1" /></label>
        </div> : <div className="field-pair">
          <label>{dimension}<input key={dimension} name="width" type="number" step="any" min="0.01" inputMode="decimal" placeholder="Например, 4" /></label>
          <label>Высота, м<input name="height" type="number" step="any" min="0.01" inputMode="decimal" placeholder="Например, 2" /></label>
        </div>}
        <label>Комментарий <span className="optional">по желанию</span>
          <textarea name="details" rows="3" maxLength={1000} placeholder={isDevice ? "Ваша задача и известные сведения об устройстве" : "Материал, автоматика, демонтаж или другие детали"} />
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
      {(profile || contacts.demo) && <p className="dialog-note">Демонстрационный режим. Вы можете скопировать заявку. Сайт её не отправляет.</p>}
      <textarea ref={summaryField} rows="5" className="summary" aria-label="Текст заявки" readOnly value={summary} />
      <button type="button" onClick={copyRequest} className="action">Скопировать заявку</button>
      <p className="copy-status" role="status">{copied}</p>
      <div className="channels">{profile && channels.length===0 && <p className="dialog-note">Для этой демонстрации не задан подтверждённый канал. Скопируйте текст локально.</p>}{channels.map(({ name, href, note }) =>
        <a key={name} href={href} target="_blank" rel="noopener noreferrer"><strong>{name}</strong><span>{note}</span><span aria-hidden="true">↗</span></a>
      )}</div>
    </dialog>
  </section>;
}
