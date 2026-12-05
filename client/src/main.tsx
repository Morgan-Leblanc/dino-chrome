import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { PersistGate } from 'redux-persist/integration/react';
import { MantineProvider } from '@mantine/core';
import '@fontsource/press-start-2p/400.css';
import '@fontsource/pixelify-sans/400.css';
import '@fontsource/pixelify-sans/600.css';
import '@mantine/core/styles.css';
import './styles/global.css';
import App from './App';
import { persistor, store } from './store';
import { loggedOut } from './store/userSlice';
import { setUnauthorizedHandler } from './lib/api';
import { theme } from './theme';

// Expired or revoked session: drop the persisted user so the router goes back to /login.
setUnauthorizedHandler(() => store.dispatch(loggedOut()));

const root = document.getElementById('root');
if (!root) throw new Error('#root element missing from index.html');

createRoot(root).render(
  <StrictMode>
    <Provider store={store}>
      <PersistGate persistor={persistor}>
        <MantineProvider theme={theme} forceColorScheme="light">
          <App />
        </MantineProvider>
      </PersistGate>
    </Provider>
  </StrictMode>
);
