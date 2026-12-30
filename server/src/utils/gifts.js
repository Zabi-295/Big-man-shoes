const FREE_GIFT_ITEMS = [
  {
    sku: 'free-gift-socks',
    name: 'Premium Comfort Socks',
    size: 'Free Size',
    width: 'Soft Cotton',
    price: 0,
    qty: 1,
    image: '/images/gift-socks.svg',
    isGiftCard: false,
    isFreeGift: true,
  },
  {
    sku: 'free-gift-insole',
    name: 'Cushion Support Insole',
    size: 'Free Size',
    width: 'Shock-Absorbing',
    price: 0,
    qty: 1,
    image: '/images/gift-insole.svg',
    isGiftCard: false,
    isFreeGift: true,
  },
  {
    sku: 'free-gift-shiner',
    name: 'Express Shoe Shiner',
    size: 'Travel Size',
    width: 'Instant Polish',
    price: 0,
    qty: 1,
    image: '/images/gift-shiner.svg',
    isGiftCard: false,
    isFreeGift: true,
  },
];

function getFreeGiftItems() {
  return FREE_GIFT_ITEMS.map((g) => ({ ...g }));
}

module.exports = { FREE_GIFT_ITEMS, getFreeGiftItems };
