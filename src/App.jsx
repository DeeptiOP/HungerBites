import { motion, useReducedMotion } from "motion/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { lazy } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  Clock3,
  Coffee,
  Instagram,
  MapPin,
  Menu as MenuIcon,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  X,
} from "lucide-react";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import PizzaWheel from "./PizzaWheel.jsx";

gsap.registerPlugin(ScrollTrigger);
const VideoScene = lazy(() => import("./VideoScene.jsx"));
const VideoDiagnostics = lazy(() => import("./VideoDiagnostics.jsx"));

const products = [
  {
    id: 1,
    name: "Velvet Cappuccino",
    category: "Coffee",
    description: "Double espresso, silky steamed milk, cocoa dust.",
    price: 5.5,
    tag: "BEST SELLER",
    image:
      "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 2,
    name: "Little Black",
    category: "Coffee",
    description: "A bold, beautiful double-shot espresso.",
    price: 3.75,
    tag: "",
    image:
      "https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 3,
    name: "Salted Caramel Latte",
    category: "Coffee",
    description: "House espresso, caramel, a little sea salt.",
    price: 6.25,
    tag: "A LITTLE TREAT",
    image:
      "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 4,
    name: "Cloud Nine Cold Brew",
    category: "Cold",
    description: "Slow-steeped for 18 hours. Gone in five.",
    price: 5.75,
    tag: "",
    image:
      "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 5,
    name: "Mocha Frappe",
    category: "Cold",
    description: "Chocolate, coffee, ice. The works.",
    price: 6.5,
    tag: "",
    image:
      "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=900&q=85",
  },
  {
    id: 6,
    name: "Cocoa Cloud",
    category: "Chocolate",
    description: "Slow-melted dark chocolate, made for lingering.",
    price: 5.25,
    tag: "",
    image:
      "https://images.unsplash.com/photo-1481391319762-47dff72954d9?auto=format&fit=crop&w=900&q=85",
  },
];

const food = [
  {
    name: "The after-hours burger",
    type: "STACKED & SAUCY",
    image:
      "https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=85",
  },
  {
    name: "A very good morning",
    type: "SWEET THINGS",
    image:
      "https://images.unsplash.com/photo-1484723091739-30a097e8f929?auto=format&fit=crop&w=1000&q=85",
  },
  {
    name: "Golden hour, served",
    type: "THE LITTLE BITES",
    image:
      "https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=1000&q=85",
  },
];

function MagneticButton({ children, className = "", ...props }) {
  const button = useRef();
  const reducedMotion = useReducedMotion();
  const handleMove = (event) => {
    if (
      reducedMotion ||
      window.matchMedia("(pointer: coarse)").matches
    ) return;
    const rect = button.current.getBoundingClientRect();
    gsap.to(button.current, {
      x: (event.clientX - rect.left - rect.width / 2) * 0.12,
      y: (event.clientY - rect.top - rect.height / 2) * 0.16,
      duration: 0.35,
      ease: "power3.out",
    });
  };
  const reset = () =>
    gsap.to(button.current, {
      x: 0,
      y: 0,
      duration: reducedMotion ? 0 : 0.55,
      ease: "elastic.out(1, .4)",
    });

  return (
    <a
      ref={button}
      className={`button ${className}`}
      onMouseMove={handleMove}
      onMouseLeave={reset}
      {...props}
    >
      {children}
    </a>
  );
}

function CustomCursor() {
  const cursor = useRef();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (reducedMotion || window.matchMedia("(pointer: coarse)").matches) {
      return undefined;
    }

    gsap.set(cursor.current, { xPercent: -50, yPercent: -50 });
    const handleMove = (event) => {
      cursor.current.classList.add("is-visible");
      gsap.to(cursor.current, {
        x: event.clientX,
        y: event.clientY,
        duration: 0.13,
        ease: "power2.out",
        overwrite: "auto",
      });
    };
    const handleTarget = (event) => {
      cursor.current.classList.toggle(
        "is-active",
        Boolean(event.target.closest("a, button")),
      );
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerover", handleTarget);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerover", handleTarget);
    };
  }, [reducedMotion]);

  return <span className="custom-cursor" ref={cursor} aria-hidden="true" />;
}

function App() {
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [category, setCategory] = useState("All");
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState("");
  const lenisRef = useRef(null);
  const reducedMotion = useReducedMotion();
  const categories = ["All", "Coffee", "Cold", "Chocolate"];

  useEffect(() => {
    const lenis = reducedMotion
      ? null
      : new Lenis({ duration: 1.15, smoothWheel: true });
    lenisRef.current = lenis;
    const ticker = (time) => lenis?.raf(time * 1000);
    if (lenis) {
      lenis.on("scroll", ScrollTrigger.update);
      gsap.ticker.add(ticker);
    }
    gsap.ticker.lagSmoothing(0);

    const context = gsap.context(() => {
      if (reducedMotion) return;
      gsap.from(".hero-copy > *", {
        y: 32,
        opacity: 0,
        duration: 1,
        stagger: 0.12,
        ease: "power3.out",
        delay: 0.25,
      });
      gsap.utils.toArray(".reveal").forEach((element) => {
        gsap.fromTo(
          element,
          { y: 35, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: { trigger: element, start: "top 84%" },
          },
        );
      });
      gsap.from(".product-card", {
        y: 36,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: "power3.out",
        scrollTrigger: { trigger: ".menu-grid", start: "top 80%" },
      });
    });

    return () => {
      context.revert();
      if (lenis) {
        gsap.ticker.remove(ticker);
        lenis.destroy();
      }
      if (lenisRef.current === lenis) lenisRef.current = null;
    };
  }, [reducedMotion]);

  const scrollToPosition = useCallback((position) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(position, { duration: 0.9 });
    } else {
      window.scrollTo({ top: position, behavior: "auto" });
    }
  }, []);

  const visibleProducts = products.filter((product) => {
    const matchesCategory = category === "All" || product.category === category;
    const term = query.trim().toLowerCase();
    const matchesSearch =
      !term ||
      `${product.name} ${product.description} ${product.category}`
        .toLowerCase()
        .includes(term);
    return matchesCategory && matchesSearch;
  });

  const addToCart = (product) => {
    setCart((items) => {
      const existing = items.find((item) => item.id === product.id);
      return existing
        ? items.map((item) =>
            item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
          )
        : [...items, { ...product, quantity: 1 }];
    });
    setNotice(`${product.name} added to your bag`);
    window.setTimeout(() => setNotice(""), 2400);
  };

  const changeQuantity = (id, delta) =>
    setCart((items) =>
      items
        .map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );

  const cartCount = cart.reduce((total, item) => total + item.quantity, 0);
  const cartTotal = cart
    .reduce((total, item) => total + item.price * item.quantity, 0)
    .toFixed(2);

  return (
    <>
      <CustomCursor />
      <div className="scroll-progress" aria-hidden="true">
        <span />
      </div>
      <div className="site-shell">
        <header className="site-header">
          <a className="wordmark" href="#home" aria-label="HungerBites home">
            HUNGER<span>BITES</span><i>.</i>
          </a>
          <nav className={`nav-links ${mobileMenuOpen ? "is-open" : ""}`}>
            <a href="#story" onClick={() => setMobileMenuOpen(false)}>Our story</a>
            <a href="#menu" onClick={() => setMobileMenuOpen(false)}>The menu</a>
            <a href="#good-things" onClick={() => setMobileMenuOpen(false)}>Good things</a>
            <a href="#visit" onClick={() => setMobileMenuOpen(false)}>Find us</a>
          </nav>
          <div className="header-actions">
            <button
              className="icon-button search-trigger"
              onClick={() => {
                setSearchOpen((open) => !open);
                document.querySelector("#menu")?.scrollIntoView({ behavior: "smooth" });
              }}
              aria-label="Search menu"
            >
              <Search size={18} />
            </button>
            <button className="bag-button" onClick={() => setCartOpen(true)}>
              <ShoppingBag size={17} />
              <span>Bag</span>
              <b>{cartCount}</b>
            </button>
            <button
              className="icon-button mobile-menu-trigger"
              onClick={() => setMobileMenuOpen((open) => !open)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            >
              {mobileMenuOpen ? <X size={20} /> : <MenuIcon size={20} />}
            </button>
          </div>
        </header>
        <Suspense fallback={null}>
          <VideoScene />
        </Suspense>

        <main>
          <div id="journey">
            <section className="hero" id="home">
              <div className="hero-glow" />
              <div className="hero-grain" />
              <div className="hero-copy">
                <p className="eyebrow"><span /> YOUR NEW FAVOURITE CORNER</p>
                <h1>Good coffee.<br /><em>Great moments.</em></h1>
                <p className="hero-description">
                  Discover the art of coffee, delicious bites and
                  unforgettable little moments.
                </p>
                <div className="hero-actions">
                  <MagneticButton className="button-light" href="#menu">
                    Explore the menu <ArrowUpRight size={16} />
                  </MagneticButton>
                  <a className="text-link" href="#visit">
                    Come on in <ArrowRight size={15} />
                  </a>
                </div>
                <div className="hero-note">
                  <span className="note-rule" />
                  <span>GOOD THINGS ARE BREWING</span>
                  <span className="note-index">01 — 08</span>
                </div>
              </div>
              <div className="hero-side-note">MADE SLOW. ENJOYED OFTEN.</div>
              <a className="scroll-cue" href="#story">
                <span>SCROLL TO SLOW DOWN</span>
                <ArrowDown size={14} />
              </a>
              <div className="cup-caption"><span>01</span> THE EVERYDAY RITUAL</div>
            </section>

            <section className="story-section story-mocha" id="story">
              <div className="story-index reveal">A GOOD THING TAKES TIME <span>— 01</span></div>
              <div className="story-copy reveal">
                <p className="eyebrow">THE FIRST SIP</p>
                <h2>Every cup<br />has a <em>story.</em></h2>
                <p>
                  It starts with a little patience, a lot of care, and beans
                  worth waking up for. The rest? That’s the good part.
                </p>
                <a className="underlined-link" href="#menu">A little more about us <ArrowRight size={15} /></a>
              </div>
              <div className="story-mark">HB<br /><i>°</i></div>
              <div className="story-footer"><span>GOOD COFFEE, NO SHORTCUTS.</span><span>SCENE 02 / 08</span></div>
            </section>

            <section className="story-section story-cream" id="craft">
              <div className="craft-orbit" aria-hidden="true">GOOD THINGS TAKE TIME · GOOD THINGS TAKE TIME ·</div>
              <div className="story-copy story-copy-right reveal">
                <p className="eyebrow">A LITTLE BIT OF MAGIC</p>
                <h2>Brewed with passion.<br /><em>Served with love.</em></h2>
                <p>
                  Thoughtfully sourced, freshly ground, and made just the way
                  you like it. No fuss. Just really, really good coffee.
                </p>
                <div className="craft-facts">
                  <span><b>01</b> GOOD BEANS</span>
                  <span><b>02</b> REAL MILK</span>
                  <span><b>03</b> MADE WITH LOVE</span>
                </div>
              </div>
              <div className="story-footer"><span>A CUP ABOVE THE ORDINARY.</span><span>SCENE 03 / 08</span></div>
            </section>

            <section className="signature-section" id="signature">
              <div className="signature-image reveal">
                <img
                  src={products[0].image}
                  alt={products[0].name}
                  loading="lazy"
                />
                <span>HB / THE SIGNATURE POUR</span>
              </div>
              <div className="signature-copy reveal">
                <p className="eyebrow">04 / A HOUSE FAVOURITE</p>
                <h2>Make room<br />for your <em>usual.</em></h2>
                <p>
                  A double espresso, silky steamed milk, and a little cocoa.
                  Meet the cup that makes an ordinary day feel considered.
                </p>
                <div className="signature-product">
                  <span>{products[0].name}</span>
                  <b>${products[0].price.toFixed(2)}</b>
                </div>
                <div className="signature-actions">
                  <button
                    className="button button-dark"
                    onClick={() => addToCart(products[0])}
                  >
                    Add to bag <Plus size={15} />
                  </button>
                  <a className="underlined-link" href="#menu">
                    Explore the menu <ArrowRight size={15} />
                  </a>
                </div>
              </div>
              <span className="signature-mark" aria-hidden="true">04</span>
            </section>

            <PizzaWheel
              onScrollTo={scrollToPosition}
              onOrder={(pizza) => {
                addToCart(pizza);
                setCartOpen(true);
              }}
            />

          <section className="menu-section" id="menu">
            <div className="section-topline reveal">
              <span>06 / THE GOOD STUFF</span>
              <span>MADE FRESH. MADE FOR YOU.</span>
            </div>
            <div className="menu-heading reveal">
              <div>
                <p className="eyebrow">SOMETHING FOR YOUR SOUL</p>
                <h2>Meet your <em>usual.</em></h2>
              </div>
              <p>One to sip slowly. One to take with you.<br />Or both. We don’t judge.</p>
            </div>
            <div className="menu-tools">
              <div className="category-tabs" role="tablist" aria-label="Filter menu">
                {categories.map((item) => (
                  <button
                    className={category === item ? "active" : ""}
                    key={item}
                    onClick={() => setCategory(item)}
                    role="tab"
                    aria-selected={category === item}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div className={`menu-search ${searchOpen ? "is-open" : ""}`}>
                <Search size={16} />
                <input
                  aria-label="Search drinks"
                  placeholder="Find your favourite..."
                  value={query}
                  onFocus={() => setSearchOpen(true)}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query && (
                  <button aria-label="Clear search" onClick={() => setQuery("")}>
                    <X size={15} />
                  </button>
                )}
              </div>
            </div>
            <div className="menu-grid">
              {visibleProducts.map((product) => (
                <article className="product-card" key={product.id}>
                  <div className="product-image-wrap">
                    <img src={product.image} alt={product.name} loading="lazy" />
                    {product.tag && <span className="product-tag">{product.tag}</span>}
                    <button
                      className="quick-add"
                      onClick={() => addToCart(product)}
                      aria-label={`Add ${product.name} to bag`}
                    >
                      <Plus size={19} />
                    </button>
                  </div>
                  <div className="product-info">
                    <div><h3>{product.name}</h3><span>${product.price.toFixed(2)}</span></div>
                    <p>{product.description}</p>
                    <button className="product-add" onClick={() => addToCart(product)}>
                      ADD TO BAG <ArrowUpRight size={14} />
                    </button>
                  </div>
                </article>
              ))}
              {visibleProducts.length === 0 && (
                <p className="empty-search">Nothing brewing under “{query}”. Try another sip?</p>
              )}
            </div>
            <a className="menu-all-link" href="#visit">GOOD THINGS, ALL DAY LONG <ArrowRight size={15} /></a>
          </section>

          <section className="food-section" id="good-things">
            <div className="food-intro reveal">
              <p className="eyebrow">07 / NOT JUST A PRETTY CUP</p>
              <h2>Come hungry.<br /><em>Leave happy.</em></h2>
              <p>For the just-one-more-bite kind of days.</p>
            </div>
            <div className="food-grid">
              {food.map((item, index) => (
                <a className={`food-card food-card-${index + 1}`} href="#visit" key={item.name}>
                  <div className="food-image"><img src={item.image} alt={item.name} loading="lazy" /></div>
                  <div className="food-card-info">
                    <div><span>{item.type}</span><h3>{item.name}</h3></div>
                    <ArrowUpRight size={18} />
                  </div>
                </a>
              ))}
            </div>
            <p className="food-footnote">A VERY GOOD REASON TO TAKE THE LONG WAY HOME.</p>
          </section>
          </div>

          <section className="visit-section" id="visit">
            <div className="visit-image">
              <img
                src="https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=1800&q=90"
                alt="Warm, welcoming neighbourhood café"
                loading="lazy"
              />
              <span className="image-stamp">YOUR<br />KIND OF<br />PLACE.</span>
            </div>
            <div className="visit-copy">
              <p className="eyebrow">08 / PULL UP A CHAIR</p>
              <h2>Stay a<br /><em>little longer.</em></h2>
              <p className="visit-description">
                A neighbourhood kind of place, made for your everyday
                detours, catch-ups and one-more-cup moments.
              </p>
              <div className="visit-details">
                <div><MapPin size={17} /><span><b>COME FIND US</b><br />Your neighbourhood, right around the corner</span></div>
                <div><Clock3 size={17} /><span><b>WHEN WE’RE HERE</b><br />Every day, from your first coffee to your last bite</span></div>
              </div>
              <MagneticButton className="button-dark" href="mailto:hello@hungerbites.example?subject=Hello%20HungerBites">
                Say hello <ArrowRight size={16} />
              </MagneticButton>
              <p className="details-note">Hours and location are ready to connect to your café’s real details.</p>
            </div>
          </section>

          <section className="quote-section">
            <Coffee size={22} strokeWidth={1.4} />
            <blockquote>“The kind of coffee that makes<br />you <em>stay for another.</em>”</blockquote>
            <p>— THE NEIGHBOURHOOD, PROBABLY</p>
            <div className="quote-dots"><i /><i /><i /></div>
          </section>
        </main>

        <footer className="site-footer">
          <a className="footer-wordmark" href="#home">HUNGER<span>BITES</span><i>.</i></a>
          <span className="footer-note">GOOD COFFEE. GREAT MOMENTS.</span>
          <div className="footer-links">
            <a href="#menu">The menu</a><a href="#story">Our story</a>
            <a href="mailto:hello@hungerbites.example">Say hello</a>
            <a href="#home" aria-label="Instagram"><Instagram size={17} /></a>
          </div>
          <span className="copyright">© HUNGERBITES 2026</span>
        </footer>
      </div>

      {cartOpen && (
        <div className="drawer-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setCartOpen(false);
        }}>
          <motion.aside
            className="cart-drawer"
            aria-label="Your bag"
            role="dialog"
            aria-modal="true"
            initial={{ x: 28, opacity: 0.7 }}
            animate={{ x: 0, opacity: 1 }}
            transition={{ duration: 0.28, ease: "easeOut" }}
          >
            <div className="drawer-header">
              <div><span>THE GOOD STUFF</span><h2>Your bag <i>({cartCount})</i></h2></div>
              <button className="icon-button" onClick={() => setCartOpen(false)} aria-label="Close bag"><X size={20} /></button>
            </div>
            {cart.length ? (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <img src={item.image} alt="" />
                      <div className="cart-item-info">
                        <h3>{item.name}</h3><span>${item.price.toFixed(2)}</span>
                        <div className="quantity-control">
                          <button aria-label={`Remove one ${item.name}`} onClick={() => changeQuantity(item.id, -1)}><Minus size={13} /></button>
                          <span>{item.quantity}</span>
                          <button aria-label={`Add one ${item.name}`} onClick={() => changeQuantity(item.id, 1)}><Plus size={13} /></button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="cart-summary">
                  <div><span>Subtotal</span><b>${cartTotal}</b></div>
                  <p>Pickup &amp; delivery options can be connected when your ordering service is ready.</p>
                  <button className="checkout-button" onClick={() => {
                    setNotice("Your bag is ready — connect a checkout provider to place your order.");
                    setCartOpen(false);
                    window.setTimeout(() => setNotice(""), 4000);
                  }}>CONTINUE TO CHECKOUT <ArrowRight size={16} /></button>
                  <button className="keep-shopping" onClick={() => setCartOpen(false)}>KEEP LOOKING</button>
                </div>
              </>
            ) : (
              <div className="empty-cart">
                <ShoppingBag size={30} strokeWidth={1.2} />
                <h3>A little room for something lovely.</h3>
                <p>Your bag’s waiting for that first good thing.</p>
                <button className="checkout-button" onClick={() => setCartOpen(false)}>EXPLORE THE MENU <ArrowRight size={16} /></button>
              </div>
            )}
          </motion.aside>
        </div>
      )}
      {notice && <div className="toast"><Check size={16} />{notice}</div>}
      {import.meta.env.DEV && (
        <Suspense fallback={null}>
          <VideoDiagnostics />
        </Suspense>
      )}
    </>
  );
}

export default App;
