/**
 * Discount Calculator Service
 * Calculates event pricing with tiered and bulk discounts
 */

/**
 * Calculate total price with discounts applied
 *
 * @param {Object} options
 * @param {number} options.basePrice - Base price per person
 * @param {number} options.attendeeCount - Total number of attendees
 * @param {boolean} options.discountEnabled - Whether discounts are enabled
 * @param {string} options.discountMode - 'tiered' or 'bulk'
 * @param {Object} options.tieredDiscounts - Tier config e.g. {"2": 10, "3": 15, "4": 20}
 * @param {number} options.bulkThreshold - Minimum attendees for bulk discount
 * @param {number} options.bulkPercent - Bulk discount percentage
 * @param {string} options.currency - Currency code (default: 'NZD')
 *
 * @returns {Object} Price breakdown with totals
 */
function calculateEventPrice(options) {
  const {
    basePrice = 0,
    attendeeCount = 1,
    discountEnabled = false,
    discountMode = 'tiered',
    tieredDiscounts = {},
    bulkThreshold = 0,
    bulkPercent = 0,
    currency = 'NZD',
  } = options;

  const price = parseFloat(basePrice) || 0;
  const count = parseInt(attendeeCount) || 1;

  // No discount case
  if (!discountEnabled || price === 0 || count < 1) {
    const total = price * count;
    return {
      breakdown: Array.from({ length: count }, (_, i) => ({
        attendee: i + 1,
        label: i === 0 ? 'Primary Registrant' : `Guest ${i}`,
        original_price: price,
        discount_percent: 0,
        discount_amount: 0,
        final_price: price,
      })),
      original_total: total,
      discount_total: 0,
      final_total: total,
      savings: 0,
      discount_applied: false,
      currency,
    };
  }

  let breakdown = [];
  let originalTotal = 0;
  let discountTotal = 0;

  if (discountMode === 'tiered') {
    // Tiered discount - different discount per attendee position
    for (let i = 0; i < count; i++) {
      const attendeeNum = i + 1;
      let discountPercent = 0;

      // Find applicable discount tier
      // Check exact match first, then check for "4+" style
      if (tieredDiscounts[attendeeNum.toString()]) {
        discountPercent = parseFloat(tieredDiscounts[attendeeNum.toString()]) || 0;
      } else {
        // Check for 4+ style (highest key that's <= attendeeNum)
        const sortedKeys = Object.keys(tieredDiscounts)
          .filter(k => !k.includes('+'))
          .map(k => parseInt(k))
          .sort((a, b) => b - a);

        for (const key of sortedKeys) {
          if (attendeeNum >= key) {
            discountPercent = parseFloat(tieredDiscounts[key.toString()]) || 0;
            break;
          }
        }

        // Check for explicit "N+" keys
        for (const key of Object.keys(tieredDiscounts)) {
          if (key.includes('+')) {
            const minNum = parseInt(key.replace('+', ''));
            if (attendeeNum >= minNum) {
              discountPercent = parseFloat(tieredDiscounts[key]) || 0;
              break;
            }
          }
        }
      }

      const discountAmount = (price * discountPercent) / 100;
      const finalPrice = price - discountAmount;

      breakdown.push({
        attendee: attendeeNum,
        label: i === 0 ? 'Primary Registrant' : `Guest ${i}`,
        original_price: price,
        discount_percent: discountPercent,
        discount_amount: Math.round(discountAmount * 100) / 100,
        final_price: Math.round(finalPrice * 100) / 100,
      });

      originalTotal += price;
      discountTotal += discountAmount;
    }
  } else if (discountMode === 'bulk') {
    // Bulk discount - same discount for all if threshold met
    const qualifiesForBulk = count >= bulkThreshold && bulkThreshold > 0;
    const discountPercent = qualifiesForBulk ? (parseFloat(bulkPercent) || 0) : 0;

    for (let i = 0; i < count; i++) {
      const discountAmount = (price * discountPercent) / 100;
      const finalPrice = price - discountAmount;

      breakdown.push({
        attendee: i + 1,
        label: i === 0 ? 'Primary Registrant' : `Guest ${i}`,
        original_price: price,
        discount_percent: discountPercent,
        discount_amount: Math.round(discountAmount * 100) / 100,
        final_price: Math.round(finalPrice * 100) / 100,
      });

      originalTotal += price;
      discountTotal += discountAmount;
    }
  }

  const finalTotal = originalTotal - discountTotal;

  return {
    breakdown,
    original_total: Math.round(originalTotal * 100) / 100,
    discount_total: Math.round(discountTotal * 100) / 100,
    final_total: Math.round(finalTotal * 100) / 100,
    savings: Math.round(discountTotal * 100) / 100,
    discount_applied: discountTotal > 0,
    discount_mode: discountMode,
    currency,
  };
}

/**
 * Get discount info for display
 *
 * @param {Object} event - Event object with discount fields
 * @returns {Object|null} Discount info or null if not enabled
 */
function getDiscountInfo(event) {
  if (!event.discount_enabled) {
    return null;
  }

  const mode = event.discount_mode || 'tiered';

  if (mode === 'tiered') {
    let tiers = {};
    try {
      tiers = typeof event.tiered_discounts === 'string'
        ? JSON.parse(event.tiered_discounts)
        : event.tiered_discounts || {};
    } catch (e) {
      tiers = {};
    }

    // Build description
    const tierDescriptions = Object.entries(tiers)
      .map(([pos, percent]) => `${pos}${pos.includes('+') ? '' : getOrdinal(parseInt(pos))} attendee: ${percent}% off`)
      .join(', ');

    return {
      enabled: true,
      mode: 'tiered',
      description: tierDescriptions || 'Discounts available for additional attendees',
      tiers,
    };
  } else if (mode === 'bulk') {
    return {
      enabled: true,
      mode: 'bulk',
      description: `${event.bulk_discount_percent}% off when registering ${event.bulk_discount_threshold}+ attendees`,
      threshold: event.bulk_discount_threshold,
      percent: event.bulk_discount_percent,
    };
  }

  return null;
}

/**
 * Get ordinal suffix for number
 */
function getOrdinal(n) {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return s[(v - 20) % 10] || s[v] || s[0];
}

module.exports = {
  calculateEventPrice,
  getDiscountInfo,
};
