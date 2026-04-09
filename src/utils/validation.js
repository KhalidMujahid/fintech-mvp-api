const { z } = require('zod');

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Invalid email address'),
  phone: z.string().min(10, 'Phone number must be at least 10 characters'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const transferSchema = z.object({
  recipientId: z.string().uuid('Invalid recipient ID'),
  amount: z.number().positive('Amount must be positive').max(1000000, 'Amount exceeds limit'),
  narration: z.string().max(255, 'Narration too long').optional(),
});

const fundWalletSchema = z.object({
  amount: z.number().positive('Amount must be positive').max(1000000, 'Amount exceeds limit'),
});

const withdrawSchema = z.object({
  bankName: z.string().min(1, 'Bank name is required'),
  accountNumber: z.string().min(10, 'Account number must be at least 10 digits'),
  accountName: z.string().min(1, 'Account name is required'),
  amount: z.number().positive('Amount must be positive').max(1000000, 'Amount exceeds limit'),
});

const createMerchantSchema = z.object({
  businessName: z.string().min(2, 'Business name must be at least 2 characters'),
});

const paymentLinkSchema = z.object({
  amount: z.number().positive('Amount must be positive').max(1000000, 'Amount exceeds limit'),
  description: z.string().max(255, 'Description too long').optional(),
});

function validate(schema) {
  return (req, res, next) => {
    try {
      req.body = schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors = error.errors.map((e) => ({ field: e.path.join('.'), message: e.message }));
        return res.status(400).json({ success: false, errors });
      }
      next(error);
    }
  };
}

module.exports = {
  registerSchema,
  loginSchema,
  transferSchema,
  fundWalletSchema,
  withdrawSchema,
  createMerchantSchema,
  paymentLinkSchema,
  validate,
};
