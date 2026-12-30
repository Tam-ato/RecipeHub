const FEATURES = [
  ['🔐', 'Secure accounts', 'Sign up and log in. Passwords are hashed and sessions use JWT tokens.'],
  ['🔎', 'Search & filters', 'Find recipes by name or ingredient and filter by cuisine.'],
  ['📝', 'Share recipes', 'Publish your own recipes with ingredients, steps and a photo.'],
  ['❤️', 'Favourites', 'Save the recipes you love and open them from one tab.'],
  ['⭐', 'Reviews & ratings', 'Rate recipes and read what other cooks think.'],
  ['📅', 'Weekly meal planner', 'Choose a recipe for every day of the week.'],
  ['🛒', 'Grocery list', 'Ingredients of your planned meals, ready to tick off while shopping.'],
  ['🛡️', 'Admin dashboard', 'Admins manage users and moderate recipes.'],
];
const STEPS = ['Discover', 'Save', 'Create', 'Plan', 'Shop'];
const TECH = ['React', 'GraphQL + Apollo', 'Node.js + Express', 'MongoDB Atlas', 'JWT + bcrypt', 'Docker'];

export default function Landing({ onStart, onBrowse, loggedIn }) {
  return (
    <div className="land">
      <section className="landhero">
        <h1>🍲 Recipe Hub</h1>
        <p className="tag">Discover, save, create, plan and shop. All your recipes in one place.</p>
        <div className="cta">
          {!loggedIn && <button className="btn big" onClick={onStart}>Log in / Sign up</button>}
          <button className="btn ghost big" onClick={onBrowse}>Browse recipes</button>
        </div>
      </section>
      <section className="sec">
        <h2>About Recipe Hub</h2>
        <p>Recipes are scattered across social media, websites and saved posts. Recipe Hub is a full-stack web application that brings
          recipe discovery, recipe sharing and meal planning into one platform, so you can organize recipes and actually use them.</p>
      </section>
      <section className="sec">
        <h2>Everything you can do</h2>
        <div className="feat">{FEATURES.map(([i, t, d]) => <div className="fcard" key={t}><span>{i}</span><h3>{t}</h3><p>{d}</p></div>)}</div>
      </section>
      <section className="sec">
        <h2>How it works</h2>
        <div className="steps">{STEPS.map((s, k) => <div key={s}><b>{k + 1}</b>{s}</div>)}</div>
      </section>
      <section className="sec">
        <h2>Built with</h2>
        <div className="pills">{TECH.map((t) => <span key={t}>{t}</span>)}</div>
      </section>
      <footer>FSD Mini Project · Recipe Hub · ABES Engineering College</footer>
    </div>
  );
}
