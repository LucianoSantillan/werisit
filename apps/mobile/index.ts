import { registerRootComponent } from 'expo';

// Initialize Sentry for error tracking
import './config/sentry';

// Configure UUID generator for shared package
import './config/uuid-setup';

import App from './App';

// registerRootComponent calls AppRegistry.registerComponent('main', () => App);
// It also ensures that whether you load the app in Expo Go or in a native build,
// the environment is set up appropriately
registerRootComponent(App);
