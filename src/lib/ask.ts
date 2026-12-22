/** Patvirtinimo langas (FiveM NUI naršyklėje confirm() neveikia). */
export function ask(text: string): Promise<boolean> {
  return new Promise((resolve) => {
    const d = document.createElement('div');
    d.className = 'ask';
    d.innerHTML = '<div class="card"><p></p><button class="btn btn-ghost">Atšaukti</button> <button class="btn btn-primary">Patvirtinti</button></div>';
    d.querySelector('p')!.textContent = text;
    const [no, yes] = Array.from(d.querySelectorAll('button'));
    const done = (v: boolean) => { d.remove(); resolve(v); };
    no.onclick = () => done(false);
    yes.onclick = () => done(true);
    document.body.appendChild(d);
  });
}
