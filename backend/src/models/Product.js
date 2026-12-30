import mongoose from 'mongoose';

export const CATEGORIES = ['Dresses', 'Tops', 'Kids', 'Gowns', 'Sarees', 'Skirts'];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    color: { type: String, default: '' },
    // Whole rupees. No price yet means customers ask on Messenger instead of ordering.
    price: { type: Number, min: 1, default: null },
    images: { type: [String], default: [] },
    sizes: [
      {
        _id: false,
        size: { type: String, required: true }, // what the cart and orders use, like "Black / M"
        color: { type: String, default: '' },
        label: { type: String, default: '' },
        stock: { type: Number, required: true, min: 0 },
      },
    ],
    featured: { type: Boolean, default: false },
    active: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export const Product = mongoose.model('Product', productSchema);
