import { $, esc } from '../utils/dom.js';
import { validate, withBusy } from '../utils/form.js';
import { handleApiError } from '../utils/errors.js';
import { toast } from '../views/toast.js';
import { reviewItem } from '../views/review.view.js';
import { session } from '../services/session.service.js';
import { reviewService } from '../services/review.service.js';
import { mountCatalog } from '../../../client/react-catalog.jsx';

export async function homeController() {
  mountCatalog();
  setupReviews();
}

/* ----- reviews ----- */
async function setupReviews() {
  const list = $('#reviewList');

  const draw = async () => {
    list.textContent = 'Loading reviews...';
    try {
      const { reviews } = await reviewService.list();
      list.innerHTML = reviews.length
        ? reviews.map(reviewItem).join('')
        : '<p class="text-secondary">No reviews yet. Be the first!</p>';
    } catch (err) {
      list.innerHTML = `<p class="text-danger">${esc(err.message)}</p>`;
    }
  };
  draw();

  const form = $('#reviewForm');
  if (!session.isLoggedIn()) {
    form.outerHTML = `<p class="text-secondary">Want to share your own? <a href="login.html?next=index.html%23reviews">Log in</a> to write a review.</p>`;
    return;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validate(form)) return;
    await withBusy(form.querySelector('[type=submit]'), async () => {
      try {
        await reviewService.create({ rating: Number(form.rating.value), text: form.text.value.trim() });
        form.reset();
        form.classList.remove('was-validated');
        await draw();
        toast('Thanks, your review is live');
      } catch (err) { handleApiError(err, 'index.html#reviews'); }
    });
  });
}
