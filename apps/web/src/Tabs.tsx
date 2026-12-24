/** A row of small tabs, so a screen shows one thing at a time. */
export default function Tabs<T extends string>({ items, on, pick, label }: { items: [T, string, number?][]; on: T; pick: (t: T) => void; label: string }) {
  const move = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
    const to = (items.findIndex(([k]) => k === on) + d + items.length) % items.length;
    e.preventDefault(); pick(items[to][0]); (e.currentTarget.children[to] as HTMLElement).focus();
  };
  return (<div className="tabs" role="tablist" aria-label={label} onKeyDown={move}>{items.map(([k, t, n]) =>
    <button key={k} type="button" role="tab" aria-selected={on === k} tabIndex={on === k ? 0 : -1} onClick={() => pick(k)}>{t}{n !== undefined && <b>{n}</b>}</button>)}</div>);
}
