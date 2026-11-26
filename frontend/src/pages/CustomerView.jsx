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
  const [highScore, setHighScore] = useState(() => {
    try {
      return parseInt(localStorage.getItem('snake_high_score') || '0', 10);
    } catch {
      return 0;
    }
  });
  const [isGameRunning, setIsGameRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);

  // Decoupled direction refs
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
        setNews([
          { title: "Smart Queue System is active and serving tickets", link: "#" },
          { title: "Enjoy the Retro Arcade game while your number approaches", link: "#" }
        ]);
      }
    };
    fetchNews();
  }, []);

  // 2. Snake Game Logic
  const gameTick = useCallback(() => {
    directionRef.current = nextDirectionRef.current;
    const currentDir = directionRef.current;
    if (currentDir.x === 0 && currentDir.y === 0) return;

    setSnake(prevSnake => {
      const head = { x: prevSnake[0].x + currentDir.x, y: prevSnake[0].y + currentDir.y };

      // Wall or self-collision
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

      // Food eaten
      if (head.x === food.x && head.y === food.y) {
        setScore(s => {
          const newScore = s + 1;
          setHighScore(prevHigh => {
            if (newScore > prevHigh) {
              try { localStorage.setItem('snake_high_score', String(newScore)); } catch { /* ignore */ }
              return newScore;
            }
            return prevHigh;
          });
          return newScore;
        });

        // Spawn new food not on snake body
        let newFood;
        do {
          newFood = {
            x: Math.floor(Math.random() * GRID_SIZE),
            y: Math.floor(Math.random() * GRID_SIZE)
          };
        } while (newSnake.some(s => s.x === newFood.x && s.y === newFood.y));

        setFood(newFood);
      } else {
        newSnake.pop();
      }

      return newSnake;
    });
  }, [GRID_SIZE, food]);

  useEffect(() => {
    if (!isGameRunning) return;
    const interval = setInterval(gameTick, 140);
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

  // Mobile Swipe Controls
  const handleTouchStart = (e) => {
    setTouchStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
  };

  const handleTouchEnd = (e) => {
    if (!touchStart || !isGameRunning) return;
    const touchEnd = { x: e.changedTouches[0].clientX, y: e.changedTouches[0].clientY };
    const dx = touchEnd.x - touchStart.x;
    const dy = touchEnd.y - touchStart.y;
    const dir = directionRef.current;

    if (Math.abs(dx) > 25 || Math.abs(dy) > 25) {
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

  // 3. Status Polling
  useEffect(() => {
    if (!ticket || ticket.status === 'Completed') return;

    const pollStatus = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/tickets/${ticket._id}`);
        if (res.data && (res.data.status !== ticket.status || res.data.ticketNumber !== ticket.ticketNumber)) {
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
      setErrorMessage(err.response?.data?.error || "Could not connect to queue server. Please ensure the backend is running.");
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
    <div style={{
      minHeight: 'calc(100vh - 64px)',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '36px 16px 100px',
      backgroundColor: 'var(--bg-app)',
    }}>
      {/* Header Info */}
      <div style={{ textAlign: 'center', marginBottom: '28px', maxWidth: '520px' }}>
        <h1 style={{
          fontSize: '32px',
          fontWeight: '800',
          letterSpacing: '-0.8px',
          color: 'var(--text-main)',
          marginBottom: '8px'
        }}>
          Customer Waiting Portal
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '15px' }}>
          Reserve your spot in line, track real-time queue status, and stay engaged with our retro arcade.
        </p>
      </div>

      {errorMessage && (
        <div style={{
          maxWidth: '480px',
          width: '100%',
          marginBottom: '20px',
          backgroundColor: 'var(--danger-light)',
          color: 'var(--danger-hover)',
          border: '1px solid var(--danger-border)',
          padding: '12px 18px',
          borderRadius: 'var(--radius-md)',
          fontSize: '14px',
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <span>⚠️</span>
          <span>{errorMessage}</span>
        </div>
      )}

      {!ticket ? (
        /* JOIN QUEUE CARD */
        <div style={{
          maxWidth: '440px',
          width: '100%',
          backgroundColor: 'var(--bg-surface)',
          padding: '40px 32px',
          borderRadius: 'var(--radius-xl)',
          boxShadow: 'var(--shadow-xl)',
          border: '1px solid var(--border)',
          textAlign: 'center'
        }}>
          <div style={{
            width: '64px',
            height: '64px',
            margin: '0 auto 20px',
            borderRadius: '20px',
            backgroundColor: 'var(--primary-light)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '32px',
            border: '1px solid var(--primary-border)'
          }}>
            🎟️
          </div>

          <h2 style={{ fontSize: '22px', fontWeight: '700', marginBottom: '8px', color: 'var(--text-main)' }}>
            Take a Ticket
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>
            Enter your name to generate your unique queue pass.
          </p>

          <div style={{ marginBottom: '20px', textAlign: 'left' }}>
            <label style={{ display: 'block', fontSize: '13px', fontWeight: '600', color: 'var(--text-main)', marginBottom: '8px' }}>
              Your Name (Optional)
            </label>
            <input
              type="text"
              placeholder="e.g. Sarah Jenkins"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              style={{
                width: '100%',
                padding: '14px 16px',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border)',
                backgroundColor: 'var(--bg-subtle)',
                fontSize: '15px',
                color: 'var(--text-main)',
                outline: 'none',
                transition: 'border 0.2s, box-shadow 0.2s'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = 'var(--primary)';
                e.target.style.boxShadow = '0 0 0 3px rgba(37, 99, 235, 0.15)';
                e.target.style.backgroundColor = '#fff';
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'var(--border)';
                e.target.style.boxShadow = 'none';
                e.target.style.backgroundColor = 'var(--bg-subtle)';
              }}
            />
          </div>

          <button
            onClick={joinQueue}
            disabled={isJoining}
            style={{
              width: '100%',
              padding: '16px',
              background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
              color: 'white',
              border: 'none',
              borderRadius: 'var(--radius-md)',
              fontSize: '16px',
              fontWeight: '700',
              cursor: isJoining ? 'not-allowed' : 'pointer',
              opacity: isJoining ? 0.7 : 1,
              boxShadow: '0 4px 14px rgba(37, 99, 235, 0.35)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px'
            }}
          >
            {isJoining ? (
              <><span>⏳</span> Generating Ticket...</>
            ) : (
              <><span>Get Ticket</span> <span>➔</span></>
            )}
          </button>
        </div>
      ) : (
        /* TICKET ACTIVE VIEW */
        <div style={{ maxWidth: '480px', width: '100%', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* DIGITAL BOARDING PASS CARD */}
          <div style={{
            backgroundColor: 'var(--bg-surface)',
            borderRadius: 'var(--radius-xl)',
            overflow: 'hidden',
            boxShadow: 'var(--shadow-xl)',
            border: '1px solid var(--border)',
          }}>
            {/* Top Accent Strip */}
            <div style={{
              height: '8px',
              background: ticket.status === 'Serving'
                ? 'linear-gradient(90deg, #10b981, #059669)'
                : ticket.status === 'Completed'
                ? 'linear-gradient(90deg, #64748b, #475569)'
                : 'linear-gradient(90deg, #2563eb, #4f46e5)'
            }} />

            <div style={{ padding: '28px 24px', textAlign: 'center' }}>
              {/* Status Pill */}
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 14px',
                borderRadius: '30px',
                fontSize: '13px',
                fontWeight: '700',
                marginBottom: '16px',
                backgroundColor: ticket.status === 'Serving'
                  ? 'var(--success-light)'
                  : ticket.status === 'Completed'
                  ? 'var(--bg-subtle)'
                  : 'var(--primary-light)',
                color: ticket.status === 'Serving'
                  ? 'var(--success)'
                  : ticket.status === 'Completed'
                  ? 'var(--text-muted)'
                  : 'var(--primary)',
                border: `1px solid ${
                  ticket.status === 'Serving'
                    ? 'var(--success-border)'
                    : ticket.status === 'Completed'
                    ? 'var(--border)'
                    : 'var(--primary-border)'
                }`
              }}>
                <span style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: 'currentColor',
                  animation: ticket.status === 'Waiting' || ticket.status === 'Serving' ? 'pulseGlow 2s infinite' : 'none'
                }} />
                <span>
                  {ticket.status === 'Waiting' && 'Waiting in Line'}
                  {ticket.status === 'Serving' && "Now Serving — It's Your Turn!"}
                  {ticket.status === 'Completed' && 'Service Completed'}
                </span>
              </div>

              <div style={{ color: 'var(--text-muted)', fontSize: '12px', fontWeight: '700', letterSpacing: '1px', textTransform: 'uppercase' }}>
                Your Ticket Number
              </div>

              <div style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '76px',
                fontWeight: '800',
                color: ticket.status === 'Serving' ? 'var(--success)' : 'var(--text-main)',
                lineHeight: 1.1,
                margin: '8px 0 16px',
                letterSpacing: '-2px'
              }}>
                #{ticket.ticketNumber}
              </div>

              {ticket.customerName && ticket.customerName !== 'Customer' && (
                <div style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  backgroundColor: 'var(--bg-subtle)',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '13px',
                  fontWeight: '600',
                  color: 'var(--text-main)'
                }}>
                  <span>👤</span>
                  <span>{ticket.customerName}</span>
                </div>
              )}
            </div>
          </div>

          {/* SERVING NOTIFICATION HERO */}
          {ticket.status === 'Serving' && (
            <div style={{
              backgroundColor: 'var(--success)',
              color: 'white',
              padding: '28px 24px',
              borderRadius: 'var(--radius-xl)',
              boxShadow: '0 12px 30px rgba(16, 185, 129, 0.35)',
              textAlign: 'center',
              animation: 'pulseGlow 2s infinite'
            }}>
              <div style={{ fontSize: '38px', marginBottom: '8px' }}>🎉</div>
              <h2 style={{ fontSize: '24px', fontWeight: '800', margin: '0 0 8px', color: 'white' }}>
                PLEASE PROCEED TO COUNTER
              </h2>
              <p style={{ opacity: 0.9, fontSize: '15px' }}>
                The service counter is ready to assist ticket <strong>#{ticket.ticketNumber}</strong>.
              </p>
            </div>
          )}

          {/* COMPLETED VIEW */}
          {ticket.status === 'Completed' && (
            <div style={{
              backgroundColor: 'var(--bg-surface)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-xl)',
              padding: '32px 24px',
              textAlign: 'center',
              boxShadow: 'var(--shadow-md)'
            }}>
              <div style={{ fontSize: '42px', marginBottom: '12px' }}>✨</div>
              <h3 style={{ fontSize: '20px', fontWeight: '700', marginBottom: '8px' }}>
                Service Completed
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '14px', marginBottom: '24px' }}>
                Thank you for your visit. Have a wonderful day!
              </p>
              <button
                onClick={resetTicket}
                style={{
                  padding: '12px 28px',
                  backgroundColor: 'var(--primary)',
                  color: 'white',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  fontSize: '14px',
                  fontWeight: '700',
                  cursor: 'pointer'
                }}
              >
                Get Another Ticket
              </button>
            </div>
          )}

          {/* RETRO ARCADE SNAKE GAME (WHILE WAITING) */}
          {ticket.status === 'Waiting' && (
            <div style={{
              backgroundColor: '#0f172a',
              borderRadius: 'var(--radius-xl)',
              padding: '24px',
              color: 'white',
              boxShadow: '0 20px 30px rgba(15, 23, 42, 0.4)',
              border: '1px solid #1e293b'
            }}>
              {/* Arcade Header */}
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '16px',
                paddingBottom: '12px',
                borderBottom: '1px solid #1e293b'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '20px' }}>🕹️</span>
                  <span style={{ fontWeight: '800', fontSize: '14px', letterSpacing: '0.5px', color: '#94a3b8', textTransform: 'uppercase' }}>
                    Waiting Lounge Arcade
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '12px', fontSize: '13px', fontFamily: 'var(--font-mono)' }}>
                  <span style={{ color: '#38bdf8' }}>Score: <strong>{score}</strong></span>
                  <span style={{ color: '#f59e0b' }}>Best: <strong>{highScore}</strong></span>
                </div>
              </div>

              {/* GAME BOARD CANVAS */}
              <div
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
                style={{
                  touchAction: 'none',
                  width: '100%',
                  maxWidth: '300px',
                  height: '300px',
                  backgroundColor: '#020617',
                  margin: '0 auto',
                  position: 'relative',
                  borderRadius: '12px',
                  border: '2px solid #334155',
                  overflow: 'hidden',
                  display: 'grid',
                  gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`,
                  gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)`
                }}
              >
                {(!isGameRunning || gameOver) && (
                  <div style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundColor: 'rgba(2, 6, 23, 0.88)',
                    backdropFilter: 'blur(4px)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 20
                  }}>
                    <div style={{ fontSize: '28px', marginBottom: '8px' }}>
                      {gameOver ? '💀' : '🐍'}
                    </div>
                    <h3 style={{
                      fontSize: '18px',
                      fontWeight: '800',
                      marginBottom: '4px',
                      color: gameOver ? '#f43f5e' : '#f8fafc'
                    }}>
                      {gameOver ? 'GAME OVER' : 'Snake Retro'}
                    </h3>
                    {gameOver && (
                      <p style={{ color: '#94a3b8', fontSize: '13px', marginBottom: '14px' }}>
                        Final Score: {score}
                      </p>
                    )}
                    <button
                      onClick={startSnakeGame}
                      style={{
                        padding: '10px 22px',
                        background: 'linear-gradient(135deg, #2563eb, #38bdf8)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontWeight: '700',
                        fontSize: '14px',
                        cursor: 'pointer',
                        boxShadow: '0 4px 12px rgba(56, 189, 248, 0.4)'
                      }}
                    >
                      {gameOver ? 'Play Again' : 'Start Playing'}
                    </button>
                  </div>
                )}

                {/* Snake Segments */}
                {snake.map((seg, i) => (
                  <div
                    key={i}
                    style={{
                      gridColumnStart: seg.x + 1,
                      gridRowStart: seg.y + 1,
                      backgroundColor: i === 0 ? '#38bdf8' : '#0284c7',
                      borderRadius: i === 0 ? '4px' : '2px',
                      boxShadow: i === 0 ? '0 0 6px #38bdf8' : 'none'
                    }}
                  />
                ))}

                {/* Food Pellet */}
                <div
                  style={{
                    gridColumnStart: food.x + 1,
                    gridRowStart: food.y + 1,
                    backgroundColor: '#f43f5e',
                    borderRadius: '50%',
                    boxShadow: '0 0 10px #f43f5e'
                  }}
                />
              </div>

              {/* Controls Footer */}
              <div style={{
                marginTop: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                fontSize: '12px',
                color: '#64748b'
              }}>
                <span>⌨️ Desktop: Arrow Keys</span>
                <span>👆 Mobile: Swipe</span>
              </div>
            </div>
          )}
        </div>
      )}

      {/* LIVE NEWS TICKER */}
      <div style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: '#0f172a',
        borderTop: '1px solid #1e293b',
        height: '48px',
        display: 'flex',
        alignItems: 'center',
        zIndex: 90,
        overflow: 'hidden'
      }}>
        {/* Ticker Badge */}
        <div style={{
          backgroundColor: '#1e293b',
          color: '#f8fafc',
          padding: '0 18px',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '12px',
          fontWeight: '800',
          letterSpacing: '0.5px',
          zIndex: 2,
          boxShadow: '4px 0 10px rgba(0,0,0,0.3)',
          flexShrink: 0
        }}>
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: '#ef4444',
            animation: 'pulseGlow 2s infinite'
          }} />
          <span>LIVE TECH FEED</span>
        </div>

        {/* Scrolling text */}
        <div style={{
          flex: 1,
          overflow: 'hidden',
          whiteSpace: 'nowrap'
        }}>
          <div style={{
            display: 'inline-block',
            animation: 'tickerScroll 60s linear infinite'
          }}>
            {news.map((item, idx) => (
              <a
                key={idx}
                href={item.link}
                target="_blank"
                rel="noreferrer"
                style={{
                  color: '#94a3b8',
                  textDecoration: 'none',
                  marginRight: '48px',
                  fontSize: '13px',
                  fontWeight: '600',
                  transition: 'color 0.2s'
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#38bdf8'; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#94a3b8'; }}
              >
                <span style={{ color: '#38bdf8', marginRight: '6px' }}>•</span>
                {item.title}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerView;
