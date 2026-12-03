const { EntitySchema } = require('typeorm');

const numericTransformer = {
  to: (value) => value,
  from: (value) => Number(value),
};

class User {}
class Session {}
class Product {}
class Review {}
class CartItem {}
class Order {}
class OrderItem {}

const UserEntity = new EntitySchema({
  name: 'User',
  target: User,
  tableName: 'users',
  columns: {
    id: { type: 'integer', primary: true, generated: 'identity' },
    name: { type: 'varchar', length: 120 },
    email: { type: 'varchar', length: 320, unique: true },
    salt: { type: 'varchar', length: 32 },
    hash: { type: 'varchar', length: 64 },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
  },
  relations: {
    sessions: { type: 'one-to-many', target: 'Session', inverseSide: 'user' },
    orders: { type: 'one-to-many', target: 'Order', inverseSide: 'user' },
  },
});

const SessionEntity = new EntitySchema({
  name: 'Session',
  target: Session,
  tableName: 'sessions',
  columns: {
    token: { type: 'varchar', length: 48, primary: true },
    userId: { name: 'user_id', type: 'integer' },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
  },
  relations: {
    user: {
      type: 'many-to-one',
      target: 'User',
      inverseSide: 'sessions',
      joinColumn: { name: 'user_id', referencedColumnName: 'id' },
      onDelete: 'CASCADE',
    },
  },
});

const ProductEntity = new EntitySchema({
  name: 'Product',
  target: Product,
  tableName: 'products',
  columns: {
    id: { type: 'integer', primary: true, generated: 'identity' },
    name: { type: 'varchar', length: 160 },
    category: { type: 'varchar', length: 80 },
    price: { type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer },
    image: { type: 'varchar', length: 500 },
    description: { type: 'text' },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
    updatedAt: { name: 'updated_at', type: 'timestamptz', updateDate: true },
  },
  indices: [{ columns: ['category'] }],
});

const ReviewEntity = new EntitySchema({
  name: 'Review',
  target: Review,
  tableName: 'reviews',
  columns: {
    id: { type: 'integer', primary: true, generated: 'identity' },
    author: { type: 'varchar', length: 120 },
    rating: { type: 'smallint' },
    text: { type: 'text' },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
  },
  indices: [{ columns: ['createdAt'] }],
});

const CartItemEntity = new EntitySchema({
  name: 'CartItem',
  target: CartItem,
  tableName: 'cart_items',
  columns: {
    userId: { name: 'user_id', type: 'integer', primary: true },
    productId: { name: 'product_id', type: 'integer', primary: true },
    qty: { type: 'smallint' },
    updatedAt: { name: 'updated_at', type: 'timestamptz', updateDate: true },
  },
  relations: {
    user: {
      type: 'many-to-one',
      target: 'User',
      joinColumn: { name: 'user_id', referencedColumnName: 'id' },
      onDelete: 'CASCADE',
    },
    product: {
      type: 'many-to-one',
      target: 'Product',
      joinColumn: { name: 'product_id', referencedColumnName: 'id' },
      onDelete: 'RESTRICT',
    },
  },
});

const OrderEntity = new EntitySchema({
  name: 'Order',
  target: Order,
  tableName: 'orders',
  columns: {
    id: { type: 'varchar', length: 32, primary: true },
    userId: { name: 'user_id', type: 'integer' },
    subtotal: { type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer },
    shipping: { type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer },
    total: { type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer },
    contactName: { name: 'contact_name', type: 'varchar', length: 120 },
    contactEmail: { name: 'contact_email', type: 'varchar', length: 320 },
    deliveryAddress: { name: 'delivery_address', type: 'varchar', length: 300 },
    deliveryCity: { name: 'delivery_city', type: 'varchar', length: 120 },
    deliveryPostal: { name: 'delivery_postal', type: 'varchar', length: 20 },
    payment: { type: 'varchar', length: 32 },
    status: { type: 'varchar', length: 32 },
    createdAt: { name: 'created_at', type: 'timestamptz', createDate: true },
  },
  relations: {
    user: {
      type: 'many-to-one',
      target: 'User',
      inverseSide: 'orders',
      joinColumn: { name: 'user_id', referencedColumnName: 'id' },
      onDelete: 'RESTRICT',
    },
    items: { type: 'one-to-many', target: 'OrderItem', inverseSide: 'order' },
  },
  indices: [{ columns: ['userId', 'createdAt'] }],
});

const OrderItemEntity = new EntitySchema({
  name: 'OrderItem',
  target: OrderItem,
  tableName: 'order_items',
  columns: {
    id: { type: 'integer', primary: true, generated: 'identity' },
    orderId: { name: 'order_id', type: 'varchar', length: 32 },
    productId: { name: 'product_id', type: 'integer' },
    name: { type: 'varchar', length: 160 },
    image: { type: 'varchar', length: 500, nullable: true },
    price: { type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer },
    qty: { type: 'smallint' },
    lineTotal: { name: 'line_total', type: 'numeric', precision: 10, scale: 2, transformer: numericTransformer },
  },
  relations: {
    order: {
      type: 'many-to-one',
      target: 'Order',
      inverseSide: 'items',
      joinColumn: { name: 'order_id', referencedColumnName: 'id' },
      onDelete: 'CASCADE',
    },
    product: {
      type: 'many-to-one',
      target: 'Product',
      joinColumn: { name: 'product_id', referencedColumnName: 'id' },
      onDelete: 'RESTRICT',
    },
  },
  indices: [{ columns: ['orderId'] }],
});

module.exports = {
  User,
  Session,
  Product,
  Review,
  CartItem,
  Order,
  OrderItem,
  entities: [
    UserEntity,
    SessionEntity,
    ProductEntity,
    ReviewEntity,
    CartItemEntity,
    OrderEntity,
    OrderItemEntity,
  ],
};
