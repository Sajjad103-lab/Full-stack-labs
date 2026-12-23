import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { cartService } from '../public/js/services/cart.service.js';
import { productService } from '../public/js/services/product.service.js';
import { handleApiError } from '../public/js/utils/errors.js';
import { money } from '../public/js/utils/format.js';
import { session } from '../public/js/services/session.service.js';
import { presentationFor } from '../public/js/data/product-presentation.js';
import { productImage } from '../public/js/views/product-image.js';

const NEXT = 'index.html#shop';
const filters = { All: 'All', Tea: 'Loose-Leaf Tea', Teaware: 'Handcrafted Teaware', Best: 'Best Sellers' };
const featured = [1, 5, 2, 6, 8];
const params = new URLSearchParams(location.search);

function ProductCard({ product, busy, onAdd }) {
  const look = presentationFor(product);
  const id = Number(product.id);
  const status = featured.includes(id) ? ' \u00b7 Bestseller' : id === 3 ? ' \u00b7 Specialty' : '';
  return (
    <article className="product-card">
      <div className="product-art" style={{ background: look.tone }}>
        <div dangerouslySetInnerHTML={{ __html: productImage(product, look) }} />
        <span className="product-cat">{product.category}{status}</span>
      </div>
      <div className="product-body">
        <h3 className="product-title">{product.name}</h3>
        <p>{product.description}</p>
        <div className="card-actions">
          <span className="price">{money(product.price)}</span>
          <button className="btn btn-leaf btn-sm" disabled={busy} onClick={() => onAdd(product)}>
            {busy ? 'Adding...' : 'Add to Cart +'}
          </button>
        </div>
      </div>
    </article>
  );
}

function ProductCatalog() {
  const [category, setCategory] = useState(params.get('category') || 'All');
  const [search, setSearch] = useState(params.has('search'));
  const [query, setQuery] = useState('');
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    function navigate({ detail }) {
      setCategory(detail === 'search' ? 'All' : detail);
      setQuery('');
      setSearch(detail === 'search');
      if (detail === 'search') document.querySelector('#catalogSearch')?.focus();
    }
    document.addEventListener('catalog:filter', navigate);
    return () => document.removeEventListener('catalog:filter', navigate);
  }, []);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    productService.list()
      .then((items) => { if (active) setProducts(items); })
      .catch((err) => { if (active) setError(err.message || 'Unable to load products.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 2500);
    return () => clearTimeout(timer);
  }, [notice]);

  async function addToCart(product) {
    if (busy) return;
    if (!session.isLoggedIn()) {
      handleApiError({ status: 401 }, NEXT);
      return;
    }
    setBusy(true);
    setNotice('');
    try {
      await cartService.add(Number(product.id));
      setNotice(`${product.name} added to your cart.`);
    } catch (err) {
      handleApiError(err, NEXT);
    } finally {
      setBusy(false);
    }
  }

  const favorites = featured.map(id => products.find(p => Number(p.id) === id)).filter(Boolean);
  const visible = (category === 'Best' ? favorites : products).filter(p =>
    (category !== 'Tea' && category !== 'Teaware' || p.category === category) &&
    [p.name, p.description, p.category].join(' ').toLowerCase().includes(query.trim().toLowerCase())
  );
  function card(product) {
    return <ProductCard key={product.id} product={product} busy={busy} onAdd={addToCart} />;
  }

  return <>
    <div className="collection-head">
      <h2>Curated Collection</h2>
      <div className="actions" role="group" aria-label="Filter products">
        {Object.entries(filters).map(([key, label]) =>
          <button key={key} className="filter-btn" aria-pressed={category === key}
            onClick={() => setCategory(key)}>{label}</button>)}
      </div>
    </div>
    {search && <div className="search-row">
      <input id="catalogSearch" type="search" className="form-control" autoFocus
        placeholder="Search tea and teaware" aria-label="Search products"
        value={query} onChange={e => setQuery(e.target.value)} />
      <button className="filter-btn" onClick={() => { setSearch(false); setQuery(''); }}>Close</button>
    </div>}
    {notice && <div className="cart-notice" role="status">{notice}</div>}
    {loading ? <p role="status">Loading products...</p> : error ? <p role="alert">{error}</p>
      : visible.length ? <div className="products">{visible.map(card)}</div> : <p>No products found.</p>}
    {favorites.length > 0 && <section className="favorites">
      <div className="collection-head">
        <h2>Customer Favorites</h2>
        <div className="actions">
          {[-1, 1].map(step => <button key={step} className="filter-btn"
            aria-label={step < 0 ? 'Previous favorite' : 'Next favorite'}
            onClick={() => setSlide(i => (i + step + favorites.length) % favorites.length)}>
            {step < 0 ? '\u2039' : '\u203a'}
          </button>)}
        </div>
      </div>
      <div className="products" aria-live="polite">
        {favorites.slice(slide).concat(favorites.slice(0, slide)).slice(0, 4).map(card)}
      </div>
    </section>}
  </>;
}

export function mountCatalog() {
  const element = document.getElementById('productCatalog');
  if (!element) throw new Error('Product catalogue mount point was not found.');
  createRoot(element).render(<ProductCatalog />);
}
