import styles from "./GroupDiagram.module.css";

function BrewHead({ x, double = false }: { x: number; double?: boolean }) {
  return <g transform={`translate(${x} 0)`}>
    <path d="M-20 26v9h40v-9M-16 35v8h32v-8" fill="#e4e9e6" />
    <path d="M-20 43h40v7l-8 8h-24l-8-8Z" fill="white" />
    <path d="M20 46h10v5H19" />
    <rect x="30" y="44" width="39" height="9" rx="4" fill="currentColor" />
    {double
      ? <path d="M0 58v5M-27 72v-4l27-5 27 5v4" strokeWidth="4" />
      : <path d="M0 58v14" strokeWidth="4" />}
    <circle cx="0" cy="16" r="4" fill="currentColor" />
  </g>;
}

function Espresso({ x, flip = false }: { x: number; flip?: boolean }) {
  return <g transform={`translate(${x} 0) scale(${flip ? -1 : 1} 1)`}>
    <path d="M0 77v17" stroke="#905127" strokeWidth="3" />
    <path d="M15 99h4a6 6 0 0 1 0 12h-7M-20 121h40" />
    <path d="M-16 97h32q-1 18-10 21H-6q-9-3-10-21Z" fill="white" />
    <path d="M-8 103H8" stroke="#905127" />
  </g>;
}

function Machine({ pair }: { pair: boolean }) {
  return <svg viewBox="0 0 284 140" role="img"
    aria-label={pair ? "Две группы с отдельными рожками готовят кофе параллельно" : "Из одного рожка кофе через двойной носик попадает в две чашки"}
    stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none">
    <rect x="10" y="6" width="264" height="20" rx="4" fill="white" />
    <path d="M18 26v101h248V26M18 127l4 7h240l4-7" stroke="#8b9992" />
    {pair ? <>
      <BrewHead x={82} /><BrewHead x={202} />
      <Espresso x={82} /><Espresso x={202} />
    </> : <>
      <BrewHead x={142} double />
      <Espresso x={115} flip /><Espresso x={169} />
    </>}
  </svg>;
}

export function GroupDiagram() {
  return <section className={styles.section} id="group-diagram" aria-labelledby="group-diagram-title">
    <h2 id="group-diagram-title">Двухрожковая и двухгруппная кофемашина — в чём разница?</h2>
    <p>Группа — место на машине, куда бариста вставляет рожок (холдер) с молотым кофе. Посчитайте эти места на корпусе. Второй рожок в комплекте может быть запасным.</p>
    <div className={styles.compare}>
      <figure>
        <Machine pair={false} />
        <figcaption><strong>Один пролив на две чашки</strong>
          Два гостя заказали одинаковый эспрессо. Бариста делит одну двойную порцию между чашками через двойной носик одного рожка.
        </figcaption>
        <a href="/solutions/odnogruppnye-kofemashiny/">Машины с одной группой</a>
      </figure>
      <figure>
        <Machine pair />
        <figcaption><strong>Два пролива одновременно</strong>
          Один гость выбрал обычный эспрессо, другой — без кофеина. Бариста закладывает разный кофе в два рожка и запускает каждую группу отдельно.
        </figcaption>
        <a href="#two-group-prices">Машины с двумя группами</a>
      </figure>
    </div>
    <p>Если этим сортам нужны разные температуры, проверьте, можно ли <a href="/guide/multiboylernaya-kofemashina/#recipe-test">настроить каждую группу отдельно</a>.</p>
  </section>;
}
