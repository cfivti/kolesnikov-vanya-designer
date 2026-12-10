'use client';

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeftRight } from 'lucide-react';

const media = (file: string) => `./${file}?v=1745`;
const galleryMedia = (file: string) => `./${file}.webp?v=3`;

const responses = 13;
const positiveResponses = 11;
const resultBars = [
 { label: '+вайб', count: positiveResponses, tone: 'positive' },
 { label: 'Остальные', count: responses - positiveResponses, tone: 'other' },
];

type GalleryPhoto = { file: string; alt: string };

const ticketBefore = { file: 'ticket-before', alt: 'Экран деталей авиабилета до редизайна.' };

const ticketPhotos = [
 { file: 'ticket-route', alt: 'Новый экран деталей билета. Вылет, пересадка в Ухане и прилёт показаны по порядку.' },
 { file: 'flight-info', alt: 'Открытая карточка рейса с фотографией самолёта и условиями тарифа.' },
 { file: 'flight-stats', alt: 'AI-обзор, статистика задержек и рейтинг рейса.' },
];

const farePhotos = [
 { file: 'fare-default', alt: 'Карточка тарифа и предложения авиакасс.' },
 { file: 'fare-options', alt: 'Окно «Все тарифы» со списком вариантов, доплатой и условиями.' },
];

function FlightGallery({ label, photos, before }: { label: string; photos: GalleryPhoto[]; before?: GalleryPhoto }) {
 const [active, setActive] = useState(0);
 const [split, setSplit] = useState(50);
 const gesture = useRef<{ id: number; x: number; y: number } | null>(null);
 const comparisonDrag = useRef<{ x: number; split: number; width: number } | null>(null);
 const move = (offset: number) => setActive(index => (index + offset + photos.length) % photos.length);
 const comparison = active === 0 && Boolean(before);
 const updateSplit = (value: number) => setSplit(Math.max(0, Math.min(100, Math.round(value))));

 function startSwipe(event: PointerEvent<HTMLDivElement>) {
  if (!event.isPrimary || event.button !== 0) return;
  gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY };
  event.currentTarget.setPointerCapture(event.pointerId);
 }

 function endSwipe(event: PointerEvent<HTMLDivElement>) {
  const start = gesture.current;
  if (!start || start.id !== event.pointerId) return;
  gesture.current = null;
  const x = event.clientX - start.x;
  const y = event.clientY - start.y;
  if (Math.abs(x) >= 40 && Math.abs(x) > Math.abs(y) * 1.25) move(x < 0 ? 1 : -1);
 }

 function cancelSwipe(event: PointerEvent<HTMLDivElement>) {
  if (gesture.current?.id === event.pointerId) gesture.current = null;
 }

 function startComparison(event: PointerEvent<HTMLDivElement>) {
  const width = event.currentTarget.parentElement?.clientWidth;
  if (!event.isPrimary || event.button !== 0 || !width) return;
  comparisonDrag.current = { x: event.clientX, split, width };
  event.currentTarget.setPointerCapture(event.pointerId);
 }

 function moveComparison(event: PointerEvent<HTMLDivElement>) {
  const start = comparisonDrag.current;
  if (!start || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
  const delta = event.clientX - start.x;
  updateSplit(start.split + delta * 100 / start.width);
 }

 function compareWithKeyboard(event: KeyboardEvent<HTMLDivElement>) {
  const positions: Record<string, number> = {
   ArrowLeft: split - 5, ArrowDown: split - 5, ArrowRight: split + 5, ArrowUp: split + 5, Home: 0, End: 100,
  };
  const next = positions[event.key];
  if (typeof next !== 'number') return;
  event.preventDefault();
  updateSplit(next);
 }

 return <section className="flight-gallery" aria-label={label}
  style={{ '--comparison-position': `${split}%` } as CSSProperties}>
  <div className="flight-gallery-photo" aria-live="polite" onPointerDown={startSwipe} onPointerUp={endSwipe}
   onPointerCancel={cancelSwipe} onLostPointerCapture={cancelSwipe}>
   {photos.map((photo, index) => <img key={photo.file} src={galleryMedia(photo.file)} alt={photo.alt}
    className={index === active ? 'is-visible' : undefined} aria-hidden={index !== active || (comparison && split === 100)}
    width={1104} height={1536} loading="lazy" decoding="async" draggable={false} />)}
   {before && <img src={galleryMedia(before.file)} alt={before.alt} aria-hidden={!comparison || split === 0}
    className={`flight-gallery-before${comparison && split > 0 ? ' is-visible' : ''}${split === 100 ? ' is-full' : ''}`}
    width={1104} height={1536} loading="lazy" decoding="async" draggable={false} />}
  </div>
  {comparison && <>
   <div className="flight-gallery-divider" role="slider" tabIndex={0} aria-label="Сравнение до и после"
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={split} aria-valuetext={`До ${split}%, после ${100 - split}%`}
    onPointerDown={startComparison} onPointerMove={moveComparison} onPointerUp={moveComparison}
    onLostPointerCapture={() => { comparisonDrag.current = null; }} onKeyDown={compareWithKeyboard}>
    <span className="flight-gallery-divider-handle"><ChevronsLeftRight aria-hidden="true" /></span>
   </div>
   <div className="flight-gallery-versions" role="group" aria-label="Сравнение версий билета">
    <button type="button" aria-pressed={split === 100} onClick={() => setSplit(100)}>До</button>
    <button type="button" aria-pressed={split === 0} onClick={() => setSplit(0)}>После</button>
   </div>
  </>}
  <div className="flight-gallery-controls" onKeyDown={event => {
   if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
   event.preventDefault();
   move(event.key === 'ArrowLeft' ? -1 : 1);
  }}>
   <button className="flight-gallery-arrow" type="button" aria-label="Предыдущее изображение" onClick={() => move(-1)}><ChevronLeft aria-hidden="true" /></button>
   <div className="flight-gallery-dots" role="group" aria-label="Выбор изображения">
    {photos.map((photo, index) => <button key={photo.file} type="button" aria-label={photo.alt}
     aria-current={index === active ? 'true' : undefined} onClick={() => setActive(index)} />)}
   </div>
   <button className="flight-gallery-arrow" type="button" aria-label="Следующее изображение" onClick={() => move(1)}><ChevronRight aria-hidden="true" /></button>
  </div>
 </section>;
}

export default function FlightCase() {
 const videoRef = useRef<HTMLVideoElement>(null);
 useEffect(() => {
  const video = videoRef.current;
  if (!video) return;
  video.defaultMuted = true;
  video.muted = true;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const updatePlayback = () => {
   if (motion.matches) video.pause();
   else void video.play().catch(() => {});
  };
  updatePlayback();
  motion.addEventListener('change', updatePlayback);
  return () => { video.pause(); motion.removeEventListener('change', updatePlayback); };
 }, []);

 return <article className="case-article" aria-labelledby="flight-case-title">
  <div className="flight-case-handle" aria-hidden="true" />
  <div className="flight-case-phone">
   <video ref={videoRef} className="case-video" src={media('overview.mp4')}
    poster={media('overview.webp')} aria-label="Поиск билета, редизайн деталей, информация о рейсе и выбор тарифа"
    muted loop playsInline disablePictureInPicture disableRemotePlayback tabIndex={-1} preload="metadata" />
  </div>

  <h1 id="flight-case-title">Редизайн экрана<br />деталей авиа-билета</h1>

  <section className="flight-case-copy flight-case-context" aria-labelledby="flight-case-context">
   <h2 id="flight-case-context">Контекст и проблема</h2>
   <p>В текущем экране время, аэропорты и пересадки расположены без чёткого порядка: глаз не находит, за что зацепиться.</p>
   <p>Пользователь не успевает разобраться и уходит к конкурентам, где всё понятно и привычно. Люди сканируют их взглядом. Значит, экран должен быть устроен так, чтобы по нему было удобно скользить.</p>
  </section>

  <section className="flight-case-copy flight-case-process" aria-labelledby="flight-case-process">
   <h2 id="flight-case-process">Процесс</h2>
   <ul>
    <li>Собрал всех конкурентов, разобрал каждый элемент интерфейса и сценарий пользователя</li>
    <li>Пересобрал экран деталей, снизил время считывания информации и дал затестить знакомым</li>
    <li>Собрал анимированный прототип пути от поиска билета до выбора тарифа.</li>
   </ul>
  </section>

  <div className="flight-case-block">
   <FlightGallery label="Детали авиабилета до и после редизайна" photos={ticketPhotos} before={ticketBefore} />
   <section className="flight-case-copy" aria-labelledby="flight-case-solution">
    <h2 id="flight-case-solution">Решение</h2>
    <p>Разделил перелёт туда и обратно. Внутри каждого направления выстроил вылет, пересадку и прилёт по порядку. Время ожидания выделил цветом, чтобы его можно было заметить при беглом просмотре.</p>
    <p>Подробности рейса вынес в окно поверх билета. По кнопке «Подробнее» видны тип самолёта, условия тарифа, краткий AI-обзор и статистика задержек.</p>
   </section>
  </div>

  <div className="flight-case-block">
   <FlightGallery label="Окно выбора тарифа" photos={farePhotos} />
   <section className="flight-case-copy" aria-labelledby="flight-case-fares">
    <h2 id="flight-case-fares">Выбор тарифа</h2>
    <p>Собрал цены, багаж, возврат и обмен в одном окне. При сравнении видно, сколько стоит переход на другой тариф и как изменятся условия. После подтверждения окно закрывается, а цена и условия обновляются на карточке билета.</p>
   </section>
  </div>

  <section className="flight-case-copy flight-case-outcome" aria-labelledby="flight-case-outcome">
   <h2 id="flight-case-outcome">Итог</h2>
   <p>Поделился редизайном со знакомыми и друзьями. {positiveResponses} из {responses} оценили как <span className="flight-case-reaction">+вайб</span>.</p>
   <div className="flight-case-results" role="group" aria-label={`Оценки по шкале от 0 до ${responses}`}>
    <dl>{resultBars.map(({ label, count, tone }) => <div key={tone}>
     <dt className={tone === 'positive' ? 'flight-case-reaction' : undefined}>{label}</dt>
     <dd>
      <span className="flight-case-result-count">{count}</span>
      <span className="flight-case-result-track" aria-hidden="true">
       <span className={`flight-case-result-bar is-${tone}`} style={{ width: `${count * 100 / responses}%` }} />
      </span>
     </dd>
    </div>)}</dl>
    <div className="flight-case-result-scale" aria-hidden="true"><span>0</span><span>{responses}</span></div>
   </div>
  </section>
 </article>;
}
