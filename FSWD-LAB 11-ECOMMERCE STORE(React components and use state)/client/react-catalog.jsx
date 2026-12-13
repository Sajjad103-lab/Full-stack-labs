import { createElement, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { cartService } from '../public/js/services/cart.service.js';
import { productService } from '../public/js/services/product.service.js';
import { handleApiError } from '../public/js/utils/errors.js';
import { money, stars } from '../public/js/utils/format.js';
import { session } from '../public/js/services/session.service.js';
import { presentationFor } from '../public/js/data/product-presentation.js';
import { productImage } from '../public/js/views/product-image.js';

const h = createElement;
const NEXT = 'index.html#shop';
const CATEGORIES = ['All', 'Tea', 'Teaware'];

function ProductCard({ product, busy, onAdd }) {
  const look = presentationFor(product);
  return h('div', { className: 'col-6 col-lg-3', key: product.id },
    h('article', { className: 'product-card' },
      h('div', { className: 'product-art', style: { background: look.tone },
        dangerouslySetInnerHTML: { __html: productImage(product, look) } }),
      h('div', { className: 'product-body' },
        h('span', { className: 'product-cat' }, product.category),
        h('h3', { className: 'product-title' }, product.name),
        h('span', { className: 'rating', 'aria-label': `${look.rating} out of 5 stars` }, stars(look.rating)),
        h('p', { className: 'small text-secondary mt-1' }, product.description),
        h('div', { className: 'd-flex justify-content-between align-items-center mt-auto pt-2' },
          h('span', { className: 'price' }, money(product.price)),
          h('button', {
            className: 'btn btn-leaf btn-sm',
            type: 'button',
            disabled: busy,
            onClick: () => onAdd(product),
          }, busy ? 'Adding…' : 'Add to cart'),
        ),
      ),
    ),
  );
}

function ProductCatalog() {
  const [category, setCategory] = useState('All');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    productService.list(category)
      .then((items) => { if (active) setProducts(items); })
      .catch((err) => { if (active) setError(err.message || 'Unable to load products.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [category]);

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

  return h('section', { 'aria-label': 'Product catalogue' },
    h('div', { className: 'd-flex flex-wrap justify-content-between align-items-end gap-3 mb-4' },
      h('h2', { className: 'mb-0' }, 'The collection'),
      h('div', { className: 'd-flex gap-2', role: 'group', 'aria-label': 'Filter products' },
        CATEGORIES.map((item) => h('button', {
          key: item,
          className: `filter-btn${category === item ? ' active' : ''}`,
          type: 'button',
          'aria-pressed': category === item,
          onClick: () => setCategory(item),
        }, item)),
      ),
    ),
    notice && h('p', { className: 'text-success', role: 'status' }, notice),
    loading
      ? h('p', { className: 'text-secondary', role: 'status' }, 'Loading products…')
      : error
        ? h('p', { className: 'text-danger', role: 'alert' }, error)
        : products.length
          ? h('div', { className: 'row g-4' },
            products.map((product) => h(ProductCard, {
              key: product.id,
              product,
              busy,
              onAdd: addToCart,
            })),
          )
          : h('p', { className: 'text-secondary' }, 'No products found.'),
  );
}

export function mountCatalog() {
  const element = document.getElementById('productCatalog');
  if (!element) throw new Error('Product catalogue mount point was not found.');
  createRoot(element).render(h(ProductCatalog));
}
