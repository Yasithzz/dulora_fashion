const required = (name) => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing. Add it to backend/.env (see .env.example).`);
  return value;
};

const deliveryFee = Number(process.env.DELIVERY_FEE ?? 400);
if (!Number.isInteger(deliveryFee) || deliveryFee < 0) {
  throw new Error('DELIVERY_FEE must be a whole number of rupees.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  mongoUri: required('MONGODB_URI'),
  jwtSecret: required('JWT_SECRET'),
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173')
    .split(',')
    .map((url) => url.trim().replace(/\/$/, '')),
  deliveryFee,
};
