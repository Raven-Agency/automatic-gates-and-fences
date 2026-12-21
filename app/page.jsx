import { contacts, directions, materials, projects, reviews } from './data';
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

const nav = [
  ['Каталог', '#catalog'],
  ['Автоматика', '#automation'],
  ['Этапы', '#process'],
];

const categories = [
  ['Ворота', 'swing', '#catalog'],
  ['Ограждения', 'picket', '#fences'],
  ['Автоматика', 'drive', '#automation'],
];

const steps = [
  ['Заявка и предварительный расчёт', 'Уточняем задачу, размеры и желаемую комплектацию.'],
  ['Замер на объекте', 'Проверяем проём, место для открывания, грунт и подвод питания.'],
  ['Смета и договор', 'Согласовываем конструкцию, материалы, автоматику, сроки и состав работ.'],
  ['Изготовление и монтаж', 'Комплектуем заказ, монтируем конструкцию, подключаем и настраиваем привод.'],
  ['Сдача и обслуживание', 'Проверяем работу ворот и объясняем порядок пользования и обслуживания.'],
];

export default function Home() {
  return <>
    <Motion />
    <div className="motion-loader" role="status">
      <img src="/assets/kontur.svg" width="211" height="32" alt="КОНТУР" />
      <span>Подготавливаем страницу</span>
    </div>
    <a className="skip" href="#main">Перейти к содержанию</a>
    <div className="utility"><div className="shell">Ворота, заборы и автоматика</div></div>
    <header className="header"><div className="shell header-grid">
      <nav aria-label="Основное меню" className="desktop-nav">{nav.map(([title, link]) => <a key={link} href={link}>{title}</a>)}</nav>
      <details className="mobile-menu"><summary><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 7h18M3 12h18M3 17h18" /></svg><span>Меню</span></summary>
        <nav aria-label="Мобильное меню">{[...nav, ['Контакты', '#contacts']].map(([title, link]) => <a key={link} href={link}>{title}</a>)}</nav>
      </details>
      <a className="wordmark" href="#top" aria-label="Контур — на первый экран"><img src="/assets/kontur.svg" width="211" height="32" alt="КОНТУР" /></a>
      <div className="header-utility"><a href="#contacts">Контакты</a><a href="#estimate" className="header-estimate">Расчёт <Arrow diagonal /></a></div>
    </div></header>

    <main id="main">
      <section id="top" className="hero" data-section-id="hero" aria-labelledby="hero-title">
        <div className="hero-scene">
          <div className="hero-note hero-note-left" data-layer-id="left-copy">Изготовление<br />и монтаж</div>
          <h1 id="hero-title" className="hero-title"><span className="visually-hidden">Ворота</span><img src="/assets/vorota.svg" alt="" width="900" height="175" fetchPriority="high" /></h1>
          <div className="hero-art" data-layer-id="foreground">
            <picture data-object-id="driveway-gate">
              <source media="(max-width: 700px)" srcSet="/assets/motion/hero-mobile-unified.webp" width="760" height="570" />
              <img src="/assets/motion/hero-desktop-unified.webp" alt="" width="1440" height="960" fetchPriority="high" draggable="false" />
            </picture>
          </div>
          <div className="hero-actions" data-layer-id="actions">
            <Action href="#estimate">Рассчитать стоимость</Action>
            <Action href="#directions" secondary>Смотреть варианты</Action>
          </div>
          <button type="button" className="motion-switch" aria-label="Пауза движения ворот" aria-pressed="false" title="Приостановить движение ворот" hidden>
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path className="pause-mark" d="M8 5v14m8-14v14"/><path className="play-mark" d="m8 5 10 7-10 7Z"/></svg>
          </button>
          <div className="hero-note hero-note-right" data-layer-id="right-copy">Для дома<br />и бизнеса</div>
        </div>
      </section>

      <nav id="directions" className="rail" data-section-id="directions" aria-label="Направления">
        <div className="shell rail-grid">{categories.map(([label, image, target]) => <a href={target} className="rail-item" key={label}>
          <Art name={image} /><span>{label}<Arrow /></span>
        </a>)}</div>
      </nav>

      <div className="workshop-edge"><section className="workshop" data-section-id="workshop" aria-labelledby="workshop-title">
        <Art name="workshop" />
        <div className="shell workshop-inner"><div className="workshop-copy">
          <h2 id="workshop-title">Изготовление<br /> и монтаж</h2>
          <p>Замеряем участок, изготавливаем конструкцию, монтируем и настраиваем автоматику.</p>
          <Action href="#estimate?intent=measure">Вызвать замерщика</Action>
        </div></div>
      </section>

      </div>
      <div className="motion-track">
      <div className="motion-stage" tabIndex={-1}>
      <div className="bench-ground bench-stone" aria-hidden="true" /><div className="bench-ground bench-charcoal" aria-hidden="true" />
      <section id="catalog" className="catalog section-padding" data-section-id="catalog" tabIndex={-1}>
        <div className="shell">
          <div className="section-head"><h2>Ворота и калитки</h2><a href="#estimate" className="text-link">Подобрать конструкцию <Arrow /></a></div>
          <div className="catalog-grid">{directions.filter(item => item.detail).map(({ id, name, detail, price, image }) => <article className="product" key={id}>
            <div className="product-image"><Art name={image || id} /></div>
            <div className="product-copy"><h3>{name}</h3><p>{detail}</p></div>
            <div className="product-price"><span>{price}</span><a href={`#estimate?type=${id}`} aria-label={`Рассчитать стоимость — ${name}`}><Arrow diagonal /></a></div>
          </article>)}</div>
          <div className="price-line"><span>Откатные ворота с автоматикой под ключ</span><strong>{directions.find(item => item.id === 'automatic')?.price}</strong><a href="#estimate?type=automatic" className="text-link">Запросить расчёт <Arrow /></a></div>
          <a className="pin-keyboard-link" href="#fences">Перейти к заборам и материалам</a>
        </div>
      </section>

      <section id="fences" className="fences section-padding" data-section-id="fences" tabIndex={-1}>
        <div className="shell">
          <a className="pin-keyboard-link pin-keyboard-back" href="#catalog">Вернуться к воротам и калиткам</a>
          <div className="section-head"><h2>Заборы и материалы</h2><p>Заполнение определяет, насколько участок открыт для обзора.</p></div>
          <div className="material-grid">{materials.map(({ id, title, detail, image }) => <article key={id}>
            <div className="material-image"><Art name={image || id} /></div>
            <h3>{title}</h3><p>{detail}</p><a className="text-link" href={`#estimate?type=fence&material=${id}`}>Выбрать материал <Arrow /></a>
          </article>)}</div>
          <div className="fence-prices">{directions.filter(({ id }) => id === 'fence' || id === 'package').map(({ id, name, price }) => <div key={id}><a href={`#estimate?type=${id}`}>{name}</a><strong>{price}</strong></div>)}</div>
          <a className="pin-keyboard-link" href="#automation">Перейти к автоматике</a>
        </div>
      </section>

      <section id="automation" className="automation" data-section-id="automation" tabIndex={-1}>
        <div className="shell automation-grid">
          <a className="pin-keyboard-link" href="#fences">Вернуться к материалам</a>
          <div className="automation-figure" data-layer-id="drive-assembly">
            <Art name="drive" />
            <div className="drive-sprites" aria-hidden="true">
              <div className="drive-part drive-gate" data-object-id="drive-gate" />
              <div className="drive-part drive-housing" data-object-id="drive-housing" />
              <div className="drive-part drive-pinion" data-object-id="drive-pinion" />
            </div>
          </div>
          <div className="automation-copy"><h2>Автоматика<br />и сервис</h2>
            <p>Подбираем привод для новых и существующих ворот с учётом конструкции, веса полотна и частоты открывания. Подключаем, настраиваем и обслуживаем оборудование.</p>
            <p className="automation-price"><strong>{directions.find(item => item.id === 'drive')?.price}</strong><span>Ориентир на установку автоматики</span></p>
            <Action href="#estimate?intent=automation&type=drive" light>Подобрать автоматику</Action>
          </div>
        </div>
      </section>
      </div>
      </div>

      <section id="projects" className="section-padding pending" data-section-id="projects">
        <div className="shell">
          <div className="pending-inner"><h2>Выполненные объекты</h2>
            {!projects.length && <p>Фотографии и описания объектов пока недоступны в демонстрационной версии.</p>}
          </div>
          {projects.map(({ id, title, description, photo, photoAlt, type }) => <article className="case-study" key={id}>
            <img src={photo} alt={photoAlt} loading="lazy" />
            <div><h3>{title}</h3><p>{description}</p><Action href={`#estimate?type=${type}`}>Рассчитать похожий проект</Action></div>
          </article>)}
        </div>
      </section>

      <section id="process" className="section-padding process" data-section-id="process">
        <div className="shell"><h2>От замера до сдачи</h2>
          <div className="process-grid">
            <ol className="steps">{steps.map(([title, description]) => <li key={title}><div><h3>{title}</h3><p>{description}</p></div></li>)}</ol>
            <div className="process-aside">
              <h3>Что входит в смету</h3><p>Отдельно согласовываем изготовление, материалы, доставку и монтаж. Фундамент, демонтаж, бетонирование столбов и подключение привода учитываем по условиям объекта.</p>
              <h3>Что проверяем на замере</h3><p>Место для открывания, состояние опор и условия монтажа привода. Это помогает подобрать конструкцию, которая подходит участку и режиму использования.</p>
              <h3>Гарантия и обслуживание</h3><p>Условия гарантии уточняются при согласовании конструкции и оборудования. Можно запросить ремонт и обслуживание ворот.</p>
              <Action href="#estimate?intent=consultation">Обсудить проект</Action>
            </div>
          </div>
        </div>
      </section>

      <Estimate directions={directions} materials={materials} />

      <section id="reviews" className="section-padding pending" data-section-id="reviews">
        <div className="shell">
          <div className="pending-inner"><h2>Отзывы</h2>
            {!reviews.length && <p>Подтверждённые отзывы пока недоступны в демонстрационной версии.</p>}
          </div>
          {reviews.map(({ id, quote, author, service }) => <figure className="review" key={id}>
            <blockquote>{quote}</blockquote><figcaption>{author} · {service}</figcaption>
          </figure>)}
        </div>
      </section>
    </main>

    <footer id="contacts" className="footer section-padding" data-section-id="contacts">
      <div className="shell footer-grid">
        <a className="wordmark" href="#top" aria-label="Контур — на первый экран"><img src="/assets/kontur.svg" width="211" height="32" alt="КОНТУР" /></a>
        <div><h2>Контакты</h2>
          {contacts.demo ? <p>Контакты компании и зона выезда уточняются.</p> : <p>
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
