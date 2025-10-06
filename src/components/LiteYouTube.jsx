import { useState, useMemo } from 'react'

// Legacy lightweight YouTube embed (moved under legacy/ directory doc). Consider deletion.
export default function LiteYouTube({ id, title }) {
  const [activated, setActivated] = useState(false)
  const poster = useMemo(() => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`, [id])
  return (
    <div className="relative w-full overflow-hidden rounded-lg shadow" style={{ paddingTop: '56.25%' }}>
      {!activated ? (
        <button
          className="absolute inset-0 w-full h-full group"
          onClick={() => setActivated(true)}
          aria-label={title}
        >
          <img src={poster} alt="YouTube preview" className="w-full h-full object-cover" loading="lazy" />
          <span className="absolute inset-0 grid place-items-center">
            <span className="rounded-full bg-red-600 text-white w-16 h-16 grid place-items-center shadow-lg group-hover:bg-red-700 transition">
              ▶
            </span>
          </span>
        </button>
      ) : (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 w-full h-full"
        />
      )}
    </div>
  )
}
