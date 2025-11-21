import './App.css';

function App() {
  return (
    <div className="App">
      <div style={{padding: '40px', textAlign: 'center'}}>
        <h1>🚀 AI Stock Research Extension</h1>
        <p>This project is a Chrome Extension.</p>
        <p>To use it:</p>
        <ol style={{textAlign: 'left', maxWidth: '400px', margin: '20px auto'}}>
          <li>Run: <code>npm run build</code></li>
          <li>Open Chrome: <code>chrome://extensions/</code></li>
          <li>Enable "Developer mode"</li>
          <li>Click "Load unpacked"</li>
          <li>Select the <code>build</code> folder</li>
        </ol>
      </div>
    </div>
  );
}

export default App;