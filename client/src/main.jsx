import React from 'react';
import ReactDOM from 'react-dom/client';
import { ApolloClient, InMemoryCache, ApolloProvider, HttpLink } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import App from './App.jsx';
import './styles.css';

// Attach the saved login token to every request
const authLink = setContext((_, { headers }) => ({
  headers: { ...headers, authorization: `Bearer ${localStorage.getItem('token') || ''}` },
}));
const client = new ApolloClient({
  link: authLink.concat(new HttpLink({ uri: 'http://localhost:4000/graphql' })),
  cache: new InMemoryCache(),
});
ReactDOM.createRoot(document.getElementById('root')).render(<ApolloProvider client={client}><App /></ApolloProvider>);
