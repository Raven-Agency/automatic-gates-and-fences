import { contacts, directions as baseDirections, materials as baseMaterials, projects as baseProjects, reviews as baseReviews } from './data';
import { Estimate } from './estimate';
import { Motion } from './motion';

const assets = '/assets/';

function Arrow({ diagonal = false }) {
  return <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    {diagonal ? <path d="M5 19 19 5M8 5h11v11" /> : <path d="M3 12h17m-6-6 6 6-6 6" />}
  </svg>;
}

function Art({ name, className = '', loading = 'lazy', priority }) {
  return <img className={className} data-object-id={name} src={assets + name + '.webp'} loading={loading} fetchPriority={priority} alt="" draggable="false" />;
}

function Action({ children, href, light = false, secondary = false }) {
  return <a className={`action ${light ? 'action-light' : ''} ${secondary ? 'action-link' : ''}`} href={href}>{children}<Arrow diagonal /></a>;
}

const baseNav = [
  ['Каталог', '#catalog'],
  ['Автоматика', '#automation'],
  ['Этапы', '#process'],
];

const baseCategories = [
  ['Ворота', 'swing', '#catalog'],
  ['Ограждения', 'picket', '#fences'],
  ['Автоматика', 'drive', '#automation'],
];

const baseSteps = [
  ['Заявка и предварительный расчёт', 'Уточняем задачу, размеры и желаемую комплектацию.'],
  ['Замер на объекте', 'Проверяем проём, место для открывания, грунт и подвод питания.'],
  ['Смета и договор', 'Согласовываем конструкцию, материалы, автоматику, сроки и состав работ.'],
  ['Изготовление и монтаж', 'Комплектуем заказ, монтируем конструкцию, подключаем и настраиваем привод.'],
  ['Сдача и обслуживание', 'Проверяем работу ворот и объясняем порядок пользования и обслуживания.'],
];

function Brand({ profile, loader = false }) {
  if (!profile) return <img src="/assets/kontur.svg" width="211" height="32" alt="КОНТУР" />;
  return profile.logo ? <img className="client-brand-image" src={profile.logo} alt={profile.name} width="211" height="90" /> : <span className="client-wordmark">{profile.name}</span>;
}
export function Site({ profile = null }) {
  const { directions = baseDirections, materials = baseMaterials, projects = baseProjects, reviews = baseReviews, categories = baseCategories, steps = baseSteps } = profile || {};
  const name = profile?.name || 'Контур', sections = profile?.sections;
  const nav = profile ? [['Каталог','#catalog'],[profile.mode === 'gate' || profile.mode === 'drive' ? 'Автоматика' : 'Совместимость','#automation'],['Этапы','#process']] : baseNav;
  const priceLine = profile?.priceLine || ['Откатные ворота с автоматикой под ключ','automatic'];
  const fenceRows = profile?.fenceRows || ['fence','package'];
  const autoId = profile?.automationId || 'drive';
  const displayPrice = item => profile ? (item?.price?.startsWith('*') ? item.price : ((item?.price || 'Пример запроса') + ' *')) : item?.price;
  const label = item => item.name + (profile && item.illustrative ? ' *' : '');
  const idLink = (id, intent) => '#estimate?' + (intent ? 'intent='+intent+'&' : '')+ 'type='+id;
  return <>
    <Motion />
    <div className="motion-loader" role="status">
      <Brand profile={profile} loader />
      <span>Подготавливаем страницу</span>
    </div>
    <a className="skip" href="#main">Перейти к содержанию</a>
    <div className="utility"><div className="shell">{profile?.focus || "Ворота, заборы и автоматика"}</div></div>
    <header className="header"><div className="shell header-grid">
      <nav aria-label="Основное меню" className="desktop-nav">{nav.map(([title, link]) => <a key={link} href={link}>{title}</a>)}</nav>
      <details className="mobile-menu"><summary><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18" /></svg><span>Меню</span></summary>
        <nav aria-label="Мобильное меню">{[...nav, ['Контакты', '#contacts']].map(([title, link]) => <a key={link} href={link}>{title}</a>)}</nav>
      </details>
      <a className="wordmark" href="#top" aria-label={name+" — на первый экран"}><Brand profile={profile} /></a>
      <div className="header-utility"><a href="#contacts">Контакты</a><a href="#estimate" className="header-estimate">Расчёт <Arrow diagonal /></a></div>
    </div></header>

    <main id="main">
      <section id="top" className="hero" data-section-id="hero" aria-labelledby="hero-title">
        <div className="hero-scene">
          <div className="hero-note hero-note-left" data-layer-id="left-copy">{profile ? <>{profile.left[0]}<br />{profile.left[1]}</> : <>Изготовление<br />и монтаж</>}</div>
          <h1 id="hero-title" className="hero-title"><span className="visually-hidden">{profile?.hero || "Ворота"}</span><img src={profile ? "/assets/"+profile.heroAsset+".svg" : "/assets/vorota.svg"} alt="" width="900" height="175" fetchPriority="high" /></h1>
          <div className="hero-art" data-layer-id="foreground" data-hero-scene={profile?.heroScene}>
            {profile?.heroScene === 'sectional-v1' ? <picture data-object-id="sectional-gate">
              <img src="/assets/sectional-hero-closed.webp" alt="" width="1280" height="854" fetchPriority="high" draggable="false" />
            </picture> : <picture data-object-id="driveway-gate">
              <source media="(max-width: 700px)" srcSet="/assets/motion/hero-mobile-unified.webp" width="760" height="570" />
              <img src="/assets/motion/hero-desktop-unified.webp" alt="" width="1440" height="960" fetchPriority="high" draggable="false" />
            </picture>}
            {profile?.heroAccessory === 'garden-bed' && <div className="hero-garden-context" aria-hidden="true"><img src="/assets/garden-bed.webp" alt="" draggable="false" /></div>}
          </div>
          <div className="hero-actions" data-layer-id="actions">
            <Action href="#estimate">{profile?.primary || "Рассчитать стоимость"}</Action>
            <Action href="#directions" secondary>Смотреть варианты</Action>
          </div>
          <button type="button" className="motion-switch" aria-label="Пауза движения ворот" aria-pressed="false" title="Приостановить движение ворот" hidden>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path className="pause-mark" d="M8 5v14m8-14v14"/><path className="play-mark" d="m8 5 10 7-10 7Z"/></svg>
          </button>
          <div className="hero-note hero-note-right" data-layer-id="right-copy">{profile?.heroContext ? <>{profile.heroContext[0]}<br />{profile.heroContext[1]}</> : profile ? <>Условный<br />пример въезда</> : <>Для дома<br />и бизнеса</>}</div>
        </div>
      </section>

      <nav id="directions" className="rail" data-section-id="directions" aria-label="Направления">
        <div className="shell rail-grid">{categories.map(([label, image, target]) => <a href={target} className="rail-item" key={label}>
          <Art name={image} /><span>{label}<Arrow /></span>
        </a>)}</div>
      </nav>

      <div className="workshop-edge"><section className="workshop" data-section-id="workshop" aria-labelledby="workshop-title">
        <Art name={profile?.workshopAsset || "workshop"} />
        <div className="shell workshop-inner"><div className="workshop-copy">
          <h2 id="workshop-title">{profile ? profile.intro : <>Изготовление<br /> и монтаж</>}</h2>
          <p>{profile?.description || "Замеряем участок, изготавливаем конструкцию, монтируем и настраиваем автоматику."}</p>{profile && <p className="client-disclosure">Независимый демонстрационный макет. Изображения условные, не фотографии объектов организации.</p>}
          <Action href={profile ? "#estimate?intent=consultation" : "#estimate?intent=measure"}>{profile ? "Уточнить задачу" : "Вызвать замерщика"}</Action>
        </div></div>
      </section>

      </div>
      <div className="motion-track">
      <div className="motion-stage" tabIndex={-1}>
      <div className="bench-ground bench-stone" aria-hidden="true" /><div className="bench-ground bench-charcoal" aria-hidden="true" />
      <section id="catalog" className="catalog section-padding" data-section-id="catalog" tabIndex={-1}>
        <div className="shell">
          <div className="section-head"><h2>{sections?.catalog || "Ворота и калитки"}</h2><a href="#estimate" className="text-link">{profile ? "Подготовить запрос" : "Подобрать конструкцию"} <Arrow /></a></div>
          <div className="catalog-grid">{directions.filter(item => item.detail).map(({ id, name, detail, price, image, illustrative }) => <article className="product" key={id}>
            <div className="product-image"><Art name={image || id} /></div>
            <div className="product-copy"><h3>{label({name,illustrative})}</h3><p>{detail}</p></div>
            <div className="product-price"><span>{displayPrice({price})}</span><a href={`#estimate?type=${id}`} aria-label={`${profile?"Подготовить запрос":"Рассчитать стоимость"} — ${name}`}><Arrow diagonal /></a></div>
          </article>)}</div>
          {profile && <p className="client-disclosure">* — демонстрационные варианты и ориентиры, не подтверждённые компанией. Иллюстрации показывают принцип устройства, не конкретный товар.</p>}
          <div className="price-line"><span>{priceLine[0]}</span><strong>{displayPrice(directions.find(item => item.id === priceLine[1]))}</strong><a href={idLink(priceLine[1])} className="text-link">{profile ? "Подготовить запрос" : "Запросить расчёт"} <Arrow /></a></div>
          <a className="pin-keyboard-link" href="#fences">{profile ? "Перейти к материалам и типам" : "Перейти к заборам и материалам"}</a>
        </div>
      </section>

      <section id="fences" className="fences section-padding" data-section-id="fences" tabIndex={-1}>
        <div className="shell">
          <a className="pin-keyboard-link pin-keyboard-back" href="#catalog">{profile ? "Вернуться к вариантам" : "Вернуться к воротам и калиткам"}</a>
          <div className="section-head"><h2>{sections?.materials || "Заборы и материалы"}</h2><p>{profile?.advice || "Заполнение определяет, насколько участок открыт для обзора."}</p></div>
          <div className="material-grid">{materials.map(({ id, title, detail, image, illustrative }) => <article key={id}>
            <div className="material-image"><Art name={image || id} /></div>
            <h3>{title}{profile && illustrative ? " *" : ""}</h3><p>{detail}</p><a className="text-link" href={`#estimate?type=fence&material=${id}`}>{profile && ["drive","remote"].includes(profile.mode) ? "Уточнить тип полотна" : "Выбрать материал"} <Arrow /></a>
          </article>)}</div>
          <div className="fence-prices">{directions.filter(({ id }) => fenceRows.includes(id)).map(({ id, name, price, illustrative }) => <div key={id}><a href={`#estimate?type=${id}`}>{label({name,illustrative})}</a><strong>{displayPrice({price})}</strong></div>)}</div>
          {profile && <p className="client-disclosure">* — условный образец, не подтверждённый организацией; рисунок материала показан схематически.</p>}<a className="pin-keyboard-link" href="#automation">{profile?.heroAccessory ? "Перейти к контексту участка" : "Перейти к автоматике"}</a>
        </div>
      </section>

      <section id="automation" className="automation" data-section-id="automation" tabIndex={-1}>
        <div className="shell automation-grid">
          <a className="pin-keyboard-link" href="#fences">Вернуться к материалам</a>
          <div className="automation-figure" data-layer-id="drive-assembly" data-assembly-scene={profile?.automationScene}>
            <Art name={profile?.automationScene === 'sectional-v1' ? 'sectional-garage' : 'drive'} />
            <div className="drive-sprites" aria-hidden="true">
              <div className="drive-part drive-gate" data-object-id="drive-gate" />
              <div className="drive-part drive-housing" data-object-id="drive-housing" />
              <div className="drive-part drive-pinion" data-object-id="drive-pinion" />
            </div>
          </div>
          <div className="automation-copy"><h2>{sections?.automation || <>Автоматика<br />и сервис</>}</h2>
            <p>{profile?.autoText || "Подбираем привод для новых и существующих ворот с учётом конструкции, веса полотна и частоты открывания. Подключаем, настраиваем и обслуживаем оборудование."}</p>
            <p className="automation-price"><strong>{displayPrice(directions.find(item => item.id === autoId))}</strong><span>{profile ? "* — демонстрационный пример, не оферта." : "Ориентир на установку автоматики"}</span></p>
            <Action href={idLink(autoId, "automation")} light>{profile ? "Уточнить совместимость" : "Подобрать автоматику"}</Action>
          </div>
        </div>
      </section>
      </div>
      </div>

      <section id="projects" className="section-padding pending" data-section-id="projects">
        <div className="shell">
          <div className="pending-inner"><h2>{profile ? "Примеры запросов" : "Выполненные объекты"}</h2>
            {!projects.length && <p>Фотографии и описания объектов пока недоступны в демонстрационной версии.</p>}
          </div>
          {projects.map(({ id, title, description, photo, photoAlt, type }) => <article className="case-study" key={id}>
            <img src={photo} alt={photoAlt} loading="lazy" />
            <div><h3>{title}</h3><p>{description}</p><Action href={`#estimate?type=${type}`}>{profile ? "Подготовить такой запрос" : "Рассчитать похожий проект"}</Action></div>
          </article>)}
          {profile && <p className="client-disclosure">Иллюстративный сценарий, не фактически выполненная работа организации.</p>}
        </div>
      </section>

      <section id="process" className="section-padding process" data-section-id="process">
        <div className="shell"><h2>{sections?.process || "От замера до сдачи"}</h2>
          <div className="process-grid">
            <ol className="steps">{steps.map(([title, description]) => <li key={title}><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol>
            <div className="process-aside">{profile ? <><h3>{profile.focus}</h3><p>{profile.description}</p><h3>Что важно уточнить</h3><p>{profile.advice}</p><h3>Смета и условия</h3><p>Проверьте конкретный ассортимент, условия и стоимость напрямую у организации. Этот демонстрационный интерфейс не передаёт заявки.</p></> : <>
              <h3>Что входит в смету</h3><p>Отдельно согласовываем изготовление, материалы, доставку и монтаж. Фундамент, демонтаж, бетонирование столбов и подключение привода учитываем по условиям объекта.</p>
              <h3>Что проверяем на замере</h3><p>Место для открывания, состояние опор и условия монтажа привода. Это помогает подобрать конструкцию, которая подходит участку и режиму использования.</p>
              <h3>Гарантия и обслуживание</h3><p>Условия гарантии уточняются при согласовании конструкции и оборудования. Можно запросить ремонт и обслуживание ворот.</p>
              </>}<Action href="#estimate?intent=consultation">Обсудить проект</Action>
            </div>
          </div>
        </div>
      </section>

      <Estimate directions={directions} materials={materials} profile={profile ? {name:profile.name,mode:profile.mode,form:profile.sections.estimate,advice:profile.advice,official:profile.official,map:profile.map,focus:profile.focus} : null} />

      <section id="reviews" className="section-padding pending" data-section-id="reviews">
        <div className="shell">
          <div className="pending-inner"><h2>{profile ? "Пример отзыва" : "Отзывы"}</h2>
            {!reviews.length && <p>Подтверждённые отзывы пока недоступны в демонстрационной версии.</p>}
          </div>
          {reviews.map(({ id, quote, author, service }) => <figure className="review" key={id}>
            <blockquote>{quote}</blockquote><figcaption>{author} · {service}</figcaption>
          </figure>)}
          {profile && <p className="client-disclosure">Вымышленный пример оформления, не фактический отзыв клиента.</p>}
        </div>
      </section>
    </main>

    <footer id="contacts" className="footer section-padding" data-section-id="contacts">
      <div className="shell footer-grid">
        <a className="wordmark" href="#top" aria-label={name+" — на первый экран"}><Brand profile={profile} /></a>
        <div><h2>Контакты</h2>
          {profile ? <><p>{profile.name}<br />{profile.location}</p><div className="client-contact-links">{profile.official && <a href={profile.official} target="_blank" rel="noopener noreferrer">Сайт организации</a>}{profile.map && <a href={profile.map} target="_blank" rel="noopener noreferrer">Карточка организации</a>}</div><p>Демонстрационная страница: заявка копируется локально и не отправляется.</p></> : contacts.demo ? <p>Контакты компании и зона выезда уточняются.</p> : <p>
            <a href={`tel:+${contacts.number}`}>+{contacts.number}</a>
            {contacts.serviceArea && <><br />{contacts.serviceArea}</>}
          </p>}
          <Action href="#estimate?intent=consultation" light>Получить консультацию</Action>
        </div>
        <nav aria-label="Навигация в подвале">{[...nav, ['Ограждения', '#fences']].map(([title, link]) => <a key={link} href={link}>{title}</a>)}</nav>
      </div>
    </footer>
  </>;
}
