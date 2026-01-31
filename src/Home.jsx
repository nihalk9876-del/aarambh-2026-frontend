import { useState, useEffect } from 'react'
import './App.css'
import LiveScore from './Components/LiveScore'
import SwarajyaSection from './Components/SwarajyaSection'
import logo from './assets/logo.png'
import { FaTimes } from 'react-icons/fa'
import batsmanImg from './assets/batsman.png'
import bowlerImg from './assets/bowler.png'
import bgCricket from './assets/ball_cricket.png'
import bgFootball from './assets/ball_football.png'
import bgVolleyball from './assets/ball_volleyball.png'
import bgHandball from './assets/ball_handball.png'

const Section = ({ id, title, children, bg = 'transparent' }) => (
    <section id={id} className="section-common" style={{ background: bg }}>
        <h2 className="section-title">{title}</h2>
        <div className="container">
            {children}
        </div>
    </section>
)

function Home() {
    const fmt = (n) => n.toString().padStart(2, '0')
    const [mounted, setMounted] = useState(false)
    const [animationPlayed, setAnimationPlayed] = useState(false)
    const [animating, setAnimating] = useState(false)
    const [menuOpen, setMenuOpen] = useState(false)

    const [timeLeft, setTimeLeft] = useState({
        days: 40,
        hours: 23,
        minutes: 54,
        seconds: 16
    })

    // Scroll Lock & Animation Trigger
    useEffect(() => {
        setMounted(true)

        const handleScroll = (e) => {
            if (!animationPlayed && window.scrollY < 50) {
                if (e.deltaY > 0) { // Scrolling down
                    e.preventDefault()
                    if (!animating) {
                        triggerAnimation()
                    }
                }
            }
        }

        window.addEventListener('wheel', handleScroll, { passive: false })
        return () => window.removeEventListener('wheel', handleScroll)
    }, [animationPlayed, animating])

    const triggerAnimation = () => {
        setAnimating(true)
        setTimeout(() => {
            setAnimating(false)
            setAnimationPlayed(true)
            document.getElementById('about').scrollIntoView({ behavior: 'smooth' })
        }, 2500)
    }

    // Timer logic
    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft(prev => {
                let { days, hours, minutes, seconds } = prev
                if (seconds > 0) seconds--
                else {
                    seconds = 59
                    if (minutes > 0) minutes--
                    else {
                        minutes = 59
                        if (hours > 0) hours--
                        else {
                            hours = 23
                            if (days > 0) days--
                        }
                    }
                }
                return { days, hours, minutes, seconds }
            })
        }, 1000)
        return () => clearInterval(timer)
    }, [])


    return (
        <div style={{ position: 'relative', overflowX: 'hidden' }}>
            <LiveScore />

            {/* Background */}
            <div style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                zIndex: -1,
                background: 'linear-gradient(rgba(0,0,0,0.85), rgba(0,0,0,0.95)), url("https://images.unsplash.com/photo-1531415074968-036ba1b575da?q=80&w=2067&auto=format&fit=crop")',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                backgroundAttachment: 'fixed'
            }}></div>

            {/* Animation Overlay */}
            {(!animationPlayed || animating) && (
                <div className="cricket-overlay">
                    <img src={batsmanImg} className={`batsman ${animating ? 'anim-bat' : ''}`} alt="Batsman" />
                    <img src={bowlerImg} className="bowler" alt="Bowler" />
                    <div className={`ball ${animating ? 'anim-ball' : ''}`}></div>
                </div>
            )}

            {/* Navigation */}
            <nav className={`navbar ${menuOpen ? 'nav-open' : ''}`}>
                <div className="nav-logo-container">
                    <img src={logo} alt="Aarambh Logo" className="nav-logo" />
                </div>

                {/* Mobile Menu Icon (3 Vertical Lines) */}
                <div className="mobile-menu-icon" onClick={() => setMenuOpen(!menuOpen)}>
                    {menuOpen ? <FaTimes /> : (
                        <>
                            <div className="bar"></div>
                            <div className="bar"></div>
                            <div className="bar"></div>
                        </>
                    )}
                </div>

                <div className={`nav-links ${menuOpen ? 'active' : ''}`}>
                    {[
                        { name: 'Home', id: 'home' },
                        { name: 'About', id: 'about' },
                        { name: 'Sports', id: 'sports' },
                        { name: 'Swarajya', id: 'swarajya' },
                        { name: 'Accomodation', id: 'accomodation' },
                        { name: 'Gallery', id: 'gallery' },
                        { name: 'Mentors', id: 'mentors' }
                    ].map((item) => (
                        <a key={item.name} href={`#${item.id}`} className="nav-link" onClick={() => setMenuOpen(false)}>
                            {item.name}
                        </a>
                    ))}
                </div>

                {menuOpen && <div className="menu-overlay" onClick={() => setMenuOpen(false)}></div>}
            </nav>

            {/* Hero Section */}
            <section id="home" className="hero-section">
                <div className="hero-content" style={{
                    opacity: (mounted && !animating) ? 1 : (animating ? 0.3 : 0),
                    transform: mounted ? 'translateY(0)' : 'translateY(20px)',
                    transition: 'all 0.8s ease-out'
                }}>
                    <div className="hero-logo-wrapper">
                        <img src={logo} alt="Aarambh Main Logo" className="hero-logo-img" />
                    </div>
                    <div className="hero-text-container">
                        <h1 className="hero-title">AARAMBH 2026</h1>
                        <h3 className="hero-subtitle">Annual Sports Festival • Where Champions Rise</h3>
                    </div>
                </div>

                {/* Countdown */}
                {!animating && (
                    <div className="countdown-wrapper" style={{ opacity: mounted ? 1 : 0 }}>
                        <div className="timer-wrapper">
                            <div className="timer-bg" style={{ backgroundImage: `url(${bgCricket})` }}></div>
                            <div className="timer-text">
                                <span className="countdown-val">{fmt(timeLeft.days)}</span>
                                <span className="countdown-lbl">Days</span>
                            </div>
                        </div>
                        <span className="separator">:</span>
                        <div className="timer-wrapper">
                            <div className="timer-bg" style={{ backgroundImage: `url(${bgFootball})` }}></div>
                            <div className="timer-text">
                                <span className="countdown-val">{fmt(timeLeft.hours)}</span>
                                <span className="countdown-lbl">Hours</span>
                            </div>
                        </div>
                        <span className="separator">:</span>
                        <div className="timer-wrapper">
                            <div className="timer-bg" style={{ backgroundImage: `url(${bgVolleyball})` }}></div>
                            <div className="timer-text">
                                <span className="countdown-val">{fmt(timeLeft.minutes)}</span>
                                <span className="countdown-lbl">Mins</span>
                            </div>
                        </div>
                        <span className="separator">:</span>
                        <div className="timer-wrapper">
                            <div className="timer-bg" style={{ backgroundImage: `url(${bgHandball})` }}></div>
                            <div className="timer-text">
                                <span className="countdown-val">{fmt(timeLeft.seconds)}</span>
                                <span className="countdown-lbl">Secs</span>
                            </div>
                        </div>
                    </div>
                )}
            </section>

            {/* Other Sections */}
            <Section id="about" title="About" bg="rgba(0,0,0,0.5)">
                <p style={{
                    fontSize: '1.2rem',
                    lineHeight: 1.8,
                    color: '#e0e0e0',
                    maxWidth: '800px',
                    textAlign: 'center',
                    margin: '0 auto',
                    fontWeight: 300
                }}>
                    Welcome to the ultimate celebration of athleticism, teamwork, and passion.
                    Aarambh 2026 brings together the best talents to compete, conquer, and create history.
                </p>
            </Section>
            <Section id="sports" title="Sports"><p style={{ textAlign: 'center', color: '#aaa' }}>Content coming soon...</p></Section>
            <Section id="swarajya" title="Swarajya" bg="rgba(255, 140, 0, 0.1)">
                <p style={{ textAlign: 'center', color: '#ffb347', fontSize: '1.2rem', fontWeight: 'bold', marginBottom: '40px' }}>
                    The Kingdom of Self-Rule 🚩
                </p>
                <SwarajyaSection />
            </Section>
            <Section id="accomodation" title="Accomodation" bg="rgba(0,0,0,0.5)"><p style={{ textAlign: 'center', color: '#aaa' }}>Content coming soon...</p></Section>
            <Section id="gallery" title="Gallery"><p style={{ textAlign: 'center', color: '#aaa' }}>Content coming soon...</p></Section>
            <Section id="mentors" title="Mentors" bg="rgba(0,0,0,0.5)"><p style={{ textAlign: 'center', color: '#aaa' }}>Content coming soon...</p></Section>

            {/* Footer */}
            <footer style={{
                textAlign: 'center',
                padding: '20px',
                background: '#020617',
                color: '#64748b',
                marginTop: '40px',
                fontSize: '0.9rem'
            }}>
                <p>© 2026 Aarambh Sports Festival. All rights reserved.</p>
                <a href="/admin" style={{ color: '#334155', textDecoration: 'none', fontSize: '0.8rem', marginTop: '10px', display: 'inline-block' }}>Admin Login</a>
            </footer>
        </div>
    )
}

export default Home
