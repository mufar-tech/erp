const { z } = require('zod');

const createInvoiceSchema = z.object({
  body: z.object({
    customerId: z.string().min(1, 'Customer is required'),
    invoiceDate: z.string().optional(),
    dueDate: z.string().optional(),
    notes: z.string().optional(),
    termsAndConditions: z.string().optional(),
    items: z.array(z.object({
      productId: z.string().min(1, 'Product is required'),
      quantity: z.number().positive('Quantity must be positive'),
      price: z.number().positive('Price must be positive'),
      discountPercent: z.number().min(0).optional(),
      taxRate: z.number().min(0).optional(),
    })).min(1, 'At least one item is required'),
  }),
});

module.exports = { createInvoiceSchema };
