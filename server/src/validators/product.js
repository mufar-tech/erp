const { z } = require('zod');

const createProductSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Product name is required'),
    sku: z.string().optional(),
    barcode: z.string().optional(),
    categoryId: z.string().optional(),
    brand: z.string().optional(),
    unit: z.string().optional(),
    price: z.number().positive('Price must be positive'),
    costPrice: z.number().min(0).optional(),
    wholesalePrice: z.number().positive().optional(),
    mrp: z.number().positive().optional(),
    taxRate: z.number().min(0).max(100).optional(),
    hsnCode: z.string().optional(),
    stock: z.number().min(0).optional(),
    lowStockAlert: z.number().min(0).optional(),
    description: z.string().optional(),
  }),
});

module.exports = { createProductSchema };
