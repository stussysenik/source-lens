import { Button } from './components/Button'

export function App() {
  return (
    <main style={{ padding: '2rem', fontFamily: 'system-ui' }}>
      <h1>Source Lens — React Fixture</h1>
      <p>Hover any element with Source Lens active to see its source.</p>

      <div style={{ marginTop: '1.5rem', display: 'flex', gap: '1rem' }}>
        <Button label="Submit" onClick={() => alert('clicked!')} />
        <Button label="Cancel" variant="secondary" />
      </div>
    </main>
  )
}
