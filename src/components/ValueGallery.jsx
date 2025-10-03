import React from 'react'

// Абстрактная галерея тематических изображений (использует публичные Unsplash ссылки)
// При необходимости заменить на локальные файлы в /public/images/* для офлайн-режима.
// Каждое изображение имеет alt для доступности и подпись с кратким контекстом.

const IMAGES = [
  {
    key: 'personality',
    url: 'https://images.unsplash.com/photo-1496307042754-b4aa456c4a2d?auto=format&fit=crop&w=800&q=80',
    alt: 'Саморазвитие: человек пишет в блокноте',
    caption: 'Личность — рост и саморазвитие',
  },
  {
    key: 'family',
    url: 'https://images.unsplash.com/photo-1604881991720-f91add269bed?auto=format&fit=crop&w=800&q=80',
    alt: 'Семья держится за руки',
    caption: 'Семья — доверие и поддержка',
  },
  {
    key: 'society',
    url: 'https://images.unsplash.com/photo-1556761175-4b46a572b786?auto=format&fit=crop&w=800&q=80',
    alt: 'Совместная работа группы людей',
    caption: 'Общество — сотрудничество и созидание',
  },
]

export function ValueGallery({ className = '' }) {
  return (
    <section className={`section-tight pt-0 ${className}`} aria-labelledby="value-gallery-heading">
      <div className="content-width">
        <h2 id="value-gallery-heading" className="h2 mb-5 text-indigo-700 flex items-center gap-2">
          <span className="text-2xl" aria-hidden="true">🖼️</span>
          Визуальные образы триады
        </h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {IMAGES.map(img => (
            <figure key={img.key} className="group relative rounded-2xl overflow-hidden ring-1 ring-slate-200 bg-white shadow-sm hover:shadow-md transition">
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <img
                  src={img.url}
                  alt={img.alt}
                  loading="lazy"
                  className="h-full w-full object-cover scale-105 group-hover:scale-100 transition duration-700 ease-out"
                  width={800}
                  height={600}
                />
              </div>
              <figcaption className="p-3 text-sm font-medium text-slate-700 flex items-start gap-2">
                <span className="mt-0.5 inline-block w-1.5 h-1.5 rounded-full bg-indigo-400" aria-hidden="true" />
                {img.caption}
              </figcaption>
              <span className="pointer-events-none absolute inset-0 rounded-2xl bg-gradient-to-br from-indigo-500/0 via-indigo-500/0 to-indigo-500/0 group-hover:from-indigo-500/0 group-hover:via-indigo-500/10 group-hover:to-indigo-500/20 transition" />
            </figure>
          ))}
        </div>
        <p className="mt-4 text-[11px] text-slate-500 leading-snug">
          Изображения предоставлены сервисом Unsplash (публичный доступ). При продакшен-развёртывании рекомендуется
          скачать и локально хранить изображения с соблюдением условий лицензии / добавить атрибуцию в отдельный раздел.
        </p>
      </div>
    </section>
  )
}

export default ValueGallery
