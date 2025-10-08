import { StatusBar } from 'expo-status-bar';
import SpacesItemsListPage from './views/spaces-items-list';

export default function App() {
  return (
    <>
      <SpacesItemsListPage />
      <StatusBar style="auto" />
    </>
  );
}
