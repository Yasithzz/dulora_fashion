import { API_HOST } from './api.js';

export const rupees = (amount) => `Rs. ${amount.toLocaleString('en-LK')}`;
export const priceText = (price) => (price ? rupees(price) : 'Ask for the price');

export const dateTime = (iso) =>
  new Date(iso).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

// Photos saved in the database are served by the API, which has its own address online.
export const photo = (url) => (url?.startsWith('/api/') ? API_HOST + url : url);

export const STATUS_LABEL = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

export const FACEBOOK_URL = 'https://www.facebook.com/profile.php?id=61593856450114';
export const MESSENGER_URL = 'https://m.me/61593856450114';

export const CATEGORIES = ['Dresses', 'Tops', 'Kids', 'Gowns', 'Sarees', 'Skirts'];

export const DISTRICTS = [
  'Ampara', 'Anuradhapura', 'Badulla', 'Batticaloa', 'Colombo', 'Galle', 'Gampaha', 'Hambantota', 'Jaffna',
  'Kalutara', 'Kandy', 'Kegalle', 'Kilinochchi', 'Kurunegala', 'Mannar', 'Matale', 'Matara', 'Monaragala',
  'Mullaitivu', 'Nuwara Eliya', 'Polonnaruwa', 'Puttalam', 'Ratnapura', 'Trincomalee', 'Vavuniya',
];
