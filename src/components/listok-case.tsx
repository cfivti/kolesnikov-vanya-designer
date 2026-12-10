const columns = [
  { title: 'К выполнению', status: 'todo', tasks: ['Собрать референсы', 'Набросать структуру'] },
  { title: 'В работе', status: 'doing', tasks: ['Подготовить визуалы'] },
  { title: 'Готово', status: 'done', tasks: ['Выбрать проекты'] },
];

export function ListokMark() {
  return <span className="listok-mark" aria-hidden="true"><i /><i /><i /></span>;
}

export function ListokBoardPreview() {
  return (
    <div className="listok-board-preview" aria-hidden="true">
      <div className="listok-preview-sidebar">
        <ListokMark />
        <span>Доски</span>
        <b>Портфолио</b>
        <span>Личное</span>
      </div>
      <div className="listok-preview-frame">
        <strong>Портфолио</strong>
        <div className="listok-preview-columns">
          {columns.map(column => (
            <div className={`listok-preview-column listok-preview-${column.status}`} key={column.status}>
              <span>{column.title}</span>
              {column.tasks.map(task => <div className="listok-preview-task" key={task}>{task}</div>)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function ListokCase() {
  return (
    <article className="listok-case">
      <header className="listok-case-intro">
        <h1>Листок</h1>
        <p>Личная канбан-доска с тремя колонками и редактированием задач на месте.</p>
        <a className="listok-case-launch" href="https://cfivti.github.io/listok-kanban/">Открыть доску</a>
      </header>

      <figure className="listok-case-figure">
        <div className="listok-case-preview"><ListokBoardPreview /></div>
        <figcaption>Доска «Портфолио» с демонстрационными задачами.</figcaption>
      </figure>

      <section>
        <h2>Задача</h2>
        <p>Мне нужна была простая доска для одного человека. Достаточно записать задачу, при необходимости добавить описание и переместить карточку, когда её статус изменится.</p>
      </section>

      <section>
        <h2>Как устроено</h2>
        <ul className="listok-case-decisions">
          <li><b>Доски слева.</b> Под каждый проект можно создать отдельную доску через New.</li>
          <li><b>Название на месте.</b> Карандаш рядом с заголовком открывает поле ввода. Правка сразу отображается в заголовке и в списке.</li>
          <li><b>Карточки перед глазами.</b> Название и описание можно править в колонке. Перетаскивание меняет статус задачи.</li>
        </ul>
      </section>
    </article>
  );
}
