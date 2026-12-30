export const CATEGORY_ICON = {
  'bag': 'backpack', 'organic-food': 'leaf', 'fashion': 'shirt', 'kids-toys': 'blocks', 'baby-dress': 'shirt',
  'baby-shoes': 'shoe', 'baby-items': 'baby', 'cosmetics-items': 'sparkle', 'home-tex': 'curtain', 'bed-sheet': 'bed',
  'kitchen-items': 'pot', 'winter-items': 'snow', 'gadget-items': 'device', 'educational-items': 'book',
  'islamic-items': 'moon', 'health-skin-care': 'pulse', 'weather-items': 'umbrella', 'gift-item': 'gift', 'milk-powder': 'baby2',
};
export const categoryIcon = (slug) => CATEGORY_ICON[slug] || 'grid';
