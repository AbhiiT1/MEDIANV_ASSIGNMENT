import { useState, useEffect } from 'react';
import axios from 'axios';
import './index.css';

const API_URL = 'http://localhost:5000/api';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  const [newDbName, setNewDbName] = useState('');
  const [checkDbName, setCheckDbName] = useState('');
  const [migrationSource, setMigrationSource] = useState('');
  const [migrationTarget, setMigrationTarget] = useState('');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [verifiedDbs, setVerifiedDbs] = useState([]);


  const handleLogin = (e) => {
    e.preventDefault();
    // Simple verification for demonstration
    if (username === 'admin' && password === 'admin') {
      setIsAuthenticated(true);
    } else {
      alert('Invalid credentials (use admin/admin)');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="app-container" style={{ justifyContent: 'center', alignItems: 'center', height: '100vh' }}>
        <form onSubmit={handleLogin} className="card" style={{ width: '100%', maxWidth: '400px' }}>
          <h2>Admin Login</h2>
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Username</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          <div className="form-group" style={{ marginBottom: '1rem' }}>
            <label style={{ display: 'block', marginBottom: '0.5rem' }}>Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          <button type="submit" className="btn-primary" style={{ width: '100%' }}>Login</button>
        </form>
      </div>
    );
  }


  const addLog = (msg, type = 'info') => {
    const timestamp = new Date().toLocaleTimeString();
    setLogs(prev => [{ msg, type, timestamp }, ...prev]);
  };

  const handleCreateDb = async () => {
    if (!newDbName) return;
    setLoading(true);
    addLog(`Creating database: ${newDbName}...`, 'pending');
    try {
      const res = await axios.post(`${API_URL}/create-db`, { name: newDbName });
      addLog(res.data.message || 'Database created successfully!', 'success');
      setNewDbName('');
      // Also verify it exists now
      setVerifiedDbs(prev => [...prev, newDbName]);
    } catch (err) {
      addLog(err.response?.data?.error || 'Failed to create database', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckDb = async () => {
    if (!checkDbName) return;
    setLoading(true);
    addLog(`Checking database: ${checkDbName}...`, 'pending');
    try {
      const res = await axios.post(`${API_URL}/check-db`, { name: checkDbName });
      if (res.data.exists) {
        addLog(`Database '${checkDbName}' exists and is ready.`, 'success');
        if (!verifiedDbs.includes(checkDbName)) {
          setVerifiedDbs(prev => [...prev, checkDbName]);
        }
        setCheckDbName('');
      } else {
        addLog(`Database '${checkDbName}' does not exist.`, 'error');
      }
    } catch (err) {
      addLog(err.response?.data?.error || 'Error checking database', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleMigrateDb = async () => {
    if (!migrationSource || !migrationTarget) {
      addLog('Source and Target databases are required for migration.', 'error');
      return;
    }
    setLoading(true);
    addLog(`Starting migration from ${migrationSource} to ${migrationTarget}...`, 'pending');
    try {
      const res = await axios.post(`${API_URL}/migrate-db`, { source: migrationSource, target: migrationTarget });
      addLog(res.data.message || 'Migration completed successfully!', 'success');
      addLog(res.data.output, 'info');
    } catch (err) {
      addLog(err.response?.data?.error || 'Migration failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="app-container">
      <header className="header">
        <h1>PostgreSQL Admin Interface</h1>
        <p>Premium Database Management Tool</p>
      </header>

      <main className="main-content">
        <section className="card">
          <h2>Create New Database</h2>
          <div className="input-group">
            <input
              type="text"
              placeholder="Enter new database name..."
              value={newDbName}
              onChange={(e) => setNewDbName(e.target.value)}
              disabled={loading}
            />
            <button onClick={handleCreateDb} disabled={loading || !newDbName} className="btn-primary">
              {loading ? 'Creating...' : 'Create Database'}
            </button>
          </div>
        </section>

        <section className="card">
          <h2>Manage Existing Database</h2>
          <div className="input-group">
            <input
              type="text"
              placeholder="Check existing database..."
              value={checkDbName}
              onChange={(e) => setCheckDbName(e.target.value)}
              disabled={loading}
            />
            <button onClick={handleCheckDb} disabled={loading || !checkDbName} className="btn-secondary">
              Check / Select
            </button>
          </div>
          {verifiedDbs.length > 0 && (
            <div className="verified-list">
              <p>Available Databases:</p>
              <div className="tags">
                {verifiedDbs.map(db => (
                  <span key={db} className="tag" onClick={() => setMigrationSource(db)} title="Click to use as Source">
                    {db}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>

        <section className="card migration-card">
          <h2>Database Migration</h2>
          <div className="migration-form">
            <div className="form-group">
              <label>Source Database</label>
              <input
                type="text"
                placeholder="Source DB Name"
                value={migrationSource}
                onChange={(e) => setMigrationSource(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="arrow">➔</div>
            <div className="form-group">
              <label>Target Database</label>
              <input
                type="text"
                placeholder="Target DB Name"
                value={migrationTarget}
                onChange={(e) => setMigrationTarget(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>
          <button onClick={handleMigrateDb} disabled={loading || !migrationSource || !migrationTarget} className="btn-accent">
            {loading ? 'Migrating...' : 'Start Migration'}
          </button>
        </section>

        <section className="logs-panel">
          <h3>Activity Logs</h3>
          <div className="log-list">
            {logs.length === 0 ? <p className="empty-logs">No activity yet.</p> : logs.map((log, index) => (
              <div key={index} className={`log-item ${log.type}`}>
                <span className="timestamp">[{log.timestamp}]</span>
                <span className="message">{log.msg}</span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
