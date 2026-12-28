import dns from 'node:dns';
dns.setServers(['8.8.8.8', '1.1.1.1']);
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';

const { MONGO_URI = 'mongodb://localhost:27017/recipehub', JWT_SECRET = 'change-me', PORT = 4000 } = process.env;
const { ObjectId } = mongoose.Schema.Types;

// ---------- Database models ----------
const User = mongoose.model('User', new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,                       // stored as a bcrypt hash, never plain text
  favourites: [{ type: ObjectId, ref: 'Recipe' }],
}));
const Recipe = mongoose.model('Recipe', new mongoose.Schema({
  title: String, description: String, cuisine: String, difficulty: String, cookingTime: Number,
  ingredients: [String], steps: [String], author: ObjectId, authorName: String,
}, { timestamps: true }));

// ---------- GraphQL schema ----------
const typeDefs = `#graphql
  type User { id: ID! name: String! email: String! favourites: [ID!]! }
  type Recipe { id: ID! title: String! description: String cuisine: String difficulty: String
    cookingTime: Int ingredients: [String!]! steps: [String!]! authorName: String authorId: ID }
  type AuthPayload { token: String! user: User! }
  type Query { recipes(search: String, cuisine: String): [Recipe!]!  me: User }
  type Mutation {
    register(name: String!, email: String!, password: String!): AuthPayload!
    login(email: String!, password: String!): AuthPayload!
    createRecipe(title: String!, description: String, cuisine: String, difficulty: String,
      cookingTime: Int, ingredients: [String!]!, steps: [String!]!): Recipe!
    deleteRecipe(id: ID!): Boolean!
    toggleFavourite(id: ID!): [ID!]!
  }`;

// ---------- Auth helpers ----------
const sign = (u) => jwt.sign({ id: u.id }, JWT_SECRET, { expiresIn: '7d' });
const userIdFrom = (req) => {
  try { return jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), JWT_SECRET).id; }
  catch { return null; }
};
const needUser = (ctx) => { if (!ctx.userId) throw new Error('Please log in first'); return ctx.userId; };
const asUser = (u) => ({ id: u.id, name: u.name, email: u.email, favourites: u.favourites.map(String) });
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------- Resolvers ----------
const resolvers = {
  Recipe: { authorId: (r) => (r.author ? String(r.author) : null) },
  Query: {
    recipes: (_, { search, cuisine }) => {
      const f = {};
      if (cuisine) f.cuisine = cuisine;
      if (search) { const rx = new RegExp(escape(search), 'i'); f.$or = [{ title: rx }, { ingredients: rx }]; }
      return Recipe.find(f).sort('-createdAt').exec();
    },
    me: async (_, __, ctx) => { const u = ctx.userId && await User.findById(ctx.userId); return u ? asUser(u) : null; },
  },
  Mutation: {
    register: async (_, { name, email, password }) => {
      if (await User.findOne({ email })) throw new Error('Email already registered');
      const u = await User.create({ name, email, password: await bcrypt.hash(password, 10) });
      return { token: sign(u), user: asUser(u) };
    },
    login: async (_, { email, password }) => {
      const u = await User.findOne({ email });
      if (!u || !(await bcrypt.compare(password, u.password))) throw new Error('Wrong email or password');
      return { token: sign(u), user: asUser(u) };
    },
    createRecipe: async (_, args, ctx) => {
      const u = await User.findById(needUser(ctx));
      return Recipe.create({ ...args, author: u.id, authorName: u.name });
    },
    deleteRecipe: async (_, { id }, ctx) => {
      const r = await Recipe.findById(id);
      if (!r || String(r.author) !== needUser(ctx)) throw new Error('You can only delete your own recipes');
      await r.deleteOne(); return true;
    },
    toggleFavourite: async (_, { id }, ctx) => {
      const u = await User.findById(needUser(ctx));
      const has = u.favourites.some((f) => String(f) === id);
      u.favourites = has ? u.favourites.filter((f) => String(f) !== id) : [...u.favourites, id];
      await u.save(); return u.favourites.map(String);
    },
  },
};

// ---------- Start ----------
await mongoose.connect(MONGO_URI);
if (!(await Recipe.countDocuments())) {   // a few starter recipes so the site is not empty
  await Recipe.insertMany([
    { title: 'Paneer Butter Masala', description: 'Creamy tomato curry with soft paneer.', cuisine: 'Indian', difficulty: 'Medium', cookingTime: 40, authorName: 'Recipe Hub',
      ingredients: ['Paneer', 'Tomatoes', 'Butter', 'Cream', 'Spices'], steps: ['Cook tomato gravy', 'Add butter and cream', 'Simmer paneer in gravy'] },
    { title: 'Margherita Pizza', description: 'Classic pizza with basil and mozzarella.', cuisine: 'Italian', difficulty: 'Easy', cookingTime: 30, authorName: 'Recipe Hub',
      ingredients: ['Pizza dough', 'Tomato sauce', 'Mozzarella', 'Basil'], steps: ['Spread sauce on dough', 'Add cheese', 'Bake until golden'] },
  ]);
}
const apollo = new ApolloServer({ typeDefs, resolvers });
await apollo.start();
const app = express();
app.use('/graphql', cors(), express.json(), expressMiddleware(apollo, { context: async ({ req }) => ({ userId: userIdFrom(req) }) }));
app.listen(PORT, () => console.log(`API ready on http://localhost:${PORT}/graphql`));
