// Унифицированная широкая оболочка с размытыми пятнами и полупрозрачным белым контейнером.
// Используется для страниц: Values, ValueDetail, Projects, ProjectDetail.
// Props:
//  - children: контент
//  - maxInner (string) – класс max-w-* для внутреннего контента (default max-w-5xl)
//  - title (optional) – если передан, выводим h1 сверху
//  - padding (override) – доп.классы для внутренних отступов главного блока
//  - className – доп.классы для внутреннего блока
//  - blobs (boolean) – можно выключить фоновые пятна
// Локальный helper вместо зависимости clsx
function cx(...parts) {
  return parts
    .flat()
    .filter(Boolean)
    .join(' ')
}

export default function WideAuraShell({
  children,
  maxInner = 'max-w-5xl',
  title,
  padding,
  className,
  blobs = true,
  topGap = 'normal', // 'normal' | 'compact' | 'tight'
}) {
  return (
    <section
      className={cx(
        topGap === 'tight'
          ? 'py-8 md:py-10'
          : topGap === 'compact'
            ? 'py-14 md:py-16'
            : 'py-24',
        'px-4 flex justify-center'
      )}
    >
      <div className="relative w-full max-w-[1600px]">
        {blobs && (
          <div aria-hidden className="pointer-events-none absolute -inset-6 rounded-[4.5rem] overflow-hidden">
            <div className="absolute -top-48 -left-40 w-[60rem] h-[60rem] bg-emerald-200/30 blur-[220px] rounded-full" />
            <div className="absolute bottom-[-40%] right-[-25%] w-[70rem] h-[70rem] bg-blue-200/25 blur-[240px] rounded-full" />
          </div>
        )}
        <div
          className={cx(
            'relative w-full rounded-[4rem] bg-white/65 backdrop-blur-sm ring-1 ring-emerald-100/60 shadow-[0_12px_50px_-20px_rgba(16,94,70,0.25),0_4px_18px_-8px_rgba(16,94,70,0.15)]',
            padding || (
              topGap === 'tight'
                ? 'px-5 md:px-8 pt-8 pb-12'
                : topGap === 'compact'
                  ? 'px-6 md:px-10 pt-10 pb-16'
                  : 'px-8 md:px-12 pt-16 pb-24'
            ),
            className
          )}
        >
          <div className={cx('mx-auto w-full', maxInner)}>
            {title && (
              <h1
                className={cx(
                  'h1 text-center text-gradient',
                  topGap === 'tight' ? 'mb-8' : topGap === 'compact' ? 'mb-10' : 'mb-14'
                )}
              >
                {title}
              </h1>
            )}
            {children}
          </div>
        </div>
      </div>
    </section>
  )
}
