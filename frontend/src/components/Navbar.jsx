import { Link, useLocation } from 'react-router-dom';

const Navbar = () => {
  const location = useLocation();

  const isCustomer = location.pathname === '/';
  const isAdmin = location.pathname === '/admin';

  return (
    <header style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backgroundColor: 'rgba(255, 255, 255, 0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border)',
      padding: '0 24px',
      height: '64px',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
    }}>
      {/* Brand Identity */}
      <Link to="/" style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '10px' }}>
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '10px',
          background: 'linear-gradient(135deg, #2563eb 0%, #4f46e5 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '18px',
          fontWeight: 'bold',
          boxShadow: '0 4px 10px rgba(37, 99, 235, 0.3)'
        }}>
          Q
        </div>
        <div>
          <span style={{
            fontSize: '18px',
            fontWeight: '800',
            background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-0.5px'
          }}>
            SmartQueue
          </span>
          <span style={{
            fontSize: '11px',
            color: 'var(--text-muted)',
            display: 'block',
            fontWeight: '600',
            marginTop: '-3px'
          }}>
            Real-Time Line Management
          </span>
        </div>
      </Link>

      {/* Navigation Pills */}
      <nav style={{
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        backgroundColor: 'var(--bg-subtle)',
        padding: '4px',
        borderRadius: '12px',
        border: '1px solid var(--border)'
      }}>
        <Link
          to="/"
          style={{
            textDecoration: 'none',
            fontSize: '13px',
            fontWeight: '600',
            padding: '8px 16px',
            borderRadius: '8px',
            color: isCustomer ? 'var(--primary)' : 'var(--text-muted)',
            backgroundColor: isCustomer ? 'white' : 'transparent',
            boxShadow: isCustomer ? 'var(--shadow-sm)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          📱 Customer View
        </Link>
        <Link
          to="/admin"
          style={{
            textDecoration: 'none',
            fontSize: '13px',
            fontWeight: '600',
            padding: '8px 16px',
            borderRadius: '8px',
            color: isAdmin ? 'var(--primary)' : 'var(--text-muted)',
            backgroundColor: isAdmin ? 'white' : 'transparent',
            boxShadow: isAdmin ? 'var(--shadow-sm)' : 'none',
            transition: 'all 0.15s ease'
          }}
        >
          📊 Staff Dashboard
        </Link>
      </nav>
    </header>
  );
};

export default Navbar;
