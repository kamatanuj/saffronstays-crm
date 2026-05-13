// Mock Booking Database for SaffronStays
// This module provides villa booking functionality with ElevenLabs voice agent integration

// Mock database for villa availability
const villaAvailability = new Map();
const bookings = new Map();
let bookingCounter = 1000;

// Initialize villa availability for next 90 days
function initializeAvailability() {
  const villas = require('./villa_inventory.json').villas;
  const today = new Date();
  
  villas.forEach(villa => {
    villaAvailability.set(villa.id, {
      villa: villa,
      // Generate availability for next 90 days
      availability: generateAvailabilityDates(today, 90),
      blockedDates: [],
      specialOffers: generateSpecialOffers(villa)
    });
  });
}

function generateAvailabilityDates(startDate, days) {
  const dates = [];
  for (let i = 0; i < days; i++) {
    const date = new Date(startDate);
    date.setDate(date.getDate() + i);
    
    // Randomly make some dates unavailable (30% chance)
    const isAvailable = Math.random() > 0.3;
    
    dates.push({
      date: date.toISOString().split('T')[0],
      available: isAvailable,
      price: isAvailable ? null : null, // Will be calculated dynamically
      reason: isAvailable ? null : 'Booked'
    });
  }
  return dates;
}

function generateSpecialOffers(villa) {
  const offers = [];
  
  // Weekend discount
  if (villa.price_per_night > 25000) {
    offers.push({
      type: 'weekend_discount',
      name: 'Weekend Special',
      description: '20% off for Friday-Sunday stays',
      discount_percent: 20,
      min_nights: 2,
      valid_for: ['Friday', 'Saturday', 'Sunday']
    });
  }
  
  // Long stay discount
  if (villa.max_guests >= 8) {
    offers.push({
      type: 'long_stay',
      name: 'Extended Stay',
      description: '15% off for 5+ nights',
      discount_percent: 15,
      min_nights: 5
    });
  }
  
  // Early bird
  offers.push({
    type: 'early_bird',
    name: 'Early Bird',
    description: '10% off for bookings made 30+ days in advance',
    discount_percent: 10,
    min_advance_days: 30
  });
  
  return offers;
}

// Villa Search & Filter Functions
function searchVillas(criteria) {
  const villas = require('./villa_inventory.json').villas;
  let results = [...villas];
  
  // Filter by location
  if (criteria.location) {
    results = results.filter(v => 
      v.location.toLowerCase().includes(criteria.location.toLowerCase()) ||
      v.region.toLowerCase().includes(criteria.location.toLowerCase())
    );
  }
  
  // Filter by guests
  if (criteria.guests) {
    results = results.filter(v => v.max_guests >= parseInt(criteria.guests));
  }
  
  // Filter by bedrooms
  if (criteria.bedrooms) {
    results = results.filter(v => v.bedrooms >= parseInt(criteria.bedrooms));
  }
  
  // Filter by price range
  if (criteria.max_budget) {
    results = results.filter(v => v.price_per_night <= parseInt(criteria.max_budget));
  }
  
  // Filter by amenities
  if (criteria.amenities && criteria.amenities.length > 0) {
    results = results.filter(v => 
      criteria.amenities.every(amenity => 
        v.amenities.some(a => a.toLowerCase().includes(amenity.toLowerCase()))
      )
    );
  }
  
  // Filter by pet friendly
  if (criteria.pet_friendly) {
    results = results.filter(v => v.pet_friendly);
  }
  
  // Filter by type
  if (criteria.type) {
    results = results.filter(v => 
      v.type.toLowerCase().includes(criteria.type.toLowerCase())
    );
  }
  
  return results.map(villa => ({
    ...villa,
    availability_info: getVillaAvailability(villa.id)
  }));
}

function getVillaAvailability(villaId) {
  const villaData = villaAvailability.get(villaId);
  if (!villaData) return null;
  
  const today = new Date().toISOString().split('T')[0];
  const availableDates = villaData.availability.filter(d => d.available);
  
  return {
    total_dates_tracked: villaData.availability.length,
    available_dates_count: availableDates.length,
    next_available: availableDates.length > 0 ? availableDates[0].date : null,
    special_offers: villaData.specialOffers,
    weekend_rate: villaData.villa.price_per_night * 1.2,
    peak_season_rate: villaData.villa.price_per_night * 1.5
  };
}

// Booking Functions
function createBooking(bookingData) {
  const bookingId = `SAFF${bookingCounter++}`;
  const { villa_id, guest_name, email, phone, check_in, check_out, guests, special_requests } = bookingData;
  
  // Get villa details
  const villaData = villaAvailability.get(villa_id);
  if (!villaData) {
    return { success: false, error: 'Villa not found' };
  }
  
  // Calculate nights
  const checkIn = new Date(check_in);
  const checkOut = new Date(check_out);
  const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
  
  if (nights <= 0) {
    return { success: false, error: 'Invalid date range' };
  }
  
  // Calculate pricing
  const basePrice = villaData.villa.price_per_night * nights;
  const taxes = basePrice * 0.18; // 18% GST
  const total = basePrice + taxes;
  
  // Create booking record
  const booking = {
    booking_id: bookingId,
    villa_id,
    villa_name: villaData.villa.name,
    guest_name,
    email,
    phone,
    check_in,
    check_out,
    nights,
    guests,
    special_requests: special_requests || '',
    pricing: {
      base_price: basePrice,
      taxes,
      total,
      currency: 'INR'
    },
    status: 'confirmed',
    created_at: new Date().toISOString(),
    payment_status: 'pending',
    confirmation_sent: false
  };
  
  bookings.set(bookingId, booking);
  
  // Mark dates as unavailable
  markDatesUnavailable(villa_id, check_in, check_out);
  
  return {
    success: true,
    booking,
    message: `Booking confirmed! Your booking ID is ${bookingId}. Total amount: ₹${total.toLocaleString()}`
  };
}

function markDatesUnavailable(villaId, checkIn, checkOut) {
  const villaData = villaAvailability.get(villaId);
  if (!villaData) return;
  
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  
  villaData.availability.forEach(slot => {
    const slotDate = new Date(slot.date);
    if (slotDate >= start && slotDate < end) {
      slot.available = false;
      slot.reason = `Booked: ${checkIn} to ${checkOut}`;
    }
  });
}

function getBooking(bookingId) {
  return bookings.get(bookingId);
}

function getAllBookings() {
  return Array.from(bookings.values());
}

function cancelBooking(bookingId) {
  const booking = bookings.get(bookingId);
  if (!booking) {
    return { success: false, error: 'Booking not found' };
  }
  
  if (booking.status === 'cancelled') {
    return { success: false, error: 'Booking already cancelled' };
  }
  
  // Free up dates
  const villaData = villaAvailability.get(booking.villa_id);
  if (villaData) {
    villaData.availability.forEach(slot => {
      const slotDate = new Date(slot.date);
      const start = new Date(booking.check_in);
      const end = new Date(booking.check_out);
      
      if (slotDate >= start && slotDate < end) {
        slot.available = true;
        slot.reason = null;
      }
    });
  }
  
  booking.status = 'cancelled';
  booking.cancelled_at = new Date().toISOString();
  
  return {
    success: true,
    message: `Booking ${bookingId} cancelled successfully`,
    refund_amount: booking.pricing.total * 0.8 // 80% refund
  };
}

// Pricing Calculator
function calculatePricing(villaId, checkIn, checkOut, guests, offers = []) {
  const villaData = villaAvailability.get(villaId);
  if (!villaData) {
    return { success: false, error: 'Villa not found' };
  }
  
  const start = new Date(checkIn);
  const end = new Date(checkOut);
  const nights = Math.ceil((end - start) / (1000 * 60 * 60 * 24));
  
  if (nights <= 0) {
    return { success: false, error: 'Invalid date range' };
  }
  
  const basePrice = villaData.villa.price_per_night * nights;
  let discount = 0;
  let discountDetails = [];
  
  // Check for applicable offers
  villaData.specialOffers.forEach(offer => {
    if (offer.type === 'weekend_discount' && nights >= offer.min_nights) {
      const weekendNights = countWeekendNights(start, end);
      if (weekendNights > 0) {
        const weekendDiscount = (basePrice / nights) * weekendNights * (offer.discount_percent / 100);
        discount += weekendDiscount;
        discountDetails.push({
          name: offer.name,
          amount: weekendDiscount,
          description: `${offer.discount_percent}% off for ${weekendNights} weekend night(s)`
        });
      }
    }
    
    if (offer.type === 'long_stay' && nights >= offer.min_nights) {
      const longStayDiscount = basePrice * (offer.discount_percent / 100);
      discount += longStayDiscount;
      discountDetails.push({
        name: offer.name,
        amount: longStayDiscount,
        description: `${offer.discount_percent}% off for ${nights}+ nights`
      });
    }
    
    if (offer.type === 'early_bird') {
      const daysInAdvance = Math.ceil((start - new Date()) / (1000 * 60 * 60 * 24));
      if (daysInAdvance >= offer.min_advance_days) {
        const earlyBirdDiscount = basePrice * (offer.discount_percent / 100);
        discount += earlyBirdDiscount;
        discountDetails.push({
          name: offer.name,
          amount: earlyBirdDiscount,
          description: `${offer.discount_percent}% off for booking ${daysInAdvance} days in advance`
        });
      }
    }
  });
  
  const discountedPrice = basePrice - discount;
  const taxes = discountedPrice * 0.18;
  const total = discountedPrice + taxes;
  
  return {
    success: true,
    villa_name: villaData.villa.name,
    nights,
    guests,
    base_price: basePrice,
    discounts: discountDetails,
    discount_total: discount,
    subtotal: discountedPrice,
    taxes,
    total,
    currency: 'INR',
    per_person: Math.round(total / guests)
  };
}

function countWeekendNights(start, end) {
  let count = 0;
  const current = new Date(start);
  
  while (current < end) {
    const day = current.getDay();
    if (day === 5 || day === 6) { // Friday or Saturday night
      count++;
    }
    current.setDate(current.getDate() + 1);
  }
  
  return count;
}

// Voice Agent Response Helpers
function getVoiceAgentResponse(intent, params) {
  switch (intent) {
    case 'search_villas':
      const villas = searchVillas(params);
      return formatVillaSearchResponse(villas);
      
    case 'check_availability':
      const availability = getVillaAvailability(params.villa_id);
      return formatAvailabilityResponse(availability, params.villa_id);
      
    case 'get_pricing':
      const pricing = calculatePricing(params.villa_id, params.check_in, params.check_out, params.guests);
      return formatPricingResponse(pricing);
      
    case 'create_booking':
      const booking = createBooking(params);
      return formatBookingResponse(booking);
      
    case 'get_booking':
      const existingBooking = getBooking(params.booking_id);
      return formatBookingStatusResponse(existingBooking);
      
    case 'cancel_booking':
      const cancellation = cancelBooking(params.booking_id);
      return formatCancellationResponse(cancellation);
      
    default:
      return {
        message: "I can help you search villas, check availability, get pricing, make bookings, or cancel reservations. What would you like to do?",
        suggestions: [
          "Find me a villa in Goa for 6 people",
          "Check availability of The Ocean View Estate",
          "What's the price for 3 nights at Sunset Beach Villa?",
          "Book a villa for next weekend"
        ]
      };
  }
}

function formatVillaSearchResponse(villas) {
  if (villas.length === 0) {
    return {
      message: "I couldn't find any villas matching your criteria. Would you like to try a different location or adjust your requirements?",
      villas: []
    };
  }
  
  const topVillas = villas.slice(0, 3);
  let message = `I found ${villas.length} villa${villas.length > 1 ? 's' : ''} for you. `;
  
  if (topVillas.length > 0) {
    message += "Here are the top options:\n\n";
    topVillas.forEach((villa, index) => {
      message += `${index + 1}. ${villa.name} in ${villa.location}\n`;
      message += `   • ${villa.bedrooms} bedrooms, up to ${villa.max_guests} guests\n`;
      message += `   • ₹${villa.price_per_night.toLocaleString()} per night\n`;
      message += `   • ${villa.type}\n\n`;
    });
  }
  
  return {
    message,
    villas: topVillas.map(v => ({
      id: v.id,
      name: v.name,
      location: v.location,
      price: v.price_per_night,
      max_guests: v.max_guests,
      bedrooms: v.bedrooms,
      type: v.type
    }))
  };
}

function formatAvailabilityResponse(availability, villaId) {
  if (!availability) {
    return {
      message: "Sorry, I couldn't find availability information for that villa.",
      available: false
    };
  }
  
  const villaData = villaAvailability.get(villaId);
  const villa = villaData ? villaData.villa : null;
  
  let message = "";
  if (availability.next_available) {
    message = `${villa ? villa.name : 'This villa'} is available from ${availability.next_available}. `;
    message += `I found ${availability.available_dates_count} available dates in the next 90 days. `;
    
    if (availability.special_offers.length > 0) {
      message += "\n\nSpecial offers available:";
      availability.special_offers.forEach(offer => {
        message += `\n• ${offer.name}: ${offer.description}`;
      });
    }
  } else {
    message = `${villa ? villa.name : 'This villa'} is currently fully booked for the next 90 days. Would you like me to check other villas in the same location?`;
  }
  
  return {
    message,
    villa_name: villa ? villa.name : null,
    next_available: availability.next_available,
    available_count: availability.available_dates_count,
    special_offers: availability.special_offers
  };
}

function formatPricingResponse(pricing) {
  if (!pricing.success) {
    return {
      message: pricing.error || "Sorry, I couldn't calculate the pricing. Please check your dates and try again.",
      pricing: null
    };
  }
  
  let message = `Here's the pricing for ${pricing.villa_name}:\n\n`;
  message += `Duration: ${pricing.nights} night${pricing.nights > 1 ? 's' : ''}\n`;
  message += `Guests: ${pricing.guests}\n\n`;
  message += `Base Price: ₹${pricing.base_price.toLocaleString()}\n`;
  
  if (pricing.discounts.length > 0) {
    message += `\nDiscounts Applied:\n`;
    pricing.discounts.forEach(d => {
      message += `• ${d.name}: -₹${d.amount.toLocaleString()}\n`;
    });
    message += `Total Discount: -₹${pricing.discount_total.toLocaleString()}\n`;
  }
  
  message += `\nSubtotal: ₹${pricing.subtotal.toLocaleString()}\n`;
  message += `Taxes (18% GST): ₹${pricing.taxes.toLocaleString()}\n`;
  message += `Total: ₹${pricing.total.toLocaleString()}\n`;
  message += `Per Person: ₹${pricing.per_person.toLocaleString()}\n\n`;
  message += `Would you like to proceed with the booking?`;
  
  return {
    message,
    pricing: {
      nights: pricing.nights,
      base_price: pricing.base_price,
      discounts: pricing.discounts,
      discount_total: pricing.discount_total,
      subtotal: pricing.subtotal,
      taxes: pricing.taxes,
      total: pricing.total,
      per_person: pricing.per_person
    }
  };
}

function formatBookingResponse(booking) {
  if (!booking.success) {
    return {
      message: booking.error || "Sorry, the booking could not be completed. Please try again.",
      booking: null
    };
  }
  
  const b = booking.booking;
  let message = `🎉 Booking Confirmed!\n\n`;
  message += `Booking ID: ${b.booking_id}\n`;
  message += `Villa: ${b.villa_name}\n`;
  message += `Guest: ${b.guest_name}\n`;
  message += `Dates: ${b.check_in} to ${b.check_out} (${b.nights} nights)\n`;
  message += `Guests: ${b.guests}\n\n`;
  message += `Total Amount: ₹${b.pricing.total.toLocaleString()}\n`;
  message += `Payment Status: ${b.payment_status}\n\n`;
  message += `A confirmation email will be sent to ${b.email} shortly. `;
  message += `For any changes, please quote your booking ID: ${b.booking_id}`;
  
  return {
    message,
    booking_id: b.booking_id,
    villa_name: b.villa_name,
    check_in: b.check_in,
    check_out: b.check_out,
    total: b.pricing.total,
    status: b.status
  };
}

function formatBookingStatusResponse(booking) {
  if (!booking) {
    return {
      message: "I couldn't find that booking. Please check your booking ID and try again.",
      booking: null
    };
  }
  
  let message = `Booking Details for ${booking.booking_id}:\n\n`;
  message += `Villa: ${booking.villa_name}\n`;
  message += `Status: ${booking.status.toUpperCase()}\n`;
  message += `Dates: ${booking.check_in} to ${booking.check_out}\n`;
  message += `Guest: ${booking.guest_name}\n`;
  message += `Total: ₹${booking.pricing.total.toLocaleString()}\n`;
  message += `Payment: ${booking.payment_status}\n\n`;
  
  if (booking.status === 'confirmed') {
    message += `Your booking is confirmed! Check-in time is 2:00 PM and check-out is 11:00 AM.`;
  } else if (booking.status === 'cancelled') {
    message += `This booking has been cancelled on ${booking.cancelled_at}.`;
  }
  
  return {
    message,
    booking
  };
}

function formatCancellationResponse(cancellation) {
  if (!cancellation.success) {
    return {
      message: cancellation.error || "Cancellation failed. Please contact support.",
      cancelled: false
    };
  }
  
  const message = `✅ ${cancellation.message}\n\n` +
    `Refund Amount: ₹${cancellation.refund_amount.toLocaleString()}\n` +
    `The refund will be processed within 5-7 business days.`;
  
  return {
    message,
    cancelled: true,
    refund_amount: cancellation.refund_amount
  };
}

// Initialize on load
initializeAvailability();

// Export all functions
module.exports = {
  // Search
  searchVillas,
  getVillaAvailability,
  
  // Booking
  createBooking,
  getBooking,
  getAllBookings,
  cancelBooking,
  
  // Pricing
  calculatePricing,
  
  // Voice Agent
  getVoiceAgentResponse,
  
  // Raw data
  villaAvailability,
  bookings
};