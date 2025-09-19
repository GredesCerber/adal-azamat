export default function Home() {
  return (
    <section>
      <h1 className="text-3xl sm:text-4xl font-bold text-slate-900">Адал азамат — онлайн-курс</h1>
      <p className="mt-4 text-slate-700 max-w-3xl">
        Краткое описание программы «Адал азамат» и её ценностей. Минималистичный дизайн,
        удобная навигация и адаптивная верстка для телефона и ПК.
      </p>
      <div className="mt-8 max-w-3xl">
        <div className="aspect-w-16 aspect-h-9 w-full">
          <iframe
            loading="lazy"
            src="https://www.youtube-nocookie.com/embed/OMP75TDvYmM"
            title="YouTube video player"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-72 rounded-lg shadow"
          ></iframe>
        </div>
        <blockquote className="mt-6 p-4 border-l-4 border-brand-green bg-green-50 text-green-900 italic rounded-r">
          <span className="block">Справедливость – как принцип,</span>
          <span className="block">ответственность – как основа,</span>
          <span className="block">прогресс – как цель</span>
          <span className="block mt-2 text-right not-italic font-semibold">К. Токаев</span>
        </blockquote>
      </div>
    </section>
  )
}
