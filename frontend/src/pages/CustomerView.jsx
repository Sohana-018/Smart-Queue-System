import { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { API_BASE_URL } from '../apiConfig';

const CustomerView = () => {
  const [ticket, setTicket] = useState(() => {
    try {
      const saved = localStorage.getItem('smart_queue_ticket');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [customerName, setCustomerName] = useState('');
  const [news, setNews] = useState([]);
  const [isJoining, setIsJoining] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  // --- SNAKE GAME STATE ---
  const GRID_SIZE = 20;
  const [snake, setSnake] = useState([{ x: 10, y: 10 }]);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [isGameRunning, setIsGameRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  // Refs for smooth, decoupled keyboard/swipe direction
  const directionRef = useRef({ x: 0, y: 0 });
  const nextDirectionRef = useRef({ x: 0, y: 0 });

  // Mobile Swipe State
  const [touchStart, setTouchStart] = useState(null);

  // 1. Fetch News
  useEffect(() => {
    const fetchNews = async () => {
      try {
        const res = await axios.get('https://api.rss2json.com/v1/api.json?rss_url=https://www.theverge.com/rss/index.xml');
        setNews(res.data.items.map(item => ({ title: item.title, link: item.link })));
      } catch {
        setNews([{ title: "Welcome to GRIET Smart Queue!", link: "#" }]);
      }
    };
    fetchNews();
  }, []);

  // 2. Snake Game Tick
  const gameTick = useCallback(() => {
    directionRef.current = nextDirectionRef.current;
    const currentDir = directionRef.current;
    if (currentDir.x === 0 && currentDir.y === 0) return;

    setSnake(prevSnake => {
      const head = { x: prevSnake[0].x + currentDir.x, y: prevSnake[0].y + currentDir.y };

      // Wall or self collision
      if (
        head.x < 0 || head.x >= GRID_SIZE ||
        head.y < 0 || head.y >= GRID_SIZE ||
        prevSnake.some(s => s.x === head.x && s.y === head.y)
      ) {
        setGameOver(true);
        setIsGameRunning(false);
        return prevSnake;
      }

      const newSnake = [head, ...prevSnake];
      if (head.x === food.x && head.y === food.y) {
        setScore(s => s + 1);
        setFood({
          x: Math.floor(Math.random() * GRID_SIZE),
          y: Math.floor(Math.random() * GRID_SIZE)
        });
      } else {
        newSnake.pop();
      }
      return newSnake;
    });
  }, [GRID_SIZE, food]);

  // Game Loop Interval
  useEffect(() => {
    if (!isGameRunning) return;
    const interval = setInterval(gameTick, 150);
    return () => clearInterval(interval);
  }, [isGameRunning, gameTick]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.key)) {
        e.preventDefault();
      }
      const dir = directionRef.current;
      switch (e.key) {
        case 'ArrowUp':
          if (dir.y === 0) nextDirectionRef.current = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
          if (dir.y === 0) nextDirectionRef.current = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
          if (dir.x === 0) nextDirectionRef.current = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
          if (dir.x === 0) nextDirectionRef.current = { x: 1, y: 0 };
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, []);

  // --- MOBILE SWIPE CONTROLS ---
  const handleTouchStart = (e) => {
    setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  const handleTouchEnd = (e) => {
    if (!touchStart || !isGameRunning) return;
    const touchEnd = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    const dx = touchEnd.x - touchStart.x;
    const dy = touchEnd.y - touchStart.y;
    const dir = directionRef.current;

    if (Math.abs(dx) > 30 || Math.abs(dy) > 30) {
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0 && dir.x === 0) nextDirectionRef.current = { x: 1, y: 0 };
        else if (dx < 0 && dir.x === 0) nextDirectionRef.current = { x: -1, y: 0 };
      } else {
        if (dy > 0 && dir.y === 0) nextDirectionRef.current = { x: 0, y: 1 };
        else if (dy < 0 && dir.y === 0) nextDirectionRef.current = { x: 0, y: -1 };
      }
    }
    setTouchStart(null);
  };

  // 3. Status Polling (Polls specific ticket endpoint)
  useEffect(() => {
    if (!ticket || ticket.status === 'Completed') return;

    const pollStatus = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/tickets/${ticket._id}`);
        if (res.data && res.data.status !== ticket.status) {
          setTicket(res.data);
          localStorage.setItem('smart_queue_ticket', JSON.stringify(res.data));
        }
      } catch (err) {
        if (err.response?.status === 404) {
          localStorage.removeItem('smart_queue_ticket');
          setTicket(null);
        }
      }
    };

    const interval = setInterval(pollStatus, 3000);
    return () => clearInterval(interval);
  }, [ticket]);

  const joinQueue = async () => {
    try {
      setIsJoining(true);
      setErrorMessage('');
      const res = await axios.post(`${API_BASE_URL}/api/tickets`, {
        customerName: customerName.trim() || 'Customer'
      });
      setTicket(res.data);
      localStorage.setItem('smart_queue_ticket', JSON.stringify(res.data));
    } catch (err) {
      console.error("Join queue error", err);
      setErrorMessage(err.response?.data?.error || "Could not connect to queue server. Please try again.");
    } finally {
      setIsJoining(false);
    }
  };

  const resetTicket = () => {
    localStorage.removeItem('smart_queue_ticket');
    setTicket(null);
    setScore(0);
    setIsGameRunning(false);
    setGameOver(false);
  };

  const startSnakeGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    directionRef.current = { x: 0, y: -1 };
    nextDirectionRef.current = { x: 0, y: -1 };
    setGameOver(false);
    setScore(0);
    setIsGameRunning(true);
  };

  return (
    <div style={{ textAlign: 'center', padding: '20px', fontFamily: 'Arial', backgroundColor: '#f0f2f5', minHeight: '100vh', paddingBottom: '90px' }}>
      <style>{`
        @keyframes scroll { 0% { transform: translateX(100%); } 100% { transform: translateX(-180%); } }
        .ticker-wrap { width: 100%; overflow: hidden; background: #202124; padding: 15px 0; position: fixed; bottom: 0; left: 0; z-index: 1000; }
        .ticker-move { display: inline-block; white-space: nowrap; animation: scroll 60s linear infinite; }
        .ticker-move:hover { animation-play-state: paused; }
        .news-item { color: #8ab4f8; text-decoration: none; margin-right: 60px; font-weight: bold; }
      `}</style>

      <h1 style={{ color: '#1a73e8' }}>Smart Queue</h1>

      {errorMessage && (
        <div style={{ maxWidth: '400px', margin: '15px auto', backgroundColor: '#fce8e6', color: '#c5221f', padding: '12px', borderRadius: '8px', fontWeight: 'bold' }}>
          {errorMessage}
        </div>
      )}

      {!ticket ? (
        <div style={{ background: 'white', padding: '40px', borderRadius: '25px', boxShadow: '0 10px 30px rgba(0,0,0,0.1)', marginTop: '40px', display: 'inline-block', maxWidth: '400px', width: '90%' }}>
          <h2 style={{ marginBottom: '20px', color: '#333' }}>Join the Line</h2>
          <input
            type="text"
            placeholder="Your name (optional)"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            style={{ width: '100%', boxSizing: 'border-box', padding: '14px', borderRadius: '10px', border: '1px solid #ccc', fontSize: '16px', marginBottom: '20px' }}
          />
          <button
            onClick={joinQueue}
            disabled={isJoining}
            style={{ width: '100%', padding: '18px', backgroundColor: isJoining ? '#a0c3ff' : '#1a73e8', color: 'white', border: 'none', borderRadius: '15px', cursor: isJoining ? 'not-allowed' : 'pointer', fontWeight: 'bold', fontSize: '20px' }}
          >
            {isJoining ? 'JOINING...' : 'GET TICKET'}
          </button>
        </div>
      ) : (
        <div style={{ maxWidth: '500px', margin: 'auto' }}>
          <div style={{ background: 'white', padding: '20px', borderRadius: '15px', marginBottom: '15px', borderTop: '8px solid #1a73e8', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
            <p style={{ margin: 0, color: '#666', fontSize: '14px', fontWeight: 'bold' }}>YOUR TICKET</p>
            <h2 style={{ fontSize: '60px', margin: '10px 0' }}>#{ticket.ticketNumber}</h2>
            {ticket.customerName && ticket.customerName !== 'Customer' && (
              <p style={{ color: '#555', margin: '5px 0' }}>Name: {ticket.customerName}</p>
            )}
            <p>Status: <strong style={{ color: ticket.status === 'Serving' ? '#34a853' : ticket.status === 'Completed' ? '#5f6368' : '#1a73e8' }}>{ticket.status}</strong></p>
          </div>

          {ticket.status === 'Waiting' && (
            <div style={{ background: '#202124', padding: '20px', borderRadius: '20px', color: 'white' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                <span>Snake Game 🐍</span>
                <span>Score: {score}</span>
              </div>
              
              {/* GAME BOARD WITH ISOLATED TOUCH ACTION */}
              <div 
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                style={{ touchAction: 'none', width: '100%', maxWidth: '300px', height: '300px', backgroundColor: '#000', margin: 'auto', position: 'relative', border: '2px solid #444', display: 'grid', gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`, gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)` }}
              >
                {(!isGameRunning || gameOver) && (
                  <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.85)', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', zIndex: 10 }}>
                    <h3>{gameOver ? "GAME OVER" : "Ready to Play?"}</h3>
                    <button onClick={startSnakeGame} style={{ padding: '10px 20px', backgroundColor: '#1a73e8', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Start Game</button>
                  </div>
                )}
                {snake.map((seg, i) => <div key={i} style={{ gridColumnStart: seg.x + 1, gridRowStart: seg.y + 1, backgroundColor: i === 0 ? '#8ab4f8' : '#34a853', borderRadius: '2px' }} />)}
                <div style={{ gridColumnStart: food.x + 1, gridRowStart: food.y + 1, backgroundColor: '#ea4335', borderRadius: '50%' }} />
              </div>
              <p style={{ fontSize: '12px', marginTop: '10px', color: '#888' }}>Desktop: Arrow Keys | Mobile: Swipe</p>
            </div>
          )}

          {ticket.status === 'Serving' && (
            <div style={{ background: '#34a853', color: 'white', padding: '40px', borderRadius: '20px', fontSize: '24px', fontWeight: 'bold' }}>
              🎉 YOUR TURN! PLEASE PROCEED TO COUNTER.
            </div>
          )}

          {ticket.status === 'Completed' && (
            <div style={{ background: '#fff', padding: '30px', borderRadius: '15px', marginTop: '15px', boxShadow: '0 4px 10px rgba(0,0,0,0.05)' }}>
              <h3>Service Complete!</h3>
              <p style={{ color: '#666' }}>Thank you for visiting.</p>
              <button onClick={resetTicket} style={{ padding: '12px 24px', backgroundColor: '#1a73e8', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>
                Get New Ticket
              </button>
            </div>
          )}
        </div>
      )}

      <div className="ticker-wrap">
        <div className="ticker-move">
          {news.map((n, i) => (
            <a key={i} href={n.link} target="_blank" rel="noreferrer" className="news-item"> • {n.title}</a>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CustomerView;
