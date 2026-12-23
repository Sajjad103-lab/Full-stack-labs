import { http } from './http.js';

export const productService = {
  list(category = 'All', q = '') {
    return http.get('/products', { params: {
      category: category === 'All' ? undefined : category,
      q: q || undefined,
    } });
  },
  get: (id) => http.get(`/products/${id}`),
};
