import { useState } from 'react'
import { Link } from 'react-router-dom'
import './Products.css'

const sampleCategories = ['Electronics', 'Fashion', 'Home & Living']

const sampleProducts = [
  {
    id: 1,
    name: 'Wireless Headphones',
    category: 'Electronics',
    price: 129,
    image: null,
    gradient: 'linear-gradient(135deg, #ede9fe, #c4b5fd)',
  },
  {
    id: 2,
    name: 'Classic Denim Jacket',
    category: 'Fashion',
    price: 89,
    image: null,
    gradient: 'linear-gradient(135deg, #dbeafe, #93c5fd)',
  },
  {
    id: 3,
    name: 'Ceramic Table Lamp',
    category: 'Home & Living',
    price: 64,
    image: null,
    gradient: 'linear-gradient(135deg, #fef3c7, #fcd34d)',
  },
  {
    id: 4,
    name: 'Smart Watch',
    category: 'Electronics',
    price: 199,
    image: null,
    gradient: 'linear-gradient(135deg, #d1fae5, #6ee7b7)',
  },
  {
    id: 5,
    name: 'Linen Throw Pillow',
    category: 'Home & Living',
    price: 34,
    image: null,
    gradient: 'linear-gradient(135deg, #fce7f3, #f9a8d4)',
  },
  {
    id: 6,
    name: 'Leather Crossbody Bag',
    category: 'Fashion',
    price: 145,
    image: null,
    gradient: 'linear-gradient(135deg, #ffedd5, #fdba74)',
  },
  {
    id: 7,
    name: 'Bluetooth Speaker',
    category: 'Electronics',
    price: 79,
    image: null,
    gradient: 'linear-gradient(135deg, #e0e7ff, #a5b4fc)',
  },
  {
    id: 8,
    name: 'Oak Wall Shelf',
    category: 'Home & Living',
    price: 58,
    image: null,
    gradient: 'linear-gradient(135deg, #ccfbf1, #5eead4)',
  },
]

function Products() {
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('All')
  const [sort, setSort] = useState('default')

  const normalizedSearch = search.trim().toLowerCase()

  const visibleProducts = sampleProducts
    .filter((product) =>
      product.name.toLowerCase().includes(normalizedSearch),
    )
    .filter((product) => category === 'All' || product.category === category)

  if (sort === 'price-asc') {
    visibleProducts.sort((a, b) => a.price - b.price)
  } else if (sort === 'price-desc') {
    visibleProducts.sort((a, b) => b.price - a.price)
  } else if (sort === 'name-asc') {
    visibleProducts.sort((a, b) => a.name.localeCompare(b.name))
  }

  return (
    <main className="products-page">
      <div className="products-header">
        <h1>Explore Our Products</h1>
        <p>Browse our collection and find something you love.</p>
      </div>

      <div className="products-controls">
        <div className="control-field search-field">
          <label htmlFor="product-search">Search</label>
          <input
            id="product-search"
            type="search"
            placeholder="Search products by name..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <div className="control-field">
          <label htmlFor="category-filter">Category</label>
          <select
            id="category-filter"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="All">All Categories</option>
            {sampleCategories.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="control-field">
          <label htmlFor="product-sort">Sort by</label>
          <select
            id="product-sort"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="default">Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="name-asc">Name: A to Z</option>
          </select>
        </div>
      </div>

      <p className="products-count">
        Showing {visibleProducts.length} of {sampleProducts.length} products
      </p>

      {visibleProducts.length === 0 ? (
        <div className="products-empty">
          <h2>No products found</h2>
          <p>Try a different search term or category.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('')
              setCategory('All')
              setSort('default')
            }}
          >
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="products-grid">
          {visibleProducts.map((product) => (
            <article className="product-card" key={product.id}>
              {product.image ? (
                <img
                  className="product-image"
                  src={product.image}
                  alt={product.name}
                />
              ) : (
                <div
                  className="product-image product-placeholder"
                  style={{ background: product.gradient }}
                >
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
                  <span className="product-category-tag">
                    {product.category}
                  </span>
                </div>
              )}
              <div className="product-info">
                <span className="product-category">{product.category}</span>
                <h2>{product.name}</h2>
                <p className="product-price">${product.price.toFixed(2)}</p>
                <Link to={`/products/${product.id}`} className="product-button">
                  View Details
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  )
}

export default Products
