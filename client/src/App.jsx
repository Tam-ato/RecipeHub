import { useState } from 'react';
import Landing from './Landing.jsx';
import { gql, useQuery, useMutation } from '@apollo/client';

const FIELDS = 'id title description cuisine difficulty cookingTime ingredients steps authorName authorId image avgRating reviews { userName rating comment }';
const RECIPES = gql`query($search: String, $cuisine: String) { recipes(search: $search, cuisine: $cuisine) { ${FIELDS} } }`;
const ME = gql`query { me { id name role favourites mealPlan { day recipeId } } }`;
const LOGIN = gql`mutation($email: String!, $password: String!) { login(email: $email, password: $password) { token } }`;
const REGISTER = gql`mutation($name: String!, $email: String!, $password: String!) { register(name: $name, email: $email, password: $password) { token } }`;
const CREATE = gql`mutation($title: String!, $description: String, $cuisine: String, $difficulty: String, $cookingTime: Int, $image: String, $ingredients: [String!]!, $steps: [String!]!) {
  createRecipe(title: $title, description: $description, cuisine: $cuisine, difficulty: $difficulty, cookingTime: $cookingTime, image: $image, ingredients: $ingredients, steps: $steps) { id } }`;
const DELETE = gql`mutation($id: ID!) { deleteRecipe(id: $id) }`;
const FAV = gql`mutation($id: ID!) { toggleFavourite(id: $id) }`;
const SETMEAL = gql`mutation($day: String!, $recipeId: ID) { setMeal(day: $day, recipeId: $recipeId) { day recipeId } }`;
const REVIEW = gql`mutation($id: ID!, $rating: Int!, $comment: String) { addReview(id: $id, rating: $rating, comment: $comment) { ${FIELDS} } }`;
const USERS = gql`query { users { id name email role } }`;
const DELUSER = gql`mutation($id: ID!) { deleteUser(id: $id) }`;
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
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
  const [f, setF] = useState({ title: '', description: '', cuisine: 'Indian', difficulty: 'Easy', cookingTime: 30, image: '', ingredients: '', steps: '' });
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
      <input placeholder="Image URL (optional)" value={f.image} onChange={set('image')} />
      <textarea rows="5" placeholder="Ingredients (one per line)" value={f.ingredients} onChange={set('ingredients')} required />
      <textarea rows="5" placeholder="Steps (one per line)" value={f.steps} onChange={set('steps')} required />
      {error && <p className="error">{error.message}</p>}
      <button className="btn">Publish recipe</button>
    </form>
  );
}

function Planner({ me, recipes, refetchMe }) {
  const [setMeal] = useMutation(SETMEAL, { onCompleted: () => refetchMe() });
  const [done, setDone] = useState({});
  const plan = Object.fromEntries((me?.mealPlan || []).map((m) => [m.day, m.recipeId]));
  const list = [...new Set(DAYS.flatMap((d) => recipes.find((r) => r.id === plan[d])?.ingredients || []))];
  return (
    <div className="plan">
      <div className="panel"><h2>📅 Weekly meal planner</h2>
        {DAYS.map((d) => (
          <div className="row" key={d}><b>{d}</b>
            <select value={plan[d] || ''} onChange={(e) => setMeal({ variables: { day: d, recipeId: e.target.value || null } })}>
              <option value="">— nothing planned —</option>
              {recipes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
            </select></div>
        ))}
      </div>
      <div className="panel"><h2>🛒 Grocery list</h2>
        {!list.length && <p>Plan some meals and the ingredients appear here.</p>}
        {list.map((i) => (
          <label key={i} className={done[i] ? 'done' : ''}>
            <input type="checkbox" checked={!!done[i]} onChange={() => setDone({ ...done, [i]: !done[i] })} /> {i}</label>
        ))}
      </div>
    </div>
  );
}

function Admin({ recipes, onChange }) {
  const { data, refetch } = useQuery(USERS);
  const [delUser] = useMutation(DELUSER, { onCompleted: () => refetch() });
  const [delRecipe] = useMutation(DELETE, { onCompleted: onChange });
  return (
    <div className="panel adminbox"><h2>🛡️ Admin dashboard</h2>
      <h4>Users ({data?.users.length || 0})</h4>
      {data?.users.map((u) => (
        <div className="line" key={u.id}><span>{u.name} · {u.email} · {u.role}</span>
          {u.role !== 'admin' && <button className="btn danger" onClick={() => delUser({ variables: { id: u.id } })}>Remove</button>}</div>
      ))}
      <h4>Recipes ({recipes.length})</h4>
      {recipes.map((r) => (
        <div className="line" key={r.id}><span>{r.title} · by {r.authorName}</span>
          <button className="btn danger" onClick={() => delRecipe({ variables: { id: r.id } })}>Delete</button></div>
      ))}
    </div>
  );
}

function Reviews({ recipe, me, onDone, needLogin }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [add, { error }] = useMutation(REVIEW);
  const submit = async () => {
    if (!me) return needLogin();
    const res = await add({ variables: { id: recipe.id, rating: +rating, comment } }).catch(() => null);
    if (res) { setComment(''); onDone(res.data.addReview); }
  };
  return (
    <>
      <h4>Reviews</h4>
      {!recipe.reviews.length && <p>No reviews yet. Be the first!</p>}
      {recipe.reviews.map((x, k) => <p key={k}><b>{x.userName}</b> <span className="stars">{'★'.repeat(x.rating)}</span> {x.comment}</p>)}
      <div className="row">
        <select value={rating} onChange={(e) => setRating(e.target.value)}>{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}</select>
        <input placeholder="Write a review…" value={comment} onChange={(e) => setComment(e.target.value)} />
      </div>
      {error && <p className="error">{error.message}</p>}
      <button className="btn" type="button" onClick={submit}>Post review</button>
    </>
  );
}

export default function App() {
  const [search, setSearch] = useState('');
  const [cuisine, setCuisine] = useState('');
  const [tab, setTab] = useState(localStorage.getItem('token') ? 'all' : 'home');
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
        <h1 onClick={() => setTab('home')}>🍲 Recipe Hub</h1>
        <nav>
          <button className={tab === 'home' ? 'on' : ''} onClick={() => setTab('home')}>Home</button>
          <button className={tab === 'all' ? 'on' : ''} onClick={() => setTab('all')}>Discover</button>
          <button className={tab === 'favs' ? 'on' : ''} onClick={() => needLogin(() => setTab('favs'))}>Favourites</button>
          <button className={tab === 'add' ? 'on' : ''} onClick={() => needLogin(() => setTab('add'))}>Share recipe</button>
          <button className={tab === 'plan' ? 'on' : ''} onClick={() => needLogin(() => setTab('plan'))}>Meal plan</button>
          {me?.role === 'admin' && <button className={tab === 'admin' ? 'on' : ''} onClick={() => setTab('admin')}>Admin</button>}
          {me ? <button onClick={() => { localStorage.removeItem('token'); location.reload(); }}>Log out ({me.name})</button>
              : <button className="btn" onClick={() => setAuth(true)}>Log in</button>}
        </nav>
      </header>
      {tab === 'home' && <Landing onStart={() => setAuth(true)} onBrowse={() => setTab('all')} loggedIn={!!me} />}
      {(tab === 'all' || tab === 'favs') && <section className="hero">
        <h2>What are we cooking today?</h2>
        <div className="search">
          <input placeholder="Search by recipe or ingredient…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select value={cuisine} onChange={(e) => setCuisine(e.target.value)}>
            <option value="">All cuisines</option>{CUISINES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
      </section>}
      {tab !== 'home' && <main>
        {tab === 'add' ? <AddRecipe onDone={() => { refetch(); setTab('all'); }} /> : tab === 'plan' ? <Planner me={me} recipes={all} refetchMe={refetchMe} /> : tab === 'admin' ? <Admin recipes={all} onChange={refetch} /> : (
          <div className="grid">
            {shown.map((r) => (
              <article className="card" key={r.id} onClick={() => setOpen(r)}>
                <button className="heart" onClick={(e) => { e.stopPropagation(); needLogin(() => toggleFav({ variables: { id: r.id } })); }}>
                  {me?.favourites.includes(r.id) ? '❤️' : '🤍'}</button>
                {r.image && <img className="thumb" src={r.image} alt="" />}
                <h3>{r.title}</h3>
                {r.avgRating && <div className="stars">★ {r.avgRating.toFixed(1)} ({r.reviews.length})</div>}
                <p>{r.description}</p>
                <div className="tags"><span>{r.cuisine}</span><span className="green">{r.difficulty}</span><span>⏱ {r.cookingTime} min</span></div>
              </article>
            ))}
            {!shown.length && <p className="empty">No recipes found yet.</p>}
          </div>
        )}
      </main>}
      {open && (
        <div className="overlay" onClick={() => setOpen(null)}><div className="modal wide" onClick={(e) => e.stopPropagation()}>
          <h2>{open.title}</h2><small>by {open.authorName}</small>
          <h4>Ingredients</h4><ul>{open.ingredients.map((i, k) => <li key={k}>{i}</li>)}</ul>
          <h4>Steps</h4><ol>{open.steps.map((s, k) => <li key={k}>{s}</li>)}</ol>
          <Reviews recipe={open} me={me} needLogin={() => setAuth(true)} onDone={(r) => { setOpen(r); refetch(); }} />
          {(me?.id === open.authorId || me?.role === 'admin') && <button className="btn danger" onClick={() => del({ variables: { id: open.id } })}>Delete my recipe</button>}
        </div></div>
      )}
      {auth && <AuthForm onClose={() => setAuth(false)} />}
    </>
  );
}
