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
            src="https://www.youtube.com/embed/OMP75TDvYmM"
            title="YouTube video player"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            className="w-full h-72 rounded-lg shadow"
          ></iframe>
        </div>
      </div>
    </section>
  )
}
