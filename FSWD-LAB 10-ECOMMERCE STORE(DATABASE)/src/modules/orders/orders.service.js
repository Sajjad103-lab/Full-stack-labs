const { dataSource } = require('../../db/database');
const { CartItem, Order, OrderItem } = require('../../db/entities');
const HttpError = require('../../core/http-error');
const cartService = require('../cart/cart.service');
const { money } = require('../../utils/money');

function orderResponse(order) {
  const createdAt = order.createdAt instanceof Date
    ? order.createdAt.toISOString()
    : new Date(order.createdAt).toISOString();
  return {
    id: order.id,
    userId: order.userId,
    items: (order.items || []).map((item) => ({
      productId: item.productId,
      name: item.name,
      ...(item.image ? { image: item.image } : {}),
      price: item.price,
      qty: item.qty,
      lineTotal: item.lineTotal,
    })),
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    contact: { name: order.contactName, email: order.contactEmail },
    delivery: {
      address: order.deliveryAddress,
      city: order.deliveryCity,
      postal: order.deliveryPostal,
    },
    payment: order.payment,
    status: order.status,
    createdAt,
  };
}

async function checkout(user, body) {
  const order = await dataSource.transaction(async (manager) => {
    const lines = await manager.getRepository(CartItem).find({
      where: { userId: user.id },
      relations: { product: true },
      order: { productId: 'ASC' },
    });
    const cart = cartService.cartSummary(lines.map((line) => ({
      productId: line.productId,
      name: line.product.name,
      image: line.product.image,
      price: line.product.price,
      qty: line.qty,
      lineTotal: money(line.product.price * line.qty),
    })));
    if (cart.items.length === 0) throw new HttpError(400, 'Your cart is empty');

    const [{ nextval: number }] = await manager.query("SELECT nextval('order_number_seq')");
    const orderId = `KK-${String(number).padStart(5, '0')}`;
    const createdAt = new Date();
    const orderRecord = await manager.getRepository(Order).save({
      id: orderId,
      userId: user.id,
      subtotal: cart.subtotal,
      shipping: cart.shipping,
      total: cart.total,
      contactName: body.name.trim(),
      contactEmail: body.email.trim(),
      deliveryAddress: body.address.trim(),
      deliveryCity: body.city.trim(),
      deliveryPostal: body.postal.trim(),
      payment: body.payment,
      status: 'Placed',
      createdAt,
    });
    const savedItems = await manager.getRepository(OrderItem).save(
      cart.items.map((item) => ({
        orderId,
        productId: item.productId,
        name: item.name,
        image: item.image || null,
        price: item.price,
        qty: item.qty,
        lineTotal: item.lineTotal,
      })),
    );
    await manager.getRepository(CartItem).delete({ userId: user.id });
    return { ...orderRecord, items: savedItems };
  });
  return orderResponse(order);
}

async function listForUser(userId) {
  const orders = await dataSource.getRepository(Order).find({
    where: { userId },
    relations: { items: true },
    order: { createdAt: 'DESC', id: 'DESC' },
  });
  return orders.map(orderResponse);
}

async function getForUser(userId, orderId) {
  const order = await dataSource.getRepository(Order).findOne({
    where: { id: orderId, userId },
    relations: { items: true },
  });
  if (!order) throw new HttpError(404, 'Order not found');
  return orderResponse(order);
}

module.exports = { checkout, listForUser, getForUser };
