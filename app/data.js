export const directions = [
  { id: 'sliding', name: 'Откатные ворота', price: '50 000–120 000 ₽', detail: 'Полотно движется вдоль забора. Сбоку проёма нужно место для отката.' },
  { id: 'swing', name: 'Распашные ворота', price: '30 000–70 000 ₽', detail: 'Две створки открываются внутрь или наружу. Нужно свободное место перед ними.' },
  { id: 'sectional', name: 'Секционные ворота', price: '50 000–150 000 ₽', detail: 'Секции поднимаются под потолок гаража. При замере учитываются притолока и глубина помещения.' },
  { id: 'wicket', name: 'Калитки', price: '10 000–30 000 ₽', detail: 'Отдельный пешеходный вход. Заполнение можно подобрать в тон воротам и забору.' },
  { id: 'fence', name: 'Заборы с монтажом', price: '2 000–6 000 ₽ за пог. м' },
  { id: 'drive', name: 'Установка автоматики', price: '20 000–50 000 ₽' },
  { id: 'package', name: 'Ограждение с воротами', price: '100 000–400 000 ₽ и выше' },
  { id: 'automatic', name: 'Откатные ворота с автоматикой', price: '80 000–180 000 ₽' },
];

export const materials = [
  { id: 'profile', title: 'Профнастил', detail: 'Сплошное заполнение из профилированного листа, закрывающее участок от обзора.' },
  { id: 'picket', title: 'Металлический штакетник', detail: 'Вертикальные планки. Степень открытости зависит от зазора и схемы установки.' },
  { id: 'welded', title: 'Сварные секции', detail: 'Открытые металлические секции. Рисунок, высоту и заполнение подбирают под участок.' },
];

export const intents = [
  { id: 'estimate', label: 'Расчёт стоимости' },
  { id: 'measure', label: 'Выезд замерщика' },
  { id: 'automation', label: 'Подбор автоматики' },
  { id: 'consultation', label: 'Консультация' },
];

export const contacts = {
  demo: true,
  number: '79999999999',
  serviceArea: '',
  maxUrl: 'https://max.ru/',
};

// Add only project photos and reviews cleared for publication.
export const projects = [];
export const reviews = [];
