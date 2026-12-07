import { useEffect, useState } from 'react';
import './App.css';

const API = 'http://localhost/lostfound/lostfound-api/api.php';

export default function App() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    fetch(API)
      .then(res => res.json())
      .then(setItems)
      .catch(err => console.error(err));
  }, []);

  return (
    <main className="page">
      <header>
        <h1>Lost &amp; Found</h1>
        <p>St. Rita's College of Balingasag campus board</p>
      </header>
      <h2>Items ({items.length})</h2>
      <ul className="list">
        {items.map(item => (
          <li key={item.id}>
            <span className={`tag ${item.status.toLowerCase()}`}>{item.status}</span>
            <div className="info">
              <strong>{item.item_name}</strong>
              <span className="muted">{item.location}{item.description ? `, ${item.description}` : ''}</span>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}