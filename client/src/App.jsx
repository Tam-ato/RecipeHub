import { useState } from 'react';
import { gql, useQuery, useMutation } from '@apollo/client';

const FIELDS = 'id title description cuisine difficulty cookingTime ingredients steps authorName authorId';
const RECIPES = gql`query($search: String, $cuisine: String) { recipes(search: $search, cuisine: $cuisine) { ${FIELDS} } }`;
const ME = gql`query { me { id name favourites } }`;
const LOGIN = gql`mutation($email: String!, $password: String!) { login(email: $email, password: $password) { token } }`;
const REGISTER = gql`mutation($name: String!, $email: String!, $password: String!) { register(name: $name, email: $email, password: $password) { token } }`;
const CREATE = gql`mutation($title: String!, $description: String, $cuisine: String, $difficulty: String, $cookingTime: Int, $ingredients: [String!]!, $steps: [String!]!) {
  createRecipe(title: $title, description: $description, cuisine: $cuisine, difficulty: $difficulty, cookingTime: $cookingTime, ingredients: $ingredients, steps: $steps) { id } }`;
const DELETE = gql`mutation($id: ID!) { deleteRecipe(id: $id) }`;
const FAV = gql`mutation($id: ID!) { toggleFavourite(id: $id) }`;
const CUISINES = ['Indian', 'Italian', 'Chinese', 'Mexican', 'Other'];
const lines = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);

function AuthForm({ onClose }) {
  const [mode, setMode] = useState('login');
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [run, { error }] = useMutation(mode === 'login' ? LOGIN : REGISTER);
  const submit = async (e) => {
    e.preventDefault();
    const { data } = await run({ variables: mode === 'login' ? { email: f.email, password: f.password } : f }).catch(() => ({}));
    if (data) { localStorage.setItem('token', Object.values(data)[0].token); location.reload(); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="overlay" onClick={onClose}><form className="modal" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
      <h2>{mode === 'login' ? 'Welcome back' : 'Join Recipe Hub'}</h2>
      {mode === 'register' && <input placeholder="Name" value={f.name} onChange={set('name')} required />}
      <input type="email" placeholder="Email" value={f.email} onChange={set('email')} required />
      <input type="password" placeholder="Password" value={f.password} onChange={set('password')} required minLength={4} />
      {error && <p className="error">{error.message}</p>}
      <button className="btn">{mode === 'login' ? 'Log in' : 'Create account'}</button>
      <p className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'New here? Create an account' : 'Already have an account? Log in'}</p>
    </form></div>
  );
}

function AddRecipe({ onDone }) {
  const [f, setF] = useState({ title: '', description: '', cuisine: 'Indian', difficulty: 'Easy', cookingTime: 30, ingredients: '', steps: '' });
  const [create, { error }] = useMutation(CREATE);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    const res = await create({ variables: { ...f, cookingTime: +f.cookingTime, ingredients: lines(f.ingredients), steps: lines(f.steps) } }).catch(() => null);
    if (res) onDone();
  };
  return (
    <form className="panel" onSubmit={submit}>
      <h2>Share a recipe</h2>
      <input placeholder="Recipe title" value={f.title} onChange={set('title')} required />
      <input placeholder="Short description" value={f.description} onChange={set('description')} />
      <div className="row">
        <select value={f.cuisine} onChange={set('cuisine')}>{CUISINES.map((c) => <option key={c}>{c}</option>)}</select>
        <select value={f.difficulty} onChange={set('difficulty')}><option>Easy</option><option>Medium</option><option>Hard</option></select>
        <input type="number" min="1" value={f.cookingTime} onChange={set('cookingTime')} title="Cooking time (minutes)" />
      </div>
      <textarea rows="5" placeholder="Ingredients (one per line)" value={f.ingredients} onChange={set('ingredients')} required />
      <textarea rows="5" placeholder="Steps (one per line)" value={f.steps} onChange={set('steps')} required />
      {error && <p className="error">{error.message}</p>}
      <button className="btn">Publish recipe</button>
    </form>
  );
}

export default function App() {
  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [tab, setTab] = useState('all');
  const [auth, setAuth] = useState(false);
  const [open, setOpen] = useState(null);
  const { data, refetch } = useQuery(RECIPES, { variables: { search, cuisine } });
  const { data: meData, refetch: refetchMe } = useQuery(ME);
  const [toggleFav] = useMutation(FAV, { onCompleted: () => refetchMe() });
  const [del] = useMutation(DELETE, { onCompleted: () => { setOpen(null); refetch(); } });
  const me = meData?.me;
  const all = data?.recipes || [];
  const shown = tab === 'favs' ? all.filter((r) => me?.favourites.includes(r.id)) : all;
  const needLogin = (fn) => (me ? fn() : setAuth(true));

  return (
    <>
      <header>
        <h1 onClick={() => setTab('all')}>🍲 Recipe Hub</h1>
        <nav>
          <button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>Discover</button>
          <button className={tab === 'favs' ? 'on' : ''} onClick={() => needLogin(() => setTab('favs'))}>Favourites</button>
          <button className={tab === 'add' ? 'on' : ''} onClick={() => needLogin(() => setTab('add'))}>Share recipe</button>
          {me ? <button onClick={() => { localStorage.removeItem('token'); location.reload(); }}>Log out ({me.name})</button>
              : <button className="btn" onClick={() => setAuth(true)}>Log in</button>}
        </nav>
      </header>
      <section className="hero">
        <h2>What are we cooking today?</h2>
        <div className="search">
          <input placeholder="Search by recipe or ingredient…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
            <option value="">All cuisines</option>{CUISINES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </section>
      <main>
        {tab === 'add' ? <AddRecipe onDone={() => { refetch(); setTab('all'); }} /> : (
          <div className="grid">
            {shown.map((r) => (
              <article className="card" key={r.id} onClick={() => setOpen(r)}>
                <button className="heart" onClick={(e) => { e.stopPropagation(); needLogin(() => toggleFav({ variables: { id: r.id } })); }}>
                  {me?.favourites.includes(r.id) ? '❤️' : '🤍'}</button>
                <h3>{r.title}</h3>
                <p>{r.description}</p>
                <div className="tags"><span>{r.cuisine}</span><span className="green">{r.difficulty}</span><span>⏱ {r.cookingTime} min</span></div>
              </article>
            ))}
            {!shown.length && <p className="empty">No recipes found yet.</p>}
          </div>
        )}
      </main>
      {open && (
        <div className="overlay" onClick={() => setOpen(null)}><div className="modal wide" onClick={(e) => e.stopPropagation()}>
          <h2>{open.title}</h2><small>by {open.authorName}</small>
          <h4>Ingredients</h4><ul>{open.ingredients.map((i, k) => <li key={k}>{i}</li>)}</ul>
          <h4>Steps</h4><ol>{open.steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
          {me?.id === open.authorId && <button className="btn danger" onClick={() => del({ variables: { id: open.id } })}>Delete my recipe</button>}
        </div></div>
      )}
      {auth && <AuthForm onClose={() => setAuth(false)} />}
    </>
  );
}
