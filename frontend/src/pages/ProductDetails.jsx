import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import './ProductDetails.css'

const sampleProducts = [
  {
    id: 1,
    name: 'Wireless Headphones',
    category: 'Electronics',
    price: 129,
    stock: 15,
    image: null,
    gradient: 'linear-gradient(135deg, #ede9fe, #c4b5fd)',
    description:
      'Immerse yourself in rich, balanced sound with active noise cancellation, plush ear cushions, and up to 30 hours of battery life.',
  },
  {
    id: 2,
    name: 'Classic Denim Jacket',
    category: 'Fashion',
    price: 89,
    stock: 8,
    image: null,
    gradient: 'linear-gradient(135deg, #dbeafe, #93c5fd)',
    description:
      'A timeless denim layer with a relaxed fit, durable stitching, and a washed finish that pairs effortlessly with any outfit.',
  },
  {
    id: 3,
    name: 'Ceramic Table Lamp',
    category: 'Home & Living',
    price: 64,
    stock: 22,
    image: null,
    gradient: 'linear-gradient(135deg, #fef3c7, #fcd34d)',
    description:
      'Bring warm ambient light to your desk or bedside with this handcrafted ceramic base and softly diffused fabric shade.',
  },
  {
    id: 4,
    name: 'Smart Watch',
    category: 'Electronics',
    price: 199,
    stock: 4,
    image: null,
    gradient: 'linear-gradient(135deg, #d1fae5, #6ee7b7)',
    description:
      'Stay on top of your day with fitness tracking, notifications, and a crisp always-on display in a lightweight, water-resistant design.',
  },
  {
    id: 5,
    name: 'Linen Throw Pillow',
    category: 'Home & Living',
    price: 34,
    stock: 18,
    image: null,
    gradient: 'linear-gradient(135deg, #fce7f3, #f9a8d4)',
    description:
      'Soft, breathable linen with a subtle woven texture and a removable cover, perfect for refreshing your sofa or favorite chair.',
  },
  {
    id: 6,
    name: 'Leather Crossbody Bag',
    category: 'Fashion',
    price: 145,
    stock: 11,
    image: null,
    gradient: 'linear-gradient(135deg, #ffedd5, #fdba74)',
    description:
      'Compact yet roomy, this smooth leather bag features an adjustable strap and organized compartments for everyday essentials.',
  },
  {
    id: 7,
    name: 'Bluetooth Speaker',
    category: 'Electronics',
    price: 79,
    stock: 9,
    image: null,
    gradient: 'linear-gradient(135deg, #e0e7ff, #a5b4fc)',
    description:
      'Portable, punchy sound with deep bass, a durable finish, and 12 hours of playtime wherever your day takes you.',
  },
  {
    id: 8,
    name: 'Oak Wall Shelf',
    category: 'Home & Living',
    price: 58,
    stock: 6,
    image: null,
    gradient: 'linear-gradient(135deg, #ccfbf1, #5eead4)',
    description:
      'Solid oak with a clean, minimal profile and hidden mounting hardware to display books, plants, and small decor.',
  },
]

function ProductDetails() {
  const { id } = useParams()
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  const product = sampleProducts.find((item) => item.id === Number(id))

  if (!product) {
    return (
      <main className="product-details-page">
        <div className="product-not-found">
          <h1>Product not found</h1>
          <p>We couldn&apos;t find a product with ID &ldquo;{id}&rdquo;.</p>
          <Link to="/products" className="back-link">
            Back to Products
          </Link>
        </div>
      </main>
    )
  }

  const handleQuantityChange = (event) => {
    const value = Number(event.target.value)
    setQuantity(Math.max(1, Number.isFinite(value) ? Math.floor(value) : 1))
    setAdded(false)
  }

  return (
    <main className="product-details-page">
      <Link to="/products" className="back-link back-link-top">
        &larr; Back to Products
      </Link>

      <div className="product-details-card">
        <div className="details-image-wrap">
          {product.image ? (
            <img
              className="details-image"
              src={product.image}
              alt={product.name}
            />
          ) : (
            <div
              className="details-image details-placeholder"
              style={{ background: product.gradient }}
            >
              <svg
                className="details-placeholder-icon"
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
              <span className="details-category-tag">
                {product.category}
              </span>
            </div>
          )}
        </div>

        <div className="details-info">
          <span className="details-category">{product.category}</span>
          <h1>{product.name}</h1>
          <p className="details-price">${product.price.toFixed(2)}</p>
          <p className="details-description">{product.description}</p>

          <p
            className={`details-stock${
              product.stock <= 5 ? ' low-stock' : ''
            }`}
          >
            {product.stock > 0
              ? product.stock <= 5
                ? `Low stock — only ${product.stock} left`
                : `In stock — ${product.stock} available`
              : 'Out of stock'}
          </p>

          <div className="details-actions">
            <div className="quantity-control">
              <label htmlFor="product-quantity">Quantity</label>
              <input
                id="product-quantity"
                type="number"
                min="1"
                value={quantity}
                onChange={handleQuantityChange}
              />
            </div>

            <button type="button" className="add-to-cart" onClick={() => setAdded(true)}>
              Add to Cart
            </button>
          </div>

          {added && (
            <p className="cart-message" role="status">
              Added {quantity} {quantity === 1 ? 'item' : 'items'} to your cart!
              (Demo only)
            </p>
          )}
        </div>
      </div>
    </main>
  )
}

export default ProductDetails
