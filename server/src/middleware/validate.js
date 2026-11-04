// Small validation helpers - keep the spec's rules for product fields in one
// place so both the API and (via the docs) the client mirror the same checks.

export function badRequest(res, message) {
  return res.status(400).json({ success: false, message });
}

export function validateProductBody(body) {
  const errors = [];
  const { name, brand, price, description, image, stock, category } = body;

  if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.length > 120))
    errors.push('name is required (max 120 chars)');
  if (brand !== undefined && (typeof brand !== 'string' || !brand.trim()))
    errors.push('brand is required');
  if (price !== undefined && (!Number.isFinite(price) || price < 0))
    errors.push('price must be a non-negative number (cents)');
  if (description !== undefined && (typeof description !== 'string' || !description.trim()))
    errors.push('description is required');
  if (image !== undefined && (typeof image !== 'string' || !/^https?:\/\/.+/.test(image)))
    errors.push('image must be a valid http(s) URL');
  if (stock !== undefined && (!Number.isInteger(stock) || stock < 0))
    errors.push('stock must be a non-negative integer');
  if (category !== undefined && (typeof category !== 'string' || !category.trim()))
    errors.push('category is required');

  return errors;
}

export function requireFields(body, fields) {
  return fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
}
