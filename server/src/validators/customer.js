const { z } = require('zod');

const createCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(1, 'Name is required'),
    email: z.string().email().optional().or(z.literal('')),
    phone: z.string().optional(),
    gstin: z.string().optional(),
    pan: z.string().optional(),
    billingAddress: z.object({
      street: z.string().optional(),
      city: z.string().optional(),
      state: z.string().optional(),
      pincode: z.string().optional(),
    }).optional(),
    creditLimit: z.number().positive().optional(),
    openingBalance: z.number().optional(),
    notes: z.string().optional(),
  }),
});

module.exports = { createCustomerSchema };
