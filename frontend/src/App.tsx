import { BoutonAction } from './components/ui/boutonAction';
import { BoutonVariante } from './components/ui/boutonVariante';
export function App() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <BoutonAction onClick={() => console.log('Ouverture formulaire idée')}>
        Proposer une idée
      </BoutonAction>
      <div className="flex flex-col gap-3 max-w-xs">
      <BoutonVariante variante="transparent">
        Annuler
      </BoutonVariante>

      <BoutonVariante variante="primary">
        Annuler
      </BoutonVariante>
    </div>
    </main>
  );
}

export default App;