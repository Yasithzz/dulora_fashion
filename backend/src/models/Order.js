import mongoose from 'mongoose';

// Which status can follow which. Delivered and cancelled are final.
export const NEXT_STATUS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipped', 'cancelled'],
  shipped: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: [],
};

const orderSchema = new mongoose.Schema(
  {
    orderNo: { type: String, required: true, unique: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Name and price are copied so old orders stay correct when a product changes.
    items: [
      {
        _id: false,
        productId: { type: mongoose.Schema.Types.ObjectId, required: true },
        name: String,
        image: String,
        size: String,
        price: Number,
        qty: Number,
      },
    ],
    shipping: {
      name: String,
      phone: String,
      address: String,
      city: String,
      district: String,
      note: String,
    },
    subtotal: { type: Number, required: true },
    deliveryFee: { type: Number, required: true },
    total: { type: Number, required: true },
    paymentMethod: { type: String, enum: ['cod'], default: 'cod' }, // PayHere goes here later
    status: { type: String, enum: Object.keys(NEXT_STATUS), default: 'pending', index: true },
  },
  { timestamps: true },
);

export const Order = mongoose.model('Order', orderSchema);
