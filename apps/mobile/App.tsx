import { StatusBar } from 'expo-status-bar';
import SpacesItemsListPage from './src/pages/spaces-items-list';

export default function App() {
  return (
    <>
      <SpacesItemsListPage />
      <StatusBar style="auto" />
    </>
  );
}
