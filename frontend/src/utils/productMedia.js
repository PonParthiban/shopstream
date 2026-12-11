/**
 * Studio product photography and category visual metadata resolver.
 * Maps live FastAPI product records to local high-resolution dark-studio assets
 * without modifying or fabricating backend product attributes.
 */

export const HERO_IMAGE = '/images/products/hero.jpg'

export const PRODUCT_IMAGES = {
  laptop: '/images/products/laptop.jpg',
  mouse: '/images/products/mouse.jpg',
  headphones: '/images/products/headphones.jpg',
  smartphone: '/images/products/smartphone.jpg',
  keyboard: '/images/products/keyboard.jpg',
  monitor: '/images/products/monitor.jpg',
  storage: '/images/products/storage.jpg',
  components: '/images/products/components.jpg',
  accessories: '/images/products/accessories.jpg',
}

const KEYWORD_MEDIA_RULES = [
  [/mouse|mice|trackpad|deathadder/i, PRODUCT_IMAGES.mouse],
  [/keyboard|keycap|\bmech\b/i, PRODUCT_IMAGES.keyboard],
  [/webcam|usb-c hub|\bhub\b|wi-fi|wifi|adapter|charger|\bgan\b|dock|cable/i, PRODUCT_IMAGES.accessories],
  [/headphone|headset|earbud|\baudio\b|\banc\b|speaker|wh-1000xm5|tune 770nc|cloud ii/i, PRODUCT_IMAGES.headphones],
  [/monitor|display|oled|screen|ultragear|odyssey|vg240y/i, PRODUCT_IMAGES.monitor],
  [/ssd|nvme|hdd|storage|drive|flash|990 evo|sn770|p3 plus/i, PRODUCT_IMAGES.storage],
  [/gpu|rtx|radeon|cpu|processor|ryzen|motherboard|b650|\bram\b|ddr5|memory|component|psu|cooler/i, PRODUCT_IMAGES.components],
  [/phone|smartphone|mobile|galaxy|iphone|oneplus|pixel/i, PRODUCT_IMAGES.smartphone],
  [/laptop|notebook|ultrabook|macbook|pavilion|inspiron|tuf gaming|\bloq\b/i, PRODUCT_IMAGES.laptop],
]

const CATEGORY_MEDIA_FALLBACK = {
  laptops: PRODUCT_IMAGES.laptop,
  electronics: PRODUCT_IMAGES.laptop,
  smartphones: PRODUCT_IMAGES.smartphone,
  'gaming accessories': PRODUCT_IMAGES.mouse,
  'keyboards and mice': PRODUCT_IMAGES.keyboard,
  'keyboards & mice': PRODUCT_IMAGES.keyboard,
  accessories: PRODUCT_IMAGES.accessories,
  headphones: PRODUCT_IMAGES.headphones,
  audio: PRODUCT_IMAGES.headphones,
  monitors: PRODUCT_IMAGES.monitor,
  'computer components': PRODUCT_IMAGES.components,
  'storage devices': PRODUCT_IMAGES.storage,
}

export const STORE_CATEGORIES = [
  {
    key: 'Laptops',
    label: 'Laptops',
    tagline: 'Workstations & gaming rigs',
    image: PRODUCT_IMAGES.laptop,
    matchTerms: ['laptop', 'electronics'],
  },
  {
    key: 'Smartphones',
    label: 'Smartphones',
    tagline: 'Flagship 5G devices',
    image: PRODUCT_IMAGES.smartphone,
    matchTerms: ['smartphone', 'phone'],
  },
  {
    key: 'Gaming Accessories',
    label: 'Gaming Accessories',
    tagline: 'Precision peripherals',
    image: PRODUCT_IMAGES.mouse,
    matchTerms: ['gaming', 'accessories'],
  },
  {
    key: 'Keyboards & Mice',
    label: 'Keyboards & Mice',
    tagline: 'Tactile & low-latency gear',
    image: PRODUCT_IMAGES.keyboard,
    matchTerms: ['keyboard', 'mouse', 'mice', 'accessories'],
  },
  {
    key: 'Headphones',
    label: 'Headphones',
    tagline: 'Studio ANC acoustics',
    image: PRODUCT_IMAGES.headphones,
    matchTerms: ['headphone', 'audio'],
  },
  {
    key: 'Monitors',
    label: 'Monitors',
    tagline: 'High-refresh OLED displays',
    image: PRODUCT_IMAGES.monitor,
    matchTerms: ['monitor', 'display'],
  },
  {
    key: 'Computer Components',
    label: 'Computer Components',
    tagline: 'GPUs, CPUs & internals',
    image: PRODUCT_IMAGES.components,
    matchTerms: ['component', 'gpu', 'cpu'],
  },
  {
    key: 'Storage Devices',
    label: 'Storage Devices',
    tagline: 'NVMe & portable SSDs',
    image: PRODUCT_IMAGES.storage,
    matchTerms: ['storage', 'ssd'],
  },
]

function matchKeywords(text) {
  if (!text) return null
  for (const [pattern, imagePath] of KEYWORD_MEDIA_RULES) {
    if (pattern.test(text)) {
      return imagePath
    }
  }
  return null
}

/**
 * Resolve a studio photograph URL for a backend product record.
 * Prioritizes backend image_url, then product name, then category, then description.
 */
export function resolveProductImage(product) {
  if (product?.image_url && typeof product.image_url === 'string') {
    return product.image_url
  }

  const fromName = matchKeywords(product?.name)
  if (fromName) return fromName

  const categoryKey = (product?.category || '').trim().toLowerCase()
  if (CATEGORY_MEDIA_FALLBACK[categoryKey]) {
    return CATEGORY_MEDIA_FALLBACK[categoryKey]
  }

  const fromDescription = matchKeywords(product?.description)
  if (fromDescription) return fromDescription

  return PRODUCT_IMAGES.laptop
}
