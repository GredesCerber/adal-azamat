export default function Values() {
  return (
    <section>
      <h2 className="text-2xl font-semibold">Ценности</h2>
      <ul className="mt-4 grid gap-3 list-disc pl-5">
        {/* Список ключевых ценностей программы */}
        <li className="marker:text-brand-green">Ценность 1</li>
        <li className="marker:text-brand-green">Ценность 2</li>
        <li className="marker:text-brand-green">Ценность 3</li>
      </ul>
    </section>
  )
}
