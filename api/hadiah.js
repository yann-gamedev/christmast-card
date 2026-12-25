import config from '../kartu.config.js';
import { redirectToGift } from '../lib/gift.js';

export default function handler(req, res) {
  redirectToGift(res, process.env, config);
}
