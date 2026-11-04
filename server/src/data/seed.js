import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import Product from '../models/Product.js';

// Seed script: `npm run seed` creates an admin, a demo customer and a set of cars.
const cars = [
  { name: 'Golf 8 GTI', brand: 'Volkswagen', category: 'Hatchback', price: 3890000, stock: 3, year: 2024, fuel: 'petrol', mileage: 12000, image: 'https://images.unsplash.com/photo-1617814076367-b759c7d7e738?w=800', description: 'Hot hatch with 245 hp, DSG gearbox and digital cockpit.' },
  { name: 'Model 3 Long Range', brand: 'Tesla', category: 'Sedan', price: 4599000, stock: 5, year: 2024, fuel: 'electric', mileage: 0, image: 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800', description: 'Dual motor AWD, 629 km WLTP range, Autopilot included.' },
  { name: 'X5 xDrive45e', brand: 'BMW', category: 'SUV', price: 7290000, stock: 2, year: 2023, fuel: 'hybrid', mileage: 24000, image: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800', description: 'Plug-in hybrid SUV with xDrive and premium package.' },
  { name: 'A4 Avant 40 TDI', brand: 'Audi', category: 'Estate', price: 4250000, stock: 4, year: 2023, fuel: 'diesel', mileage: 31000, image: 'https://images.unsplash.com/photo-1603584173870-7f23fdae1b7a?w=800', description: 'Efficient diesel estate, quattro, Matrix LED headlights.' },
  { name: 'Mustang Mach-E', brand: 'Ford', category: 'SUV', price: 5190000, stock: 3, year: 2024, fuel: 'electric', mileage: 8000, image: 'https://images.unsplash.com/photo-1617704548623-340376564e68?w=800', description: 'Extended range RWD, panoramic roof, BlueCruise capable.' },
  { name: 'Clio E-Tech', brand: 'Renault', category: 'Hatchback', price: 2190000, stock: 6, year: 2024, fuel: 'hybrid', mileage: 0, image: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800', description: 'Full hybrid city car, 145 hp, very low consumption.' },
  { name: 'Octavia RS', brand: 'Skoda', category: 'Estate', price: 3990000, stock: 2, year: 2024, fuel: 'petrol', mileage: 5000, image: 'https://images.unsplash.com/photo-1502877338535-766e1452684a?w=800', description: 'Sporty family estate, 245 hp, huge boot.' },
  { name: 'Duster 4x4', brand: 'Dacia', category: 'SUV', price: 1850000, stock: 8, year: 2024, fuel: 'lpg', mileage: 0, image: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800', description: 'Affordable 4x4 with LPG factory install - cheap to run.' },
  { name: '911 Carrera S', brand: 'Porsche', category: 'Coupe', price: 13990000, stock: 1, year: 2023, fuel: 'petrol', mileage: 9500, image: 'https://images.unsplash.com/photo-1503376763036-066120622c74?w=800', description: '450 hp flat-six, PDK, Sport Chrono package.' },
  { name: 'C-Class C300e', brand: 'Mercedes-Benz', category: 'Sedan', price: 5850000, stock: 3, year: 2024, fuel: 'hybrid', mileage: 11000, image: 'https://images.unsplash.com/photo-1618843479313-40f8afb4b4d8?w=800', description: 'Plug-in hybrid luxury sedan, MBUX, over 100 km EV range.' },
  { name: 'Ioniq 5', brand: 'Hyundai', category: 'SUV', price: 4490000, stock: 4, year: 2024, fuel: 'electric', mileage: 0, image: 'https://images.unsplash.com/photo-1619767886558-efdc259cde1a?w=800', description: '800V ultra-fast charging EV, retro-futuristic design.' },
  { name: '208 GT', brand: 'Peugeot', category: 'Hatchback', price: 2490000, stock: 5, year: 2023, fuel: 'petrol', mileage: 15000, image: 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?w=800', description: 'Compact hatch, 130 hp PureTech, i-Cockpit.' },
];

await connectDB();

await Promise.all([User.deleteMany({}), Product.deleteMany({})]);

const admin = new User({ name: 'Admin', email: 'admin@cars.local', role: 'admin' });
await admin.setPassword('admin123');
await admin.save();

const customer = new User({ name: 'Demo Customer', email: 'user@cars.local', role: 'customer' });
await customer.setPassword('user123');
await customer.save();

await Product.insertMany(cars);

console.log(`Seeded ${cars.length} cars, admin admin@cars.local / admin123, customer user@cars.local / user123`);
await mongoose.disconnect();
