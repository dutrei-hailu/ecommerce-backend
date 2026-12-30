import { Link } from 'react-router-dom'
import './Home.css'

const sampleCategories = [
  {
    name: 'Electronics',
    description: 'Smart tech and everyday gadgets',
    to: '/products',
  },
  {
    name: 'Fashion',
    description: 'Fresh styles for every season',
    to: '/products',
  },
  {
    name: 'Home & Living',
    description: 'Comfort and design for your space',
    to: '/products',
  },
]

const sampleProducts = [
  {
    id: 1,
    name: 'Wireless Headphones',
    category: 'Electronics',
    price: '$129.00',
    image: null,
    gradient: 'linear-gradient(135deg, #ede9fe, #c4b5fd)',
  },
  {
    id: 2,
    name: 'Classic Denim Jacket',
    category: 'Fashion',
    price: '$89.00',
    image: null,
    gradient: 'linear-gradient(135deg, #dbeafe, #93c5fd)',
  },
  {
    id: 3,
    name: 'Ceramic Table Lamp',
    category: 'Home & Living',
    price: '$64.00',
    image: null,
    gradient: 'linear-gradient(135deg, #fef3c7, #fcd34d)',
  },
  {
    id: 4,
    name: 'Smart Watch',
    category: 'Electronics',
    price: '$199.00',
    image: null,
    gradient: 'linear-gradient(135deg, #d1fae5, #6ee7b7)',
  },
]

const categoryIcons = {
  Electronics: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="12" rx="2" />
      <path d="M8 21h8M12 17v4" />
    </svg>
  ),
  Fashion: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3-2 2h-4L8 3Z" />
    </svg>
  ),
  'Home & Living': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Z" />
      <path d="M9 21v-7h6v7" />
    </svg>
  ),
}

function ProductPlaceholder({ product }) {
  return (
    <div className="product-image" style={{ background: product.gradient }}>
      <svg
        className="product-placeholder-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="18" height="18" rx="3" />
        <circle cx="8.5" cy="8.5" r="1.5" />
        <path d="m21 15-5-5L5 21" />
      </svg>
      <span className="product-category-tag">{product.category}</span>
    </div>
  )
}

function Home() {
  return (
    <main className="home">
      <section className="home-hero">
        <div className="hero-content">
          <span className="hero-badge">Welcome to our store</span>
          <h1>Discover Products You&apos;ll Love</h1>
          <p>
            Explore a curated collection of electronics, fashion, and home
            essentials chosen for quality, style, and everyday value.
          </p>
          <Link to="/products" className="hero-button">
            Shop Now
          </Link>
        </div>
        <div className="hero-art" aria-hidden="true">
          <svg viewBox="0 0 240 240" fill="none" aria-hidden="true">
            <circle cx="120" cy="120" r="98" fill="var(--accent-bg)" />
            <circle cx="196" cy="52" r="14" fill="var(--accent)" opacity="0.35" />
            <circle cx="44" cy="190" r="9" fill="var(--accent)" opacity="0.25" />
            <path
              d="M72 88h96l-8 104a8 8 0 0 1-8 7H88a8 8 0 0 1-8-7L72 88Z"
              fill="var(--bg)"
              stroke="var(--accent)"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M96 88V72a24 24 0 0 1 48 0v16"
              stroke="var(--accent)"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <path
              d="M108 128h24M120 116v24"
              stroke="var(--accent)"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </section>

      <section className="home-section">
        <div className="section-header">
          <h2>Featured Categories</h2>
          <p>Find something for every part of your day.</p>
        </div>
        <div className="category-grid">
          {sampleCategories.map((category) => (
            <Link to={category.to} className="category-card" key={category.name}>
              <span className="category-icon">{categoryIcons[category.name]}</span>
              <h3>{category.name}</h3>
              <p>{category.description}</p>
              <span className="category-link">Explore &rarr;</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="home-section">
        <div className="section-header">
          <h2>Featured Products</h2>
          <p>A few favorites to get you started.</p>
        </div>
        <div className="product-grid">
          {sampleProducts.map((product) => (
            <article className="product-card" key={product.id}>
              {product.image ? (
                <img
                  className="product-image"
                  src={product.image}
                  alt={product.name}
                />
              ) : (
                <ProductPlaceholder product={product} />
              )}
              <div className="product-info">
                <h3>{product.name}</h3>
                <p className="product-price">{product.price}</p>
                <Link to={`/products/${product.id}`} className="product-link">
                  View Product
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}

export default Home
