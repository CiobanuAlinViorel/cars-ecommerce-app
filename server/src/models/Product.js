import mongoose from 'mongoose';

// A "product" in this shop is a car. `category` covers body types
// (Sedan, SUV, Hatchback, ...). Prices are stored in euro cents to
// avoid floating-point rounding issues.
const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    brand: { type: String, required: true, trim: true, maxlength: 60 },
    price: { type: Number, required: true, min: 0 }, // cents
    description: { type: String, required: true, maxlength: 2000 },
    image: { type: String, required: true },
    stock: { type: Number, required: true, min: 0, default: 0 },
    category: { type: String, required: true, trim: true },
    year: { type: Number, min: 1900, max: 2100 },
    fuel: { type: String, enum: ['petrol', 'diesel', 'electric', 'hybrid', 'lpg'], default: 'petrol' },
    mileage: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', brand: 'text', description: 'text' });
productSchema.index({ category: 1, price: 1 });

export default mongoose.model('Product', productSchema);
