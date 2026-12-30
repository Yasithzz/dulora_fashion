import { randomInt } from 'node:crypto';
import { HttpError } from './middleware/error.js';
import { NEXT_STATUS, Order } from './models/Order.js';
import { Product } from './models/Product.js';

const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const newOrderNo = () =>
  `DL-${Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('')}`;

// Takes stock only if enough is left, in one database step, so two buyers cannot get the same last piece.
export async function takeStock(lines) {
  const taken = [];
  try {
    for (const line of lines) {
      const result = await Product.updateOne(
        { _id: line.productId, active: true, sizes: { $elemMatch: { size: line.size, stock: { $gte: line.qty } } } },
        { $inc: { 'sizes.$.stock': -line.qty } },
      );
      if (!result.modifiedCount) {
        throw new HttpError(409, `Not enough stock left for ${line.name} (${line.size}). Please update your cart.`);
      }
      taken.push(line);
    }
  } catch (error) {
    await returnStock(taken);
    throw error;
  }
}

export async function returnStock(lines) {
  for (const line of lines) {
    await Product.updateOne(
      { _id: line.productId, 'sizes.size': line.size },
      { $inc: { 'sizes.$.stock': line.qty } },
    );
  }
}

export async function changeStatus(order, status) {
  if (!NEXT_STATUS[order.status].includes(status)) {
    throw new HttpError(409, `An order that is ${order.status} cannot be changed to ${status}.`);
  }
  // Matching on the old status means a cancel can only return stock once.
  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    { status },
    { returnDocument: 'after' },
  );
  if (!updated) throw new HttpError(409, 'This order was just changed. Refresh and try again.');
  if (status === 'cancelled') await returnStock(updated.items);
  return updated;
}
